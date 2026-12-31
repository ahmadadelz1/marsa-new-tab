// The automatic Google Drive backup. It runs in the background worker, so a change is saved even if its tab
// is closed at once, or it came from Google Tasks or a notification with no tab open. One upload at a time.
import * as google from './gdrive.js';
import { sanitize } from './model.js';

/** The backup file. sanitize() writes the fields in the same order as the page does, so the two can be compared. */
const backupText = (state, wallpaper) => JSON.stringify({ app: 'marsa-new-tab', state: sanitize(state), wallpaper: wallpaper ?? null });
const digest = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function once(force) {
  const account = await google.account();
  // "hold" means a sign-in is still asking whether to restore: nothing may be uploaded until that is answered.
  if (!google.available() || !account || account.hold) { await chrome.alarms.clear('drive'); return { ok: false }; }
  const { state, wallpaper, googleHash } = await chrome.storage.local.get(['state', 'wallpaper', 'googleHash']);
  if (!state) return { ok: false };
  const text = backupText(state, wallpaper), hash = await digest(text);
  if (!force && hash === googleHash) { await chrome.alarms.clear('drive'); return { ok: true }; }
  try {
    await google.write(text);
    await chrome.storage.local.set({ googleAt: Date.now(), googleHash: hash, googleError: null });
    await chrome.alarms.clear('drive');
    return { ok: true };
  } catch (e) {
    const error = e.status === 403 ? 'refused' : e.status === 401 || (!e.status && e.name !== 'TypeError') ? 'signin' : 'offline';
    await chrome.storage.local.set({ googleError: error });
    if (error === 'offline') await chrome.alarms.create('drive', { delayInMinutes: 5 });
    else await chrome.alarms.clear('drive'); // needs the person; the next change tries again
    return { ok: false, error };
  }
}

let chain = Promise.resolve();
/** Uploads now if something changed, or regardless when `force` is set. Never throws. */
export const backup = (force) => (chain = chain.then(() => once(force)).catch(() => ({ ok: false })));

let timer;
/** Uploads a few seconds after the last change. The alarm covers the worker being stopped before then. */
export async function backupSoon() {
  if (!await google.account()) return;
  clearTimeout(timer); timer = setTimeout(backup, 4000);
  await chrome.alarms.create('drive', { delayInMinutes: 1 });
}
