/**
 * Asset Toolkit — Main Controller
 * Tab switching, initialization, global handlers
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize all modules
  AssetSorter.bindUI();
  TextProcessor.bindUI();
  SetOperations.bindUI();

  // Tab switching
  initTabs();

  // Keyboard shortcuts
  initKeyboardShortcuts();

  // Initial char counts
  updateCharCount('sorter-input', 'sorter-count');
  updateCharCount('processor-input', 'processor-count');
  updateCharCount('set-a-input', 'set-a-count');
  updateCharCount('set-b-input', 'set-b-count');
});

function initTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;

      // Update active states
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      tabPanels.forEach(p => p.classList.remove('active'));
      const panel = document.getElementById(tabId);
      if (panel) {
        panel.classList.add('active');
      }

      // Update char counts for the new panel
      if (tabId === 'tab-sorter') {
        updateCharCount('sorter-input', 'sorter-count');
      } else if (tabId === 'tab-processor') {
        updateCharCount('processor-input', 'processor-count');
      } else if (tabId === 'tab-sets') {
        updateCharCount('set-a-input', 'set-a-count');
        updateCharCount('set-b-input', 'set-b-count');
      }
    });
  });
}

function initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to run current panel's main action
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      const activePanel = document.querySelector('.tab-panel.active');
      if (!activePanel) return;

      if (activePanel.id === 'tab-sorter') {
        document.getElementById('sorter-run')?.click();
      }
      // Processor and Sets have individual operation buttons
    }
    // Ctrl/Cmd + 1/2/3 to switch tabs
    if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '3') {
      e.preventDefault();
      const index = parseInt(e.key) - 1;
      const btn = document.querySelectorAll('.tab-btn')[index];
      if (btn) btn.click();
    }
  });
}
