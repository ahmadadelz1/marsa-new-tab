// Clicking the toolbar button opens a new tab.
chrome.action.onClicked.addListener(() => chrome.tabs.create({}));

// After the extension restarts itself to update (see update.js), its open tabs are put back.
chrome.runtime.onInstalled.addListener(async () => {
  const { restart } = await chrome.storage.local.get('restart');
  if (!restart?.tabs) return;
  await chrome.storage.local.set({ restart: { version: restart.version, at: restart.at } });
  if (Date.now() - restart.at < 60e3) for (const id of restart.tabs) chrome.tabs.update(id, { url: 'chrome://newtab/' }).catch(() => {});
});
