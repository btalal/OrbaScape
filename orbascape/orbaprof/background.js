chrome.action.onClicked.addListener(tab => {
  const url = tab.url || '';
  const pdf = /^(https?|file):.*\.pdf($|[?#])/i.test(url);
  chrome.tabs.create({ url: chrome.runtime.getURL('cours.html') + (pdf ? '?src=' + encodeURIComponent(url) : ''), index: tab.index + 1 });
});
