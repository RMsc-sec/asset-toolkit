/**
 * Module 3: 文本集合运算
 * 
 * 两个集合的交集、差集、并集、对称差
 */

const SetOperations = {
  /** Bind UI events */
  bindUI() {
    // Input event listeners
    const inputA = document.getElementById('set-a-input');
    const inputB = document.getElementById('set-b-input');

    inputA?.addEventListener('input', () => {
      updateCharCount('set-a-input', 'set-a-count');
      this._updateAllStats();
    });

    inputB?.addEventListener('input', () => {
      updateCharCount('set-b-input', 'set-b-count');
      this._updateAllStats();
    });

    // Paste buttons
    document.getElementById('set-a-paste')?.addEventListener('click', async () => {
      const text = await pasteFromClipboard();
      if (text && inputA) {
        inputA.value = text;
        updateCharCount('set-a-input', 'set-a-count');
        this._updateAllStats();
        showToast('已粘贴到集合A');
      }
    });

    document.getElementById('set-b-paste')?.addEventListener('click', async () => {
      const text = await pasteFromClipboard();
      if (text && inputB) {
        inputB.value = text;
        updateCharCount('set-b-input', 'set-b-count');
        this._updateAllStats();
        showToast('已粘贴到集合B');
      }
    });

    // Clear buttons
    document.getElementById('set-a-clear')?.addEventListener('click', () => {
      if (inputA) {
        inputA.value = '';
        updateCharCount('set-a-input', 'set-a-count');
        this._updateAllStats();
      }
    });

    document.getElementById('set-b-clear')?.addEventListener('click', () => {
      if (inputB) {
        inputB.value = '';
        updateCharCount('set-b-input', 'set-b-count');
        this._updateAllStats();
      }
    });

    // Operation buttons
    document.querySelectorAll('.btn-op-vertical').forEach(btn => {
      btn.addEventListener('click', () => {
        const op = btn.dataset.setop;
        if (!op) return;
        const a = document.getElementById('set-a-input')?.value || '';
        const b = document.getElementById('set-b-input')?.value || '';
        
        if (!a.trim() && !b.trim()) {
          showToast('请至少在一个集合中输入数据');
          return;
        }

        this._executeOp(op, a, b);
      });
    });

    // Copy & download
    const copyBtn = document.querySelector('#set-result-card .btn-copy');
    const downloadBtn = document.querySelector('#set-result-card .btn-download');

    copyBtn?.addEventListener('click', () => {
      const target = document.getElementById('set-output');
      if (target && target.value.trim()) {
        copyToClipboard(target.value.trim());
        showToast('已复制');
      }
    });

    downloadBtn?.addEventListener('click', () => {
      const target = document.getElementById('set-output');
      if (target && target.value.trim()) {
        downloadText('set-result.txt', target.value.trim());
        showToast('已下载');
      }
    });
  },

  /**
   * Execute a set operation
   * @param {string} op - 'intersect' | 'diff-ab' | 'diff-ba' | 'union' | 'symdiff'
   * @param {string} textA
   * @param {string} textB
   */
  _executeOp(op, textA, textB) {
    const setA = new Set(parseLines(textA));
    const setB = new Set(parseLines(textB));
    let result = [];
    let title = '';

    switch (op) {
      case 'intersect':
        result = [...setA].filter(x => setB.has(x));
        title = 'A ∩ B 交集';
        break;
      case 'diff-ab':
        result = [...setA].filter(x => !setB.has(x));
        title = 'A − B 差集';
        break;
      case 'diff-ba':
        result = [...setB].filter(x => !setA.has(x));
        title = 'B − A 差集';
        break;
      case 'union':
        result = [...new Set([...setA, ...setB])];
        title = 'A ∪ B 并集';
        break;
      case 'symdiff':
        const onlyA = [...setA].filter(x => !setB.has(x));
        const onlyB = [...setB].filter(x => !setA.has(x));
        result = [...onlyA, ...onlyB];
        title = 'A △ B 对称差集';
        break;
      default:
        result = [];
    }

    result.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

    document.getElementById('set-result-title').textContent = title;
    document.getElementById('set-output').value = result.join('\n');
    document.getElementById('set-result-count').textContent = result.length;
    document.getElementById('set-result-card').style.display = 'block';

    showToast(`${title}: ${result.length} 条结果`);
  },

  /** Update all set statistics */
  _updateAllStats() {
    const textA = document.getElementById('set-a-input')?.value || '';
    const textB = document.getElementById('set-b-input')?.value || '';
    const setA = new Set(parseLines(textA));
    const setB = new Set(parseLines(textB));

    const intersection = [...setA].filter(x => setB.has(x)).length;
    const diffAB = setA.size - intersection;
    const diffBA = setB.size - intersection;
    const union = setA.size + setB.size - intersection;
    const symDiff = diffAB + diffBA;

    document.getElementById('sstat-a').textContent = setA.size;
    document.getElementById('sstat-b').textContent = setB.size;
    document.getElementById('sstat-inter').textContent = intersection;
    document.getElementById('sstat-diffab').textContent = diffAB;
    document.getElementById('sstat-diffba').textContent = diffBA;
    document.getElementById('sstat-union').textContent = union;

    if (textA.trim() || textB.trim()) {
      document.getElementById('sets-stats').style.display = 'grid';
    } else {
      document.getElementById('sets-stats').style.display = 'none';
    }
  }
};
