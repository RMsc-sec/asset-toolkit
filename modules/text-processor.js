/**
 * Module 2: 文本处理工具箱
 * 5大分类 · 40+操作
 *
 * 分类1: IP与网络操作
 * 分类2: 文本清理与提取
 * 分类3: 通用格式转换
 * 分类4: URL与IP专项处理
 * 分类5: 基础数据操作
 */

const TextProcessor = {
  _pendingOp: null,

  bindUI() {
    const input = document.getElementById('processor-input');
    const pasteBtn = document.getElementById('processor-paste');
    const clearBtn = document.getElementById('processor-clear');

    input?.addEventListener('input', () => {
      updateCharCount('processor-input', 'processor-count');
      this._updateStats();
    });

    pasteBtn?.addEventListener('click', async () => {
      const text = await pasteFromClipboard();
      if (text && input) { input.value = text; updateCharCount('processor-input', 'processor-count'); this._updateStats(); showToast('已粘贴'); }
    });

    clearBtn?.addEventListener('click', () => {
      if (input) { input.value = ''; updateCharCount('processor-input', 'processor-count'); this._hideResult(); this._hideStats(); }
    });

    // All operation buttons
    document.querySelectorAll('#tab-processor .btn-op').forEach(btn => {
      btn.addEventListener('click', () => {
        const op = btn.dataset.op;
        if (!op) return;
        const text = document.getElementById('processor-input')?.value || '';
        if (!text.trim()) { showToast('请先输入文本'); return; }

        // Ops that need params
        const paramOps = ['add-prefix', 'add-suffix', 'add-both', 'regex-remove', 'regex-keep', 'delimiter-to-lines'];
        if (paramOps.includes(op)) {
          let label = '';
          if (op === 'add-prefix') label = '输入前缀：';
          else if (op === 'add-suffix') label = '输入后缀：';
          else if (op === 'add-both') label = '输入前后缀（用 | 分隔）：';
          else if (op === 'regex-remove') label = '正则表达式（去除匹配）：';
          else if (op === 'regex-keep') label = '正则表达式（保留匹配）：';
          else if (op === 'delimiter-to-lines') label = '输入分隔符：';
          this._showParams(label, op);
          return;
        }

        this._executeOp(op, text);
      });
    });

    // Param confirm / cancel
    document.getElementById('param-confirm')?.addEventListener('click', () => {
      const val = document.getElementById('param-value')?.value || '';
      if (this._pendingOp) {
        const text = document.getElementById('processor-input')?.value || '';
        this._executeOp(this._pendingOp, text, val);
        this._hideParams();
      }
    });
    document.getElementById('param-cancel')?.addEventListener('click', () => this._hideParams());
    document.getElementById('param-value')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') document.getElementById('param-confirm')?.click(); });

    // Copy & download for result card
    const copyBtn = document.querySelector('#processor-result-card .btn-copy');
    const downloadBtn = document.querySelector('#processor-result-card .btn-download');
    copyBtn?.addEventListener('click', () => {
      const t = document.getElementById('processor-output'); if (t?.value.trim()) { copyToClipboard(t.value.trim()); showToast('已复制'); }
    });
    downloadBtn?.addEventListener('click', () => {
      const t = document.getElementById('processor-output'); if (t?.value.trim()) { downloadText('result.txt', t.value.trim()); showToast('已下载'); }
    });

    // Category accordion toggles
    document.querySelectorAll('.proc-cat-header').forEach(header => {
      header.addEventListener('click', () => {
        const catId = header.dataset.cat;
        const body = document.getElementById(catId);
        const category = header.parentElement;
        if (body && category) {
          body.classList.toggle('open');
          category.classList.toggle('open');
        }
      });
    });

    this._updateStats();
  },

  _executeOp(op, text, param = '') {
    const lines = parseLines(text);
    let result = [], title = '';

    switch (op) {
      // ===== Category 1: IP与网络操作 =====
      case 'extract-ip':
        result = this._extractIPs(text);
        title = '提取 IP';
        break;
      case 'extract-cidr':
        result = this._extractCSegments(text);
        title = '提取 C 段';
        break;
      case 'extract-url':
        result = this._extractURLs(text);
        title = '提取 URL';
        break;
      case 'extract-domain':
        result = this._extractDomains(text);
        title = '提取域名';
        break;
      case 'batch-add-24':
        result = lines.map(s => s.trim()).filter(Boolean).map(s => s.includes('/') ? s.replace(/\/\d+$/, '/24') : s + '/24');
        title = '批量加 /24';
        break;
      case 'batch-add-16':
        result = lines.map(s => s.trim()).filter(Boolean).map(s => s.includes('/') ? s.replace(/\/\d+$/, '/16') : s + '/16');
        title = '批量加 /16';
        break;
      case 'expand-cidr':
        result = this._expandCIDR(lines);
        title = '展开 CIDR';
        break;

      // ===== Category 2: 文本清理与提取 =====
      case 'strip-special':
        result = lines.map(s => s.replace(/[^\w\s\u4e00-\u9fff\u3000-\u303f\uff00-\uffef\-.:/@]/g, ''));
        title = '去特殊字符';
        break;
      case 'strip-chinese':
        result = lines.map(s => s.replace(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g, ''));
        title = '去中文';
        break;
      case 'keep-chinese':
        result = lines.map(s => s.replace(/[^\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g, ''));
        title = '仅保留中文';
        break;
      case 'regex-remove':
        if (!param) { this._showParams('正则表达式（去除匹配）：', op); return; }
        try { const re = new RegExp(param, 'g'); result = lines.map(s => s.replace(re, '')); title = `去除匹配 "${param}"`; }
        catch (e) { showToast('正则表达式错误: ' + e.message); return; }
        break;
      case 'regex-keep':
        if (!param) { this._showParams('正则表达式（保留匹配）：', op); return; }
        try {
          const re = new RegExp(param, 'g');
          result = lines.map(s => { const m = s.match(re); return m ? m.join('') : ''; });
          title = `仅保留匹配 "${param}"`;
        } catch (e) { showToast('正则表达式错误: ' + e.message); return; }
        break;
      case 'url-decode':
        result = lines.map(s => { try { return decodeURIComponent(s); } catch { return s; } });
        title = 'URL 解码';
        break;
      case 'url-encode':
        result = lines.map(s => encodeURIComponent(s));
        title = 'URL 编码';
        break;
      case 'add-prefix':
        if (!param) { this._showParams('输入前缀：', op); return; }
        result = lines.map(s => param + s);
        title = `加前缀 "${param}"`;
        break;
      case 'add-suffix':
        if (!param) { this._showParams('输入后缀：', op); return; }
        result = lines.map(s => s + param);
        title = `加后缀 "${param}"`;
        break;
      case 'add-both':
        if (!param) { this._showParams('输入前后缀（用 | 分隔）：', op); return; }
        const parts = param.split('|');
        const pre = parts[0] || '';
        const suf = parts[1] || '';
        result = lines.map(s => pre + s + suf);
        title = `加前后缀 "${pre}...${suf}"`;
        break;

      // ===== Category 3: 通用格式转换 =====
      case 'lines-to-comma':
        result = [lines.join(',')];
        title = '行转逗号';
        break;
      case 'delimiter-to-lines':
        if (!param) { this._showParams('输入分隔符：', op); return; }
        result = text.split(param).map(s => s.trim()).filter(Boolean);
        title = `按 "${param}" 分隔换行`;
        break;
      case 'remove-empty':
        result = lines;
        title = '去空行';
        break;
      case 'trim':
        result = parseLines(text).map(s => s.trim());
        title = '去首尾空格';
        break;
      case 'merge-lines':
        result = [lines.join(' ')];
        title = '合并为一行';
        break;
      case 'add-line-num':
        const pad = String(lines.length).length;
        result = lines.map((s, i) => `${String(i + 1).padStart(pad, '0')}. ${s}`);
        title = '添加行号';
        break;
      case 'json-minify':
        try {
          const obj = JSON.parse(text.trim());
          result = [JSON.stringify(obj)];
          title = 'JSON 压缩';
        } catch (e) { showToast('JSON 解析失败: ' + e.message); return; }
        break;
      case 'json-pretty':
        try {
          const obj = JSON.parse(text.trim());
          result = JSON.stringify(obj, null, 2).split('\n');
          title = 'JSON 格式化';
        } catch (e) { showToast('JSON 解析失败: ' + e.message); return; }
        break;

      // ===== Category 4: URL与IP专项处理 =====
      case 'strip-protocol':
        result = lines.map(s => s.replace(/^https?:\/\//i, ''));
        title = '去协议头';
        break;
      case 'strip-port':
        result = lines.map(s => s.replace(/:\d+(\/|$)/, '$1'));
        title = '去端口';
        break;
      case 'add-http':
        result = lines.map(s => s.trim()).filter(Boolean).map(s => /^https?:\/\//i.test(s) ? s : 'http://' + s);
        title = '加 http://';
        break;
      case 'add-https':
        result = lines.map(s => s.trim()).filter(Boolean).map(s => /^https?:\/\//i.test(s) ? s : 'https://' + s);
        title = '加 https://';
        break;
      case 'extract-root-domain':
        result = this._extractRootDomains(lines);
        title = '提取根域名';
        break;
      case 'split-dir':
        result = this._splitDirectories(lines);
        title = '目录分解';
        break;

      // ===== Category 5: 基础数据操作 =====
      case 'stats':
        this._showDetailedStats(text);
        return;
      case 'count-lines':
        result = [`总行数: ${lines.length}`, `非空行: ${lines.filter(s => s.trim()).length}`, `空行: ${parseLinesKeepEmpty(text).filter(s => s.trim().length === 0).length}`];
        title = '行数统计';
        break;
      case 'count-chars':
        this._showCharStats(text);
        return;
      case 'sort-asc':
        result = [...lines].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
        title = '排序 (A-Z)';
        break;
      case 'sort-desc':
        result = [...lines].sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' }));
        title = '倒序 (Z-A)';
        break;
      case 'reverse-line':
        result = [...lines].reverse();
        title = '逆转顺序';
        break;
      case 'shuffle':
        result = this._shuffle([...lines]);
        title = '随机顺序';
        break;
      case 'dedup':
        result = [...new Set(lines)];
        title = '去重';
        break;

      default:
        result = lines;
        title = '处理结果';
    }

    this._showResult(title, result);
  },

  // ====== 1: IP/Network Helpers ======
  _extractIPs(text) {
    const set = new Set();
    const re = new RegExp(IP_CIDR_REGEX.source, 'g');
    let m;
    while ((m = re.exec(text)) !== null) set.add(m[0]);
    return [...set].sort((a, b) => {
      const pa = a.split(/[.\/]/).map(Number), pb = b.split(/[.\/]/).map(Number);
      for (let i = 0; i < Math.min(pa.length, pb.length); i++) { if (pa[i] !== pb[i]) return pa[i] - pb[i]; }
      return pa.length - pb.length;
    });
  },

  _extractCSegments(text) {
    const ips = this._extractIPs(text);
    const set = new Set();
    for (const ip of ips) {
      const base = ip.split('/')[0];
      const c = getCSegment(base);
      if (c) set.add(c);
    }
    return [...set].sort();
  },

  _extractDomains(text) {
    const set = new Set();
    const re = new RegExp(DOMAIN_REGEX.source, 'g');
    let m;
    while ((m = re.exec(text)) !== null) {
      const d = m[0].toLowerCase();
      if (!IP_REGEX.test(d) && d.includes('.') && !/^v?\d+\.\d+/.test(d)) set.add(d);
    }
    return [...set].sort();
  },

  _extractURLs(text) {
    const set = new Set();
    const re = new RegExp(URL_REGEX.source, 'gi');
    let m;
    while ((m = re.exec(text)) !== null) set.add(m[0]);
    return [...set].sort();
  },

  /** Expand a single CIDR to IP list */
  _expandOneCIDR(cidr) {
    const [ip, bitsStr] = cidr.trim().split('/');
    const bits = parseInt(bitsStr);
    if (isNaN(bits) || bits < 0 || bits > 32) return [cidr];
    const octets = ip.split('.').map(Number);
    if (octets.length !== 4 || octets.some(o => isNaN(o) || o < 0 || o > 255)) return [cidr];

    const ipNum = (octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3];
    const mask = ~((1 << (32 - bits)) - 1) >>> 0;
    const start = (ipNum & mask) >>> 0;
    const count = 1 << (32 - bits);

    const result = [];
    // Limit to 65536 to prevent OOM
    const limit = Math.min(count, 65536);
    for (let i = 0; i < limit; i++) {
      const addr = (start + i) >>> 0;
      result.push(`${(addr >> 24) & 255}.${(addr >> 16) & 255}.${(addr >> 8) & 255}.${addr & 255}`);
    }
    if (count > 65536) result.push(`... (truncated, total ${count} IPs)`);
    return result;
  },

  _expandCIDR(lines) {
    const result = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (trimmed.includes('/')) {
        result.push(...this._expandOneCIDR(trimmed));
      } else {
        result.push(trimmed);
      }
    }
    return result;
  },

  // ====== 4: URL/IP Helpers ======
  _extractRootDomains(lines) {
    const set = new Set();
    const tlds2 = ['co.uk', 'com.cn', 'com.au', 'co.jp', 'co.kr', 'com.br', 'org.uk', 'net.uk', 'ac.uk', 'gov.uk', 'com.tw', 'com.hk', 'com.sg'];
    for (let line of lines) {
      line = line.replace(/^https?:\/\//i, '').replace(/:\d+/, '').replace(/\/.*$/, '').replace(/^.*@/, '').toLowerCase().trim();
      const parts = line.split('.');
      if (parts.length < 2) continue;
      let main = parts.slice(-2).join('.');
      const tld3 = parts.slice(-3).join('.');
      if (tlds2.some(t => line.endsWith('.' + t))) main = tld3;
      if (main && !IP_REGEX.test(main)) set.add(main);
    }
    return [...set].sort();
  },

  _splitDirectories(lines) {
    const result = [];
    for (let line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      let path = trimmed;
      // Extract path part
      const urlMatch = trimmed.match(/^https?:\/\/([^\/]+)(\/.*)?$/i);
      if (urlMatch) {
        const host = urlMatch[1];
        path = urlMatch[2] || '/';
        result.push(`[HOST] ${host}`);
        if (path !== '/') {
          const dirs = path.split('/').filter(Boolean);
          for (let i = 0; i < dirs.length; i++) {
            const prefix = '  '.repeat(i) + (i === dirs.length - 1 ? '└─ ' : '├─ ');
            result.push(`${prefix}${dirs[i]}`);
          }
        }
      } else if (trimmed.includes('/')) {
        path = trimmed.replace(/^https?:\/\//i, '');
        const parts = path.split('/').filter(Boolean);
        for (let i = 0; i < parts.length; i++) {
          result.push(i === 0 ? parts[i] : '  '.repeat(i) + '└─ ' + parts[i]);
        }
      } else {
        result.push(trimmed);
      }
    }
    return result;
  },

  // ====== 5: Statistics ======
  _showDetailedStats(text) {
    const lines = parseLines(text);
    const allLines = parseLinesKeepEmpty(text);
    const unique = [...new Set(lines)];
    const dupCount = lines.length - unique.length;
    const emptyCount = allLines.filter(s => s.trim().length === 0).length;

    document.getElementById('stat-total').textContent = lines.length;
    document.getElementById('stat-unique').textContent = unique.length;
    document.getElementById('stat-dup').textContent = dupCount;
    document.getElementById('stat-empty').textContent = emptyCount;
    document.getElementById('stat-chars').textContent = text.length;
    document.getElementById('stats-panel').style.display = 'grid';

    const freq = new Map();
    for (const line of lines) freq.set(line, (freq.get(line) || 0) + 1);
    const dups = [...freq.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]);
    const result = dups.map(([line, count]) => `[${count}次] ${line}`);
    this._showResult('重复统计详情', result.length > 0 ? result : ['🎉 没有重复行']);
  },

  _showCharStats(text) {
    const lines = parseLines(text);
    const noNewline = text.replace(/\r?\n/g, '');
    const result = [
      `总行数: ${lines.length}`,
      `总字符数 (含换行): ${text.length}`,
      `总字符数 (不含换行): ${noNewline.length}`,
      `平均每行字符数: ${lines.length > 0 ? Math.round(noNewline.length / lines.length) : 0}`,
    ];
    if (lines.length > 0) {
      const sorted = [...lines].sort((a, b) => a.length - b.length);
      result.push(`最短行 (${sorted[0].length}字符): ${sorted[0].substring(0, 50)}`);
      result.push(`最长行 (${sorted[sorted.length - 1].length}字符): ${sorted[sorted.length - 1].substring(0, 50)}`);
    }
    this._showResult('字符统计', result);
  },

  _updateStats() {
    const text = document.getElementById('processor-input')?.value || '';
    const lines = parseLines(text);
    const unique = [...new Set(lines)];
    const allLines = parseLinesKeepEmpty(text);
    const emptyCount = allLines.filter(s => s.trim().length === 0).length;
    document.getElementById('stat-total').textContent = lines.length;
    document.getElementById('stat-unique').textContent = unique.length;
    document.getElementById('stat-dup').textContent = Math.max(0, lines.length - unique.length);
    document.getElementById('stat-empty').textContent = emptyCount;
    document.getElementById('stat-chars').textContent = text.length;
    document.getElementById('stats-panel').style.display = 'grid';
  },

  _hideStats() { document.getElementById('stats-panel').style.display = 'none'; },

  _showResult(title, arr) {
    document.getElementById('processor-result-title').textContent = title;
    document.getElementById('processor-output').value = arr.join('\n');
    document.getElementById('processor-result-count').textContent = arr.length;
    document.getElementById('processor-result-card').style.display = 'block';
  },

  _hideResult() { document.getElementById('processor-result-card').style.display = 'none'; },

  _showParams(label, op) {
    document.getElementById('param-label').textContent = label;
    document.getElementById('param-value').value = '';
    document.getElementById('processor-params').style.display = 'flex';
    this._pendingOp = op;
    document.getElementById('param-value').focus();
  },
  _hideParams() { document.getElementById('processor-params').style.display = 'none'; this._pendingOp = null; },

  _shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
};
