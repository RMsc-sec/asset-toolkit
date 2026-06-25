/**
 * Background Service Worker
 * Listens for extension icon click → opens independent tab page
 */
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({
    url: chrome.runtime.getURL('fullpage.html'),
    active: true
  });
});
