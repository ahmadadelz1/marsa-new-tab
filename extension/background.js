// The only background code: clicking the toolbar button opens a new tab.
chrome.action.onClicked.addListener(() => chrome.tabs.create({}));
