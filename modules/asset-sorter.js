/**
 * Module 1: 域名 / IP 资产分拣
 * 
 * 从混合文本中自动识别并分类：
 * - IP C段 (.0/24)
 * - URL地址
 * - 子域名
 * - 主域名
 * - IP地址
 */

const AssetSorter = {
  /**
   * Sort mixed assets into categories
   * @param {string} text - raw input text
   * @returns {object} categorized results
   */
  sort(text) {
    const lines = parseLines(text);
    if (lines.length === 0) return this._emptyResult();

    const ips = new Set();
    const ipcSegments = new Set();
    const urls = new Set();
    const subdomains = new Set();
    const domains = new Set();

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // Check for URL
      const urlMatches = trimmed.match(URL_REGEX);
      if (urlMatches) {
        urlMatches.forEach(u => urls.add(u));
      }

      // Check for IP (including CIDR)
      const ipMatches = trimmed.match(IP_CIDR_REGEX) || trimmed.match(IP_REGEX);
      if (ipMatches) {
        for (const ip of ipMatches) {
          if (ip.includes('/')) {
            ips.add(ip);
            // Attempt to extract C-segment from CIDR
            const baseIp = ip.split('/')[0];
            const cSeg = getCSegment(baseIp);
            if (cSeg) ipcSegments.add(cSeg);
          } else {
            ips.add(ip);
            const cSeg = getCSegment(ip);
            if (cSeg) ipcSegments.add(cSeg);
          }
        }
      }

      // Check for domain (not IP, not URL already captured)
      // Remove protocol
      let cleanLine = trimmed.replace(/^https?:\/\//i, '');
      // Remove port
      cleanLine = cleanLine.replace(/:\d+/, '');
      // Remove path
      cleanLine = cleanLine.replace(/\/.*$/, '');
      // Remove @ for email
      cleanLine = cleanLine.replace(/^.*@/, '');
      
      const domainMatches = cleanLine.match(DOMAIN_REGEX);
      if (domainMatches) {
        for (let d of domainMatches) {
          // Filter: must look like a real domain
          if (!d.includes('.')) continue;
          // Skip if it's actually an IP
          if (IP_REGEX.test(d)) continue;
          // Skip versions like v1.2.3
          if (/^v?\d+\.\d+(\.\d+)?$/.test(d)) continue;
          // Skip common non-domain patterns
          if (/^(file|ftp|ws|wss):\/\//.test(d)) continue;
          
          d = d.toLowerCase();
          const parts = d.split('.');
          if (parts.length < 2) continue;
          
          // Determine main domain (last 2 parts for common TLDs, or last 3 for co.uk etc)
          let mainDomain = parts.slice(-2).join('.');
          // Handle country second-level TLDs
          const tlds2 = ['co.uk', 'com.cn', 'com.au', 'co.jp', 'co.kr', 'com.br', 'org.uk', 'net.uk', 'ac.uk', 'gov.uk'];
          const tlds3 = ['.gov.cn', '.org.cn', '.net.cn', '.edu.cn', '.mil.cn'];
          
          for (const tld2 of tlds2) {
            if (d.endsWith('.' + tld2) && parts.length >= 3) {
              mainDomain = parts.slice(-3).join('.');
              break;
            }
          }
          
          // Separate subdomain and main domain
          if (d === mainDomain) {
            domains.add(d);
          } else {
            subdomains.add(d);
            domains.add(mainDomain);
          }
        }
      }
    }

    return {
      ipc: [...ipcSegments].sort(this._naturalSort),
      urls: [...urls].sort(this._naturalSort),
      subdomains: [...subdomains].sort(this._naturalSort),
      domains: [...domains].sort(this._naturalSort),
      ips: [...ips].sort(this._ipSort),
    };
  },

  _emptyResult() {
    return { ipc: [], urls: [], subdomains: [], domains: [], ips: [] };
  },

  /** Natural sort for domain strings */
  _naturalSort(a, b) {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  },

  /** IP numeric sort */
  _ipSort(a, b) {
    const pa = a.split(/[.\/]/).map(Number);
    const pb = b.split(/[.\/]/).map(Number);
    for (let i = 0; i < Math.min(pa.length, pb.length); i++) {
      if (pa[i] !== pb[i]) return pa[i] - pb[i];
    }
    return pa.length - pb.length;
  },

  /** Bind UI events */
  bindUI() {
    const runBtn = document.getElementById('sorter-run');
    const pasteBtn = document.getElementById('sorter-paste');
    const clearBtn = document.getElementById('sorter-clear');
    const input = document.getElementById('sorter-input');
    const copyAllBtn = document.getElementById('sorter-copy-all');
    const downloadAllBtn = document.getElementById('sorter-download-all');

    runBtn?.addEventListener('click', () => this._run());
    pasteBtn?.addEventListener('click', async () => {
      const text = await pasteFromClipboard();
      if (text && input) {
        input.value = text;
        updateCharCount('sorter-input', 'sorter-count');
        showToast('已粘贴');
      }
    });
    clearBtn?.addEventListener('click', () => {
      if (input) {
        input.value = '';
        updateCharCount('sorter-input', 'sorter-count');
        this._clearResults();
      }
    });
    input?.addEventListener('input', () => {
      updateCharCount('sorter-input', 'sorter-count');
    });

    // Copy all
    copyAllBtn?.addEventListener('click', () => {
      const outs = {
        'IP C段': 'output-ipc',
        'URL地址': 'output-url',
        '子域名': 'output-subdomain',
        '主域名': 'output-domain',
        'IP地址': 'output-ip',
      };
      let all = '';
      for (const [label, id] of Object.entries(outs)) {
        const el = document.getElementById(id);
        if (el && el.value.trim()) {
          all += `# ===== ${label} =====\n${el.value.trim()}\n\n`;
        }
      }
      if (all.trim()) {
        copyToClipboard(all.trim());
        showToast('已复制全部结果');
      } else {
        showToast('没有可复制的内容');
      }
    });

    // Download all
    downloadAllBtn?.addEventListener('click', () => {
      const outs = [
        { id: 'output-ipc',      name: 'ip-c-segment.txt', label: 'IP C段' },
        { id: 'output-url',      name: 'url-address.txt',   label: 'URL地址' },
        { id: 'output-subdomain',name: 'subdomain.txt',     label: '子域名' },
        { id: 'output-domain',   name: 'domain.txt',        label: '主域名' },
        { id: 'output-ip',       name: 'ip-address.txt',    label: 'IP地址' },
      ];
      const files = [];
      for (const item of outs) {
        const el = document.getElementById(item.id);
        if (el && el.value.trim()) {
          files.push({ name: item.name, text: el.value.trim() });
        }
      }
      if (files.length > 0) {
        downloadAllAsZip(files);
        showToast('已下载全部结果');
      } else {
        showToast('没有可下载的内容');
      }
    });

    // Copy buttons & download buttons on each result card
    document.querySelectorAll('.btn-copy').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const target = document.getElementById(targetId);
        if (target && target.value.trim()) {
          copyToClipboard(target.value.trim());
          showToast('已复制');
        } else {
          showToast('没有内容');
        }
      });
    });

    document.querySelectorAll('.btn-download').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const filename = btn.dataset.filename || 'result.txt';
        const target = document.getElementById(targetId);
        if (target && target.value.trim()) {
          downloadText(filename, target.value.trim());
          showToast('已下载');
        } else {
          showToast('没有内容');
        }
      });
    });
  },

  _run() {
    const input = document.getElementById('sorter-input');
    if (!input || !input.value.trim()) {
      showToast('请先输入数据');
      return;
    }

    const result = this.sort(input.value);

    this._populateOutput('output-ipc', 'count-ipc', result.ipc);
    this._populateOutput('output-url', 'count-url', result.urls);
    this._populateOutput('output-subdomain', 'count-subdomain', result.subdomains);
    this._populateOutput('output-domain', 'count-domain', result.domains);
    this._populateOutput('output-ip', 'count-ip', result.ips);

    document.getElementById('sorter-bulk').style.display = 'flex';
    showToast(`分拣完成：${result.ips.length} 个IP，${result.domains.length} 个域名，${result.urls.length} 个URL`);
  },

  _populateOutput(outputId, countId, arr) {
    const output = document.getElementById(outputId);
    const count = document.getElementById(countId);
    if (output) output.value = arr.join('\n');
    if (count) count.textContent = arr.length;
  },

  _clearResults() {
    ['output-ipc', 'output-url', 'output-subdomain', 'output-domain', 'output-ip'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    ['count-ipc', 'count-url', 'count-subdomain', 'count-domain', 'count-ip'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '0';
    });
    document.getElementById('sorter-bulk').style.display = 'none';
  }
};
