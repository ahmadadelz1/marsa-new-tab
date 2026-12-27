// For a copy loaded from a folder: when the files in that folder are newer than the running version, restart to use them.
// Copies from a web store are updated by the browser, and there the two versions are always the same.
export const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 4; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false; };

/** Returns true when the extension is about to restart. */
export async function restartIfNewer() {
  try {
    const running = chrome.runtime.getManifest(); if (running.update_url) return false;
    const { version } = await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json();
    if (!newer(version, running.version)) return false;
    const { restart } = await chrome.storage.local.get('restart');
    if (restart?.version === version && Date.now() - restart.at < 600e3) return false; // it didn't work a moment ago, so don't loop
    const open = await chrome.runtime.getContexts?.({ contextTypes: ['TAB'] }) ?? [await chrome.tabs.getCurrent()];
    await chrome.storage.local.set({ restart: { version, at: Date.now(), tabs: open.map((c) => c.tabId ?? c.id) } });
    chrome.runtime.reload();
    return true;
  } catch { return false; }
}

/** The version that ran before, the first time a new one runs after an update. Otherwise null. */
export async function justUpdated() {
  const { version } = chrome.runtime.getManifest(), { seen } = await chrome.storage.local.get('seen');
  if (seen === version) return null;
  await chrome.storage.local.set({ seen: version });
  return seen ?? null;
}
