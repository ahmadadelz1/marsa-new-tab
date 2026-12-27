// Google sign-in backup. Uses the drive.file permission: the extension can see only the files it
// created itself, never the rest of your Drive. Requests go straight from this browser to Google.
import { GOOGLE_CLIENT_ID } from './config.js';

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = 'Marsa New Tab', KEEP = 30;

export const available = () => !!GOOGLE_CLIENT_ID;
export const account = async () => (await chrome.storage.local.get('google')).google ?? null; // { email, device, folder }
const setAccount = (google) => chrome.storage.local.set({ google });

/** Gets an access token. It lives in memory-only session storage and lasts about an hour. */
async function token(interactive, email) {
  const { gtoken } = await chrome.storage.session.get('gtoken');
  if (gtoken && gtoken.until > Date.now() + 60000 && !(interactive && !email)) return gtoken.value;
  const state = crypto.randomUUID();
  const q = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, response_type: 'token', redirect_uri: chrome.identity.getRedirectURL(), scope: SCOPE, state });
  if (email) q.set('login_hint', email);
  if (!interactive) q.set('prompt', 'none'); else if (!email) q.set('prompt', 'select_account');
  const back = await chrome.identity.launchWebAuthFlow({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q, interactive });
  const r = new URLSearchParams(new URL(back).hash.slice(1));
  if (r.get('state') !== state || !r.get('access_token')) throw new Error('signin');
  if (!(r.get('scope') ?? '').split(' ').includes(SCOPE)) throw new Error('scope');
  await chrome.storage.session.set({ gtoken: { value: r.get('access_token'), until: Date.now() + (+r.get('expires_in') || 3000) * 1000 } });
  return r.get('access_token');
}

async function call(url, opt = {}, interactive = false, retry = true) {
  const acc = await account();
  const res = await fetch(url, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + await token(interactive, acc?.email) } });
  if (res.status === 401 && retry) { await chrome.storage.session.remove('gtoken'); return call(url, opt, interactive, false); }
  if (!res.ok) throw Object.assign(new Error('drive ' + res.status), { status: res.status });
  return res;
}
const json = async (...a) => (await call(...a)).json();
const list = async (q) => (await json(`${API}/files?${new URLSearchParams({ q, pageSize: '200', orderBy: 'modifiedTime desc', fields: 'files(id,name,modifiedTime)' })}`)).files ?? [];

export async function signIn() {
  await token(true, null);
  const { user } = await json(`${API}/about?fields=user(emailAddress)`);
  const google = { email: user.emailAddress, device: (await account())?.device ?? crypto.randomUUID().slice(0, 6), folder: null };
  await setAccount(google);
  return google;
}
export async function signOut() {
  const { gtoken } = await chrome.storage.session.get('gtoken');
  if (gtoken) fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: gtoken.value }) }).catch(() => {});
  await chrome.storage.session.remove('gtoken');
  await chrome.storage.local.remove(['google', 'googleAt']);
}

async function folder() {
  const acc = await account();
  const found = (await list(`mimeType='application/vnd.google-apps.folder' and name='${FOLDER}' and trashed=false`));
  const id = found.find((f) => f.id === acc.folder)?.id ?? found[0]?.id
    ?? (await json(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) })).id;
  if (id !== acc.folder) await setAccount({ ...acc, folder: id });
  return id;
}
const backups = async (dir) => (await list(`'${dir}' in parents and trashed=false`)).filter((f) => f.name.startsWith('marsa-backup-'));

/** Newest backup from any computer: { when, text() }, or null. */
export async function newest() {
  const f = (await backups(await folder()))[0];
  return f ? { when: Date.parse(f.modifiedTime), text: async () => (await call(`${API}/files/${f.id}?alt=media`)).text() } : null;
}
/** Writes today's backup for this computer and keeps its newest 30. */
export async function write(text, interactive) {
  await token(interactive, (await account()).email);
  const acc = await account(), dir = await folder(), all = await backups(dir);
  const name = `marsa-backup-${new Date().toLocaleDateString('en-CA')}-${acc.device}.json`;
  const mine = all.find((f) => f.name === name);
  if (mine) await call(`${UPLOAD}/${mine.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text });
  else {
    const b = 'b' + crypto.randomUUID();
    const body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [dir] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n`, text, `\r\n--${b}--`]);
    await call(`${UPLOAD}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body });
  }
  for (const f of all.filter((x) => x.name.endsWith(`-${acc.device}.json`)).slice(KEEP)) await call(`${API}/files/${f.id}`, { method: 'DELETE' }).catch(() => {});
}
