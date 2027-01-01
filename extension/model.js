// Data rules: defaults, validation, and moving items around. No page code here.
import { REMINDER_SOUNDS } from './chime.js';

// id: [name, address, icon, group]. 'default' uses whatever search engine the browser is set to.
export const ENGINES = {
  default: ['Browser default', null, null, 'Web'],
  google: ['Google', 'https://www.google.com/search?q=', 'google', 'Web'],
  bing: ['Bing', 'https://www.bing.com/search?q=', 'microsoftbing', 'Web'],
  duckduckgo: ['DuckDuckGo', 'https://duckduckgo.com/?q=', 'duckduckgo', 'Web'],
  brave: ['Brave Search', 'https://search.brave.com/search?q=', 'brave', 'Web'],
  yahoo: ['Yahoo', 'https://search.yahoo.com/search?p=', 'yahoo', 'Web'],
  ecosia: ['Ecosia', 'https://www.ecosia.org/search?q=', 'ecosia', 'Web'],
  startpage: ['Startpage', 'https://www.startpage.com/sp/search?query=', 'startpage', 'Web'],
  yandex: ['Yandex', 'https://yandex.com/search/?text=', null, 'Web'],
  images: ['Google Images', 'https://www.google.com/search?udm=2&q=', 'google', 'Web'],
  chatgpt: ['ChatGPT', 'https://chatgpt.com/?q=', 'openai', 'Ask AI'],
  claude: ['Claude', 'https://claude.ai/new?q=', 'claude', 'Ask AI'],
  perplexity: ['Perplexity', 'https://www.perplexity.ai/search?q=', 'perplexity', 'Ask AI'],
  wikipedia: ['Wikipedia', 'https://en.wikipedia.org/w/index.php?search=', 'wikipedia', 'Learn'],
  scholar: ['Google Scholar', 'https://scholar.google.com/scholar?q=', 'googlescholar', 'Learn'],
  pubmed: ['PubMed', 'https://pubmed.ncbi.nlm.nih.gov/?term=', 'pubmed', 'Learn'],
  translate: ['Translate', 'https://translate.google.com/?sl=auto&op=translate&text=', 'googletranslate', 'Learn'],
  github: ['GitHub', 'https://github.com/search?q=', 'github', 'Learn'],
  stackoverflow: ['Stack Overflow', 'https://stackoverflow.com/search?q=', 'stackoverflow', 'Learn'],
  youtube: ['YouTube', 'https://www.youtube.com/results?search_query=', 'youtube', 'Media and social'],
  spotify: ['Spotify', 'https://open.spotify.com/search/', 'spotify', 'Media and social'],
  reddit: ['Reddit', 'https://www.reddit.com/search/?q=', 'reddit', 'Media and social'],
  x: ['X', 'https://x.com/search?q=', 'x', 'Media and social'],
  facebook: ['Facebook', 'https://www.facebook.com/search/top?q=', 'facebook', 'Media and social'],
  pinterest: ['Pinterest', 'https://www.pinterest.com/search/pins/?q=', 'pinterest', 'Media and social'],
  linkedin: ['LinkedIn', 'https://www.linkedin.com/search/results/all/?keywords=', 'linkedin', 'Media and social'],
  maps: ['Google Maps', 'https://www.google.com/maps/search/?api=1&query=', 'googlemaps', 'Places and shopping'],
  amazon: ['Amazon', 'https://www.amazon.com/s?k=', 'amazon', 'Places and shopping'],
  amazoneg: ['Amazon Egypt', 'https://www.amazon.eg/s?k=', 'amazon', 'Places and shopping'],
  ebay: ['eBay', 'https://www.ebay.com/sch/i.html?_nkw=', 'ebay', 'Places and shopping'],
  sketchfab: ['Sketchfab', 'https://sketchfab.com/search?type=models&q=', 'sketchfab', '3D models'],
  thingiverse: ['Thingiverse', 'https://www.thingiverse.com/search?q=', 'thingiverse', '3D models'],
  printables: ['Printables', 'https://www.printables.com/search/models?q=', 'printables', '3D models'],
  makerworld: ['MakerWorld', 'https://makerworld.com/en/search/models?keyword=', 'makerworld', '3D models'],
  thangs: ['Thangs', 'https://thangs.com/search/%s?scope=all', null, '3D models'],
  cgtrader: ['CGTrader', 'https://www.cgtrader.com/3d-models?keywords=', 'cgtrader', '3D models'],
  turbosquid: ['TurboSquid', 'https://www.turbosquid.com/Search/3D-Models?keyword=', 'turbosquid', '3D models'],
  free3d: ['Free3D', 'https://free3d.com/3d-models/', null, '3D models'],
  cults: ['Cults', 'https://cults3d.com/en/search?q=', null, '3D models'],
  grabcad: ['GrabCAD', 'https://grabcad.com/library?query=', 'grabcad', '3D models'],
  fab: ['Fab', 'https://www.fab.com/search?q=', null, '3D models'],
  blenderkit: ['BlenderKit', 'https://www.blenderkit.com/asset-gallery?query=', 'blender', '3D models'],
  polyhaven: ['Poly Haven', 'https://polyhaven.com/all?s=', 'polyhaven', '3D textures and HDRI'],
  ambientcg: ['ambientCG', 'https://ambientcg.com/list?q=', null, '3D textures and HDRI'],
  poliigon: ['Poliigon', 'https://www.poliigon.com/search?query=', null, '3D textures and HDRI'],
  texturescom: ['Textures.com', 'https://www.textures.com/search?q=', null, '3D textures and HDRI'],
  behance: ['Behance', 'https://www.behance.net/search/projects?search=', 'behance', 'Design inspiration'],
  dribbble: ['Dribbble', 'https://dribbble.com/search/', 'dribbble', 'Design inspiration'],
  artstation: ['ArtStation', 'https://www.artstation.com/search?query=', 'artstation', 'Design inspiration'],
  freepik: ['Freepik', 'https://www.freepik.com/search?query=', 'freepik', 'Graphics and photos'],
  vecteezy: ['Vecteezy', 'https://www.vecteezy.com/free-vector/', null, 'Graphics and photos'],
  envato: ['Envato Elements', 'https://elements.envato.com/all-items/', 'envato', 'Graphics and photos'],
  adobestock: ['Adobe Stock', 'https://stock.adobe.com/search?k=', 'adobe', 'Graphics and photos'],
  shutterstock: ['Shutterstock', 'https://www.shutterstock.com/search/', 'shutterstock', 'Graphics and photos'],
  unsplash: ['Unsplash', 'https://unsplash.com/s/photos/', 'unsplash', 'Graphics and photos'],
  pexels: ['Pexels', 'https://www.pexels.com/search/', 'pexels', 'Graphics and photos'],
  pixabay: ['Pixabay', 'https://pixabay.com/images/search/', 'pixabay', 'Graphics and photos'],
  googlefonts: ['Google Fonts', 'https://fonts.google.com/?query=', 'googlefonts', 'Fonts and icons'],
  dafont: ['DaFont', 'https://www.dafont.com/search.php?q=', null, 'Fonts and icons'],
  flaticon: ['Flaticon', 'https://www.flaticon.com/search?word=', 'flaticon', 'Fonts and icons'],
  icons8: ['Icons8', 'https://icons8.com/icons/set/', 'icons8', 'Fonts and icons'],
  nounproject: ['Noun Project', 'https://thenounproject.com/search/icons/?q=', 'nounproject', 'Fonts and icons'],
};
export const WALLS = { dusk: 'Dusk', sinai: 'Desert', night: 'Night', sea: 'Sea', forest: 'Forest', slate: 'Slate' };
export const COLORS = ['#c2503e', '#b5651d', '#8a7a1f', '#3f7d4e', '#1f7a80', '#2f6db3', '#5a57b8', '#8e4a94', '#4b5563'];
const APPS = { todo: 'To-do', notes: 'Notes' };

export const SNOOZES = { 5: '5 minutes', 10: '10 minutes', 15: '15 minutes', 30: '30 minutes' };
export const uid = () => crypto.randomUUID();
const link = (name, url) => ({ id: uid(), type: 'link', name, url, icon: null, color: null, text: null });

// Fonts that ship with Windows or macOS, so nothing is downloaded.
export const FONTS = {
  modern: ['Modern', '"Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif'],
  condensed: ['Condensed', 'Bahnschrift, "DIN Alternate", "Arial Narrow", sans-serif'],
  classic: ['Classic', 'Georgia, "Times New Roman", serif'],
  bookish: ['Bookish', 'Cambria, "Palatino Linotype", Palatino, serif'],
  friendly: ['Friendly', '"Trebuchet MS", Verdana, sans-serif'],
  mono: ['Digital', 'Consolas, "Cascadia Mono", Menlo, monospace'],
  bold: ['Poster', 'Impact, "Arial Black", sans-serif'],
  script: ['Handwritten', '"Segoe Script", "Ink Free", "Bradley Hand", cursive'],
};
export const DATES = {
  long: ['Sunday 27 December', { weekday: 'long', day: 'numeric', month: 'long' }],
  full: ['Sunday 27 December 2026', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }],
  short: ['Sun 27 Dec', { weekday: 'short', day: 'numeric', month: 'short' }],
  numbers: ['27/12/2026', { day: '2-digit', month: '2-digit', year: 'numeric' }],
};
export const ANIMATIONS = { slide: 'Slide', fade: 'Fade', zoom: 'Zoom', flip: 'Flip', rise: 'Rise', none: 'None' };

export const DEFAULT_SETTINGS = {
  engine: 'default', newTab: false, clock24: false, showClock: true, showDate: true, showSearch: true, showWeather: false,
  showLabels: true, cols: 8, rows: 3, icon: 72, round: 25, wall: 'dusk', dim: 10, blur: 0,
  labelColor: '#ffffff', labelSize: 13, pageAnim: 'slide', openAnim: 'rise', animSpeed: 320,
  clockColor: '#ffffff', clockSize: 96, clockFont: 'modern', clockWeight: 300, seconds: false,
  dateColor: '#ffffff', dateSize: 17, dateFont: 'modern', dateStyle: 'long',
  notifyDue: true, remindTime: '09:00', remindSound: 'chime', remindVolume: 80, remindRepeat: false, snooze: '10', sidebar: false, todoClosed: false, notesClosed: false, todoSide: 'left', notesSide: 'right', sidebarTop: 'todo', leftWidth: 300, rightWidth: 300, celebrate: true, sound: true, volume: 60,
};
export const OPENINGS = { rise: 'Rise up', drop: 'Drop down', pop: 'Pop in', gather: 'Gather from the edges', fade: 'Fade in', none: 'None' };
export const SIDES = { left: 'Left side', right: 'Right side', off: 'Hidden' };
export const RANGES = { cols: [3, 12], rows: [1, 8], icon: [48, 104], round: [0, 50], dim: [0, 70], blur: [0, 40],
  labelSize: [10, 22], animSpeed: [120, 1200], clockSize: [32, 220], clockWeight: [200, 800], dateSize: [11, 48], leftWidth: [220, 640], rightWidth: [220, 640], volume: [0, 100], remindVolume: [0, 100] };
const CHOICES = { snooze: SNOOZES, remindSound: REMINDER_SOUNDS, engine: ENGINES, pageAnim: ANIMATIONS, openAnim: OPENINGS, clockFont: FONTS, dateFont: FONTS, dateStyle: DATES, todoSide: SIDES, notesSide: SIDES, sidebarTop: { todo: 'Tasks', notes: 'Notes' } };
const HEX = /^#[0-9a-f]{6}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY = /^\d{4}-\d\d-\d\d$/, MOMENT = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;

/* ---------- search sites: the built-in ones, your own, and how the list is arranged ---------- */
export const CATEGORIES = ['Web', 'My sites', '3D models', '3D textures and HDRI', 'Design inspiration', 'Graphics and photos', 'Fonts and icons', 'Ask AI', 'Learn', 'Media and social', 'Places and shopping'];
export const TEST_WORD = 'marsa';
export const noSearch = () => ({ custom: [], cats: [], moved: {}, hidden: [], folded: [], order: [], catOrder: [], icons: {} });
/** Every search site as id: [name, address, logo, category]. */
export function allEngines(search) {
  const out = {};
  for (const [id, [name, url, logo, cat]] of Object.entries(ENGINES)) out[id] = [name, url, logo, search?.moved?.[id] ?? cat];
  for (const c of search?.custom ?? []) out[c.id] = [c.name, c.url, null, c.cat];
  // The ones you have arranged come first, in your order; the rest follow as they were.
  const first = (search?.order ?? []).filter((id) => Object.hasOwn(out, id));
  return first.length ? Object.fromEntries([...new Set([...first, ...Object.keys(out)])].map((id) => [id, out[id]])) : out;
}
/** Every category, in your order; ones you have not placed follow as they were. */
export function allCategories(search) {
  const all = [...CATEGORIES, ...(search?.cats ?? [])];
  return [...new Set([...(search?.catOrder ?? []).filter((c) => all.includes(c)), ...all])];
}
export const searchUrl = (address, text) => (address.includes('%s') ? address.replaceAll('%s', () => encodeURIComponent(text)) : address + encodeURIComponent(text));
const isTemplate = (v) => { if (typeof v !== 'string' || v.length > 800 || !v.includes('%s') || /\s/.test(v)) return false; try { return ['http:', 'https:'].includes(new URL(v.replaceAll('%s', 'x')).protocol); } catch { return false; } };
/** Turns the address of a results page for the test word into one for any word, or null if the word is not in it. */
export function templateFrom(text) {
  let t = String(text ?? '').trim().replaceAll('%s', TEST_WORD);
  if (!t || /\s/.test(t)) return null;
  if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
  let u;
  try { u = new URL(t); } catch { return null; }
  if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return null;
  const rest = u.href.slice(u.origin.length), out = u.origin + rest.replace(new RegExp(TEST_WORD, 'gi'), '%s');
  return isTemplate(out) ? out : null;
}
function cleanSearch(raw) {
  const s = noSearch(), list = (v) => (Array.isArray(v) ? v : []);
  s.cats = [...new Set(list(raw?.cats).map((c) => str(c, 40).trim()))].filter((c) => c && !CATEGORIES.includes(c)).slice(0, 30);
  const cats = [...CATEGORIES, ...s.cats], seen = new Set();
  for (const c of list(raw?.custom).slice(0, 200)) {
    const id = str(c?.id, 48), name = str(c?.name, 40).trim();
    if (!/^c-[\w-]+$/.test(id) || seen.has(id) || !name || !isTemplate(c.url)) continue;
    seen.add(id);
    s.custom.push({ id, name, url: c.url, cat: cats.includes(c.cat) ? c.cat : 'My sites' });
  }
  for (const [id, cat] of Object.entries(raw?.moved ?? {})) if (Object.hasOwn(ENGINES, id) && id !== 'default' && cats.includes(cat) && cat !== ENGINES[id][3]) s.moved[id] = cat;
  const known = allEngines(s);
  s.hidden = [...new Set(list(raw?.hidden))].filter((id) => typeof id === 'string' && id !== 'default' && Object.hasOwn(known, id));
  s.folded = [...new Set(list(raw?.folded))].filter((c) => cats.includes(c));
  s.order = [...new Set(list(raw?.order))].filter((id) => typeof id === 'string' && Object.hasOwn(known, id));
  s.catOrder = [...new Set(list(raw?.catOrder))].filter((c) => cats.includes(c));
  for (const [id, icon] of Object.entries(raw?.icons ?? {})) if (Object.hasOwn(known, id) && id !== 'default' && isPicture(icon) && icon.length < 60000) s.icons[id] = icon;
  return s;
}

export function defaults() {
  return {
    v: 1, settings: { ...DEFAULT_SETTINGS, engines: ['default'] }, notes: '', todo: [], todoTitle: 'To-do', notesTitle: 'Notes', weather: null,
    pages: [[
      link('Google', 'https://www.google.com/'), link('YouTube', 'https://www.youtube.com/'),
      link('Gmail', 'https://mail.google.com/'), link('WhatsApp', 'https://web.whatsapp.com/'),
      link('Facebook', 'https://www.facebook.com/'), link('Instagram', 'https://www.instagram.com/'),
      link('ChatGPT', 'https://chatgpt.com/'), link('Maps', 'https://maps.google.com/'),
      { id: uid(), type: 'folder', name: 'Google tools', items: [
        link('Drive', 'https://drive.google.com/'), link('Calendar', 'https://calendar.google.com/'),
        link('Photos', 'https://photos.google.com/'), link('Translate', 'https://translate.google.com/')] },
      { id: uid(), type: 'app', app: 'todo', name: 'To-do' },
      { id: uid(), type: 'app', app: 'notes', name: 'Notes' },
    ]],
    search: noSearch(),
  };
}

const HOSTISH = /^(localhost|\d{1,3}(\.\d{1,3}){3}|([\p{L}\p{N}_-]+\.)+\p{L}[\p{L}\p{N}-]+)(:\d+)?([/?#]|$)/u;
/** Turns typed text into a safe address, or null. Script and data addresses are refused. */
export function cleanUrl(text) {
  let t = String(text ?? '').trim();
  if (!t || /\s/.test(t)) return null;
  if (HOSTISH.test(t)) t = (/^(localhost|\d+\.)/.test(t) ? 'http://' : 'https://') + t;
  try {
    const u = new URL(t);
    if (['http:', 'https:'].includes(u.protocol) && u.hostname) return u.href;
    if (['edge:', 'chrome:'].includes(u.protocol)) return u.href;
  } catch { /* not an address */ }
  return null;
}
export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const isPicture = (v) => typeof v === 'string' && v.length < 600000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

/** Rebuilds state from anything (storage or a backup file), keeping only known, valid fields. */
export function sanitize(raw) {
  const s = { v: 1, settings: { ...DEFAULT_SETTINGS }, notes: str(raw?.notes, 200000), todo: [], todoTitle: str(raw?.todoTitle, 60).trim() || 'To-do', notesTitle: str(raw?.notesTitle, 60).trim() || 'Notes', weather: null, pages: [] };
  const rs = raw?.settings ?? {};
  for (const [k, d] of Object.entries(DEFAULT_SETTINGS)) {
    const v = rs[k];
    if (typeof d === 'boolean') { if (typeof v === 'boolean') s.settings[k] = v; }
    else if (RANGES[k]) { if (Number.isFinite(v)) s.settings[k] = Math.min(RANGES[k][1], Math.max(RANGES[k][0], Math.round(v))); }
    else if (CHOICES[k]) { if (typeof v === 'string' && Object.hasOwn(CHOICES[k], v)) s.settings[k] = v; }
    else if (k.endsWith('Color') && HEX.test(v)) s.settings[k] = v;
    else if (k === 'remindTime' && TIME.test(v)) s.settings[k] = v;
  }
  const w = raw?.weather;
  if (w && str(w.name, 80).trim() && Math.abs(w.lat) <= 90 && Math.abs(w.lon) <= 180) s.weather = { name: str(w.name, 80).trim(), lat: Number(w.lat), lon: Number(w.lon) };
  // Version 2.1 and earlier kept both on one side.
  if (['left', 'right'].includes(rs.sidebarSide) && !rs.todoSide) { s.settings.todoSide = rs.sidebarSide; s.settings.notesSide = rs.sidebarSide === 'left' ? 'right' : 'left'; }
  if (rs.wall === 'custom' || Object.hasOwn(WALLS, rs.wall)) s.settings.wall = rs.wall;
  if (Array.isArray(raw?.todo)) s.todo = cleanTasks(raw.todo);
  const seen = new Set();
  const item = (i, inFolder) => {
    if (!i || typeof i !== 'object') return null;
    let id = str(i.id, 64);
    if (!id || seen.has(id)) id = uid();
    seen.add(id);
    if (i.type === 'link') {
      const url = cleanUrl(i.url);
      if (!url) return null;
      const icon = i.icon === 'letter' || isPicture(i.icon) ? i.icon : null;
      return { id, type: 'link', name: str(i.name, 80) || hostOf(url), url, icon, color: HEX.test(i.color) ? i.color : null, text: str(i.text, 24).trim() || null };
    }
    if (i.type === 'app' && Object.hasOwn(APPS, i.app)) return { id, type: 'app', app: i.app, name: str(i.name, 80) || APPS[i.app] };
    if (i.type === 'folder' && !inFolder && Array.isArray(i.items)) {
      const items = i.items.map((x) => item(x, true)).filter(Boolean);
      return items.length ? { id, type: 'folder', name: str(i.name, 80) || 'Folder', color: HEX.test(i.color) ? i.color : null, items } : null;
    }
    return null;
  };
  if (Array.isArray(raw?.pages)) s.pages = raw.pages.filter(Array.isArray).map((p) => p.map((i) => item(i, false)).filter(Boolean));
  s.search = cleanSearch(raw?.search);
  // engine is the main one; engines is every one a search is sent to, main one first.
  const known = allEngines(s.search), usable = (e) => typeof e === 'string' && Object.hasOwn(known, e) && !s.search.hidden.includes(e);
  s.settings.engine = usable(rs.engine) ? rs.engine : 'default';
  const many = Array.isArray(rs.engines) ? rs.engines.filter((e) => usable(e) && e !== s.settings.engine) : [];
  s.settings.engines = [s.settings.engine, ...new Set(many)];
  return tidy(s);
}

/** Drops empty folders and pages, and flows icons that don't fit onto the next page. */
export function tidy(s) {
  const cap = s.settings.cols * s.settings.rows;
  s.pages = s.pages.map((p) => p.filter((i) => i.type !== 'folder' || i.items.length));
  for (let n = 0; n < s.pages.length; n++) {
    if (s.pages[n].length > cap) {
      const extra = s.pages[n].splice(cap);
      if (s.pages[n + 1]) s.pages[n + 1].unshift(...extra); else s.pages.push(extra);
    }
  }
  s.pages = s.pages.filter((p) => p.length);
  if (!s.pages.length) s.pages.push([]);
  return s;
}

export function locate(s, id) {
  for (let page = 0; page < s.pages.length; page++) {
    const list = s.pages[page];
    for (let index = 0; index < list.length; index++) {
      if (list[index].id === id) return { list, index, page, item: list[index], folder: null };
      if (list[index].type === 'folder') {
        const j = list[index].items.findIndex((i) => i.id === id);
        if (j >= 0) return { list: list[index].items, index: j, page, item: list[index].items[j], folder: list[index] };
      }
    }
  }
  return null;
}

/** Applies a drop. Target: {kind:'merge'|'insert', id, after} or {kind:'end', page}. */
export function move(s, id, target) {
  const from = locate(s, id);
  if (!from || !target || target.id === id) return false;
  const { item } = from;
  if (target.kind !== 'end') {
    const t = locate(s, target.id);
    if (!t || (item.type === 'folder' && (target.kind === 'merge' || t.folder)) || (target.kind === 'merge' && t.folder)) return false;
  }
  from.list.splice(from.index, 1);
  if (target.kind === 'end') {
    while (s.pages.length <= target.page) s.pages.push([]);
    const list = s.pages[target.page];
    // On a full page it takes the last place, so it is the other icon that moves on, not this one.
    list.splice(Math.min(list.length, s.settings.cols * s.settings.rows - 1), 0, item);
  }
  else {
    const t = locate(s, target.id);
    if (target.kind === 'insert') t.list.splice(t.index + (target.after ? 1 : 0), 0, item);
    else if (t.item.type === 'folder') t.item.items.push(item);
    else t.list[t.index] = { id: uid(), type: 'folder', name: 'Folder', items: [t.item, item] };
  }
  tidy(s);
  return true;
}

/* ---------- tasks ---------- */
/** Keeps each subtask right after its parent. Google Tasks has one level of subtasks, and so does this. */
export function orderTasks(list) {
  const tops = new Set(list.filter((t) => !t.parent || !list.some((p) => p.id === t.parent && !p.parent)).map((t) => t.id));
  for (const t of list) if (tops.has(t.id)) t.parent = null;
  return list.filter((t) => !t.parent).flatMap((p) => [p, ...list.filter((c) => c.parent === p.id)]);
}
export function cleanTasks(list) {
  const seen = new Set();
  const out = orderTasks(list.slice(0, 1000).filter((t) => t && typeof t.text === 'string').map((t) => {
    let id = str(t.id, 64);
    if (!id || seen.has(id)) id = uid();
    seen.add(id);
    return { id, text: str(t.text, 1024), done: !!t.done, notes: str(t.notes, 8192), due: DAY.test(t.due) ? t.due : null,
      remind: t.remind === 'none' || MOMENT.test(t.remind) ? t.remind : null, parent: str(t.parent, 64) || null, ...(t.local && { local: true }) };
  }));
  // A subtask goes wherever its task goes: it can't be in Google Tasks without it, or the other way round.
  for (const t of out) if (t.parent) { if (out.find((p) => p.id === t.parent).local) t.local = true; else delete t.local; }
  return out;
}
/** When to notify about a task, as a time in milliseconds, or null. Local time throughout. */
export function reminderAt(task, settings) {
  if (task.done || task.remind === 'none') return null;
  const when = task.remind ?? (task.due && settings.notifyDue ? `${task.due}T${settings.remindTime}` : null);
  const at = when ? new Date(when).getTime() : NaN;
  return Number.isFinite(at) ? at : null;
}
