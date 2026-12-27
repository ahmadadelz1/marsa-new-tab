// Reads the shortcuts and folders in a backup file made by the Infinity New Tab extension.
// Nothing is downloaded: icons stored on that extension's servers are replaced by the bundled ones.
import { cleanUrl } from './model.js';

const PAGES = { gmail: 'https://mail.google.com/', bookmarks: 'edge://favorites/', history: 'chrome://history/', extension: 'chrome://extensions/', 'chrome-apps': 'chrome://extensions/' };
const APP = { todos: ['todo', 'To-do'], notes: ['notes', 'Notes'] };

/** Turns "rgb(1, 2, 3)", "#abc", "aabbcc" and similar into #rrggbb, or null when there is no solid color. */
function hex(color) {
  const c = String(color ?? '').trim().toLowerCase(), rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?/.exec(c);
  if (rgb) return rgb[4] === '0' ? null : '#' + rgb.slice(1, 4).map((n) => Math.min(255, +n).toString(16).padStart(2, '0')).join('');
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/.exec(c);
  return m && '#' + (m[1].length === 3 ? [...m[1]].map((x) => x + x).join('') : m[1]);
}
const clean = (name) => String(name ?? '').replace(/[\u200e\u200f]/g, '').trim();

function convert(i, skipped) {
  if (!i || typeof i !== 'object') return null;
  if (Array.isArray(i.children)) {
    const items = i.children.map((c) => convert(c, skipped)).filter((c) => c && c.type !== 'folder');
    return items.length ? { type: 'folder', name: clean(i.name) || 'Folder', items } : null;
  }
  const target = String(i.target ?? ''), own = /^infinity:\/\/([a-z-]+)/.exec(target)?.[1], name = clean(i.name);
  if (Object.hasOwn(APP, own ?? '')) return { type: 'app', app: APP[own][0], name: APP[own][1] };
  const url = cleanUrl(own ? PAGES[own] : target);
  if (!url) { skipped.push(name || target); return null; }
  const picture = /^data:image\/(png|jpeg|webp);base64,/.test(i.bgImage) ? i.bgImage : null, letters = !picture && i.bgType === 'color';
  return { type: 'link', name, url, icon: picture ?? (letters ? 'letter' : null), color: hex(i.bgColor), text: letters ? clean(i.bgText) : null };
}

/** The oldest format kept icons as a flat list, with a folder number on each. */
function oldPages(data) {
  let icons = data.icons;
  if (!icons && typeof data.main === 'string') icons = JSON.parse(decodeURIComponent(data.main));
  if (!Array.isArray(icons)) return null;
  const folders = {}, info = data.settings?.folderInfo ?? {}, named = { todos: 'todos', notepad: 'notes', bookmarks: 'bookmarks', history: 'history', gmail: 'gmail', apps: 'extension' };
  return icons.filter(Array.isArray).map((page) => page.reduce((out, i) => {
    if (!i) return out;
    const src = i.src ?? i.ico ?? '', words = i.showText ?? (i.title && !i.ico ? i.title.slice(0, 2) : '');
    const item = { name: i.name, target: i.url ?? (Object.hasOwn(named, i.type ?? '') ? `infinity://${named[i.type]}` : ''), bgImage: src, bgType: src || !words ? 'image' : 'color', bgText: words, bgColor: i.bgColor };
    const id = i._v2?.folderId;
    if (!id) out.push(item);
    else if (folders[id]) folders[id].children.push(item);
    else out.push(folders[id] = { name: info[id]?.name, children: [item] });
    return out;
  }, []));
}

/** Returns { pages, skipped }, or null when the data is not a backup from that extension. */
export function readInfinity(data) {
  try {
    const sites = (data?.data ?? data?.backupData)?.site?.sites;
    const from = Array.isArray(sites) ? sites.filter(Array.isArray) : data && !data.app ? oldPages(data) : null;
    if (!from) return null;
    const skipped = [], pages = from.map((p) => p.map((i) => convert(i, skipped)).filter(Boolean)).filter((p) => p.length);
    return { pages, skipped };
  } catch { return null; }
}

export const countLinks = (pages) => pages.flat().reduce((n, i) => n + (i.type === 'folder' ? i.items.length : 1), 0);

/** Leaves out anything that is already in `have`, and anything listed twice. */
export function onlyNew(pages, have) {
  const key = (i) => (i.type === 'app' ? `app:${i.app}` : i.url), seen = new Set(have.flat().flatMap((i) => (i.type === 'folder' ? i.items : [i])).map(key));
  const fresh = (i) => !seen.has(key(i)) && !!seen.add(key(i));
  return pages.map((p) => p.map((i) => (i.type === 'folder' ? { ...i, items: i.items.filter(fresh) } : fresh(i) ? i : null)).filter((i) => i && (i.type !== 'folder' || i.items.length))).filter((p) => p.length);
}
