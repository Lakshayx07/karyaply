chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeBackgroundColor({ color: '#0071e3' });
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes.karyaply_applications) {
    const apps = changes.karyaply_applications.newValue;
    const count = Array.isArray(apps) ? apps.length : 0;
    chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
  }
});
