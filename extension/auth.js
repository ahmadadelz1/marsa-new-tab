// Google sign-in, shared by the Drive backup and the Tasks sync. Each feature asks only for its own permission.
import { GOOGLE_CLIENT_ID } from './config.js';

/** Gets an access token. It lives in memory-only session storage and lasts about an hour. */
export async function token({ key, scopes, interactive = false, email }) {
  const saved = (await chrome.storage.session.get(key))[key];
  if (saved && saved.until > Date.now() + 60000 && !(interactive && !email)) return saved.value;
  const state = crypto.randomUUID();
  const q = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, response_type: 'token', redirect_uri: chrome.identity.getRedirectURL(), scope: scopes.join(' '), state });
  if (email) q.set('login_hint', email);
  if (!interactive) q.set('prompt', 'none'); else if (!email) q.set('prompt', 'select_account');
  const back = await chrome.identity.launchWebAuthFlow({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q, interactive });
  const r = new URLSearchParams(new URL(back).hash.slice(1));
  if (r.get('state') !== state || !r.get('access_token')) throw new Error('signin');
  if (!(r.get('scope') ?? '').split(' ').includes(scopes[0])) throw new Error('scope');
  await chrome.storage.session.set({ [key]: { value: r.get('access_token'), until: Date.now() + (+r.get('expires_in') || 3000) * 1000 } });
  return r.get('access_token');
}
