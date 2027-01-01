import { ICONS, HOSTS } from './icons.js';
import { canDetect, allowDetect, stopDetect, detect, pictureFrom } from './detect.js';
import { colorWheel } from './wheel.js';
import * as drive from './drive.js';
import * as google from './gdrive.js';
import { SUGGESTIONS } from './suggestions.js';
import { celebrate } from './confetti.js';
import { restartIfNewer, justUpdated, newer } from './update.js';
import { NEWS } from './news.js';
import { playIntro } from './intro.js';
import { startTour } from './tour.js';
import { readInfinity, countLinks, onlyNew } from './infinity.js';
import { playSound } from './sound.js';
import * as tasks from './tasksync.js';
import { chime, isOwn, REMINDER_SOUNDS } from './chime.js';
import { allEngines, allCategories, searchUrl, templateFrom, CATEGORIES, TEST_WORD, ENGINES, WALLS, FONTS, DATES, ANIMATIONS, OPENINGS, SIDES, RANGES, DEFAULT_SETTINGS, COLORS, uid, orderTasks, reminderAt, SNOOZES, defaults, sanitize, tidy, locate, move, cleanUrl, hostOf } from './model.js';
import { findCity, current, failed, describe, weatherIcon } from './weather.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const TAB = uid();
let tasksLink = null; // set while the to-do list is connected to Google Tasks
let state, wallpaper = null, page = 0, drag = null, suppressClick = false;

/* ---------- small helpers ---------- */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value' || k === 'checked') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}
function svg(d, evenodd) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path');
  p.setAttribute('d', d); if (evenodd) p.setAttribute('fill-rule', 'evenodd');
  s.append(p); return s;
}
const UI = {
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
  close: 'M5.6 4.2 12 10.6l6.4-6.4 1.4 1.4-6.4 6.4 6.4 6.4-1.4 1.4-6.4-6.4-6.4 6.4-1.4-1.4 6.4-6.4-6.4-6.4z',
  search: 'M10 3a7 7 0 1 0 4.2 12.6l5.1 5.1 1.4-1.4-5.1-5.1A7 7 0 0 0 10 3Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z',
  sliders: 'M3 6h9.2a3 3 0 0 1 5.6 0H21v2h-3.2a3 3 0 0 1-5.6 0H3Zm12 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2ZM3 16h3.2a3 3 0 0 1 5.6 0H21v2h-9.200a3 3 0 0 1-5.6 0H3Zm6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  todo: 'M9.500 16.200 5.300 12l-1.800 1.800 6 6 11-11L18.700 7z',
  panel: 'M3 4h18v16H3Zm2 2v12h8V6Zm10 0v12h4V6Z',
  check: 'M9.5 16.2 5.3 12l-1.800 1.800 6 6 11-11L18.700 7z',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 2.100V8H7.200A12 12 0 0 1 11 4.100ZM13 4.100A12 12 0 0 1 16.800 8H13ZM5 10h6v4H4.300a8 8 0 0 1 0-4Zm8 0h6.700a8 8 0 0 1 0 4H13Zm-5.800 6H11v3.900A12 12 0 0 1 7.200 16ZM13 16h3.800a12 12 0 0 1-3.800 3.900Z',
  grip: 'M8 5h3v3H8Zm5 0h3v3h-3ZM8 10.500h3v3H8Zm5 0h3v3h-3ZM8 16h3v3H8Zm5 0h3v3h-3Z',
  chevron: 'M7.400 8.600 12 13.200l4.600-4.600L18 10l-6 6-6-6Z',
  bell: 'M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2Zm7-6V11a7 7 0 0 0-5.500-6.800V3a1.500 1.500 0 0 0-3 0v1.200A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z',
  sync: 'M12 4a8 8 0 0 1 7.400 5h-2.300A6 6 0 0 0 7.800 7.700L10 10H4V4l2.300 2.300A8 8 0 0 1 12 4Zm0 16a8 8 0 0 1-7.400-5h2.300a6 6 0 0 0 9.300 1.300L14 14h6v6l-2.300-2.300A8 8 0 0 1 12 20Z',
  tick: 'm9.500 17.300-5-5 1.600-1.600 3.400 3.400 8.400-8.400 1.600 1.600Z',
  pen: 'M4 16.500V20h3.500L18.100 9.400l-3.500-3.500ZM20.700 6.800a1 1 0 0 0 0-1.400l-2.100-2.100a1 1 0 0 0-1.400 0l-1.500 1.500 3.500 3.500Z',
  notes: 'M5 3h14v12l-6 6H5Zm3 5v2h8V8Zm0 4v2h6v-2Z',
};

function save() {
  state._w = TAB;
  queueBackup();
  return chrome.storage.local.set({ state, changedAt: Date.now() }).catch(() => toast('Could not save. The browser storage is full.'));
}
function commit() { tidy(state); save(); render(); }

let toastTimer;
/** A short message at the bottom. It leaves by itself, but waits while the pointer or keyboard is on it. */
function toast(text, action, fn) {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const move = (frames, options) => !lessMotion() && el.animate(frames, options);
  const leave = () => {
    clearTimeout(toastTimer);
    const out = move([{ transform: 'translate(-50%, 0)', opacity: 1 }, { transform: 'translate(-50%, 90px)', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.5, 0, .8, .4)', fill: 'forwards' });
    if (out) out.finished.then(() => el.remove(), () => {}); else el.remove();
  };
  const wait = (ms) => { clearTimeout(toastTimer); toastTimer = setTimeout(leave, ms); };
  const el = h('div', { class: 'toast', role: 'status', onpointerenter: () => clearTimeout(toastTimer), onpointerleave: () => wait(1200), onfocusin: () => clearTimeout(toastTimer), onfocusout: () => wait(1200) },
    h('span', {}, text), action && h('button', { onclick: () => { el.remove(); clearTimeout(toastTimer); fn(); } }, action));
  topLayer().append(el);
  move([{ transform: 'translate(-50%, 40px)', opacity: 0 }, { transform: 'translate(-50%, 0)', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2, .8, .25, 1)' });
  wait(action ? 3000 : 1800); // long enough to reach the button when there is one
}
const topLayer = () => [...document.querySelectorAll('dialog[open]')].pop() ?? document.body;

/* ---------- icons ---------- */
const brands = Object.entries(HOSTS).sort((a, b) => b[0].length - a[0].length);
function brandOf(url) {
  const host = hostOf(url);
  if (!isWeb(url)) return null;
  const full = host + new URL(url).pathname;
  const byPath = brands.find(([k]) => k.includes('/') && (full === k || full.startsWith(k + '/')));
  if (byPath) return byPath[1];
  const parts = host.split('.');
  while (parts.length > 1) { const s = HOSTS[parts.join('.')]; if (s) return s; parts.shift(); }
  return null;
}
function inkFor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b > .55 ? '#1b1b1b' : '#fff';
}
const glyphs = (t) => [...new Intl.Segmenter().segment(t)].map((x) => x.segment);
// Extra choices for folders, after the ones icons use.
const MORE_COLORS = ['#e5484d', '#f76b15', '#f5b700', '#99c11c', '#30a46c', '#12a594', '#05a2c2', '#3e8ef7', '#3e4cc4', '#8e4ec6', '#d6409f', '#f2789f', '#7c5a43', '#1f2937', '#9aa4b2'];
const colorFor = (text) => COLORS[[...text].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7) % COLORS.length];

function face(item, cls = 'face') {
  if (item.type === 'folder') {
    const box = h('span', { class: 'face folder' }, item.items.slice(0, 4).map((i) => face(i, 'mini')));
    if (item.color) box.style.background = item.color;
    return box;
  }
  const el = h('span', { class: cls });
  const paint = (bg) => { el.style.background = bg; el.style.color = inkFor(bg); };
  if (item.type === 'app') { paint(item.app === 'todo' ? '#2f6db3' : '#f3c64e'); el.append(svg(UI[item.app], true)); return el; }
  if (item.icon?.startsWith('data:')) { el.append(h('img', { src: item.icon, alt: '', draggable: 'false' })); return el; }
  const brand = item.icon === 'letter' ? null : brandOf(item.url);
  if (brand) { paint(ICONS[brand][1]); el.append(svg(ICONS[brand][2])); return el; }
  paint(item.color ?? colorFor(hostOf(item.url) || item.name));
  const text = item.text || glyphs(item.name.trim() || hostOf(item.url) || '?')[0].toLocaleUpperCase(), n = glyphs(text).length;
  el.append(h('span', { class: `letter${n > 4 ? ' l5' : n > 2 ? ' l3' : n > 1 ? ' l2' : ''}`, dir: 'auto' }, text));
  return el;
}

/* ---------- opening things ---------- */
const isWeb = (url) => /^https?:/.test(url);
const IN_EDGE = / Edg\//.test(navigator.userAgent);
function openUrl(url, newTab, background) {
  // Browser pages have different names in Edge and Chrome.
  if (!isWeb(url)) url = IN_EDGE ? url.replace(/^chrome:/, 'edge:') : url.replace(/^edge:\/\/favorites/, 'chrome://bookmarks').replace(/^edge:/, 'chrome:');
  if (newTab) chrome.tabs.create({ url, active: !background });
  else if (isWeb(url)) location.href = url;
  else chrome.tabs.update({ url });
}
function activate(item, e) {
  if (item.type === 'folder') openFolder(item.id);
  else if (item.type === 'app') (item.app === 'todo' ? openTodo : openNotes)();
  else openUrl(item.url, state.settings.newTab || e.ctrlKey || e.metaKey, e.ctrlKey || e.metaKey);
}

/* ---------- grid ---------- */
function tile(item) {
  const isLink = item.type === 'link';
  // Buttons, not <a href>: browsers quietly pre-connect to a link's site when it is hovered or pressed.
  const el = h('button', {
    class: 'tile' + (drag?.live && drag.id === item.id ? ' dragging' : ''), 'data-id': item.id, title: isLink ? `${item.name}\n${item.url}` : item.name,
    type: 'button', role: isLink ? 'link' : null,
    onclick: (e) => { if (!suppressClick) activate(item, e); },
    onauxclick: (e) => { if (e.button === 1 && isLink) openUrl(item.url, true, true); },
    onmousedown: (e) => { if (e.button === 1) e.preventDefault(); },
    oncontextmenu: (e) => { e.preventDefault(); if (!drag?.live) itemMenu(item, e, el); },
    onpointerdown: (e) => startDrag(e, item, el),
  }, face(item), h('span', { class: 'label', dir: 'auto' }, item.name));
  return el;
}

function render() {
  const s = state.settings;
  root.style.setProperty('--icon', s.icon + 'px');
  root.style.setProperty('--radius', s.round + '%');
  root.style.setProperty('--label', s.labelSize + 'px');
  root.style.setProperty('--label-color', s.labelColor);
  root.style.setProperty('--speed', (s.pageAnim === 'none' ? 0 : s.animSpeed) + 'ms');
  const room = drawSidebar(), pad = innerWidth <= 640 ? 24 : 120;
  root.style.setProperty('--cols', Math.max(2, Math.min(s.cols, Math.floor((room - pad) / (s.icon + 36)))));
  root.style.setProperty('--rows', s.rows);
  $('track').dataset.anim = s.pageAnim;
  Object.assign($('clock').style, { color: s.clockColor, fontSize: `min(${s.clockSize}px, 26vh, ${Math.round(room * (s.seconds ? 0.15 : 0.22) * (s.showWeather ? 0.75 : 1))}px)`, fontFamily: FONTS[s.clockFont][1], fontWeight: s.clockWeight });
  Object.assign($('date').style, { color: s.dateColor, fontSize: s.dateSize + 'px', fontFamily: FONTS[s.dateFont][1] });
  document.body.classList.toggle('no-labels', !s.showLabels);
  drawWeather();
  $('clock').hidden = !s.showClock; $('date').hidden = !s.showDate; $('search').hidden = !s.showSearch;
  const all = allEngines(state.search), picked = s.engines.map((k) => all[k][0]), more = picked.length - 1, lead = s.engine === 'default' ? 'the web' : picked[0];
  $('engine').replaceChildren(engineIcon(s.engine), ...(more ? [h('span', { class: 'badge' }, '+' + more)] : []));
  $('engine').title = `Searching with ${picked.join(', ')}. Click to change.`; $('engine').setAttribute('aria-label', `Search engine: ${picked.join(', ')}`);
  $('q').placeholder = more > 1 ? `Search ${lead} and ${more} more` : more ? `Search ${lead} and ${picked[1]}` : s.engine === 'default' ? 'Search the web or type an address' : `Search ${picked[0]} or type an address`;
  $('q').setAttribute('aria-label', $('q').placeholder);
  $('dim').style.opacity = s.dim / 100;
  $('wall').style.filter = s.blur ? `blur(${s.blur}px)` : '';
  $('wall').style.inset = `${-2 * s.blur}px`; // hides the soft edge that blurring leaves
  const custom = s.wall === 'custom' && wallpaper;
  const image = `url("${custom ? wallpaper : `wallpapers/${s.wall === 'custom' ? 'dusk' : s.wall}.svg`}")`;
  if ($('wall').dataset.src !== image.slice(0, 200) + image.length) { $('wall').style.backgroundImage = image; $('wall').dataset.src = image.slice(0, 200) + image.length; }

  const scrolls = [...document.querySelectorAll('.page')].map((p) => p.scrollTop);
  $('track').replaceChildren(...state.pages.map((items) => h('section', { class: 'page' },
    items.length ? h('div', { class: 'grid' }, items.map(tile))
      : drag ? h('div', { class: 'grid' })
      : h('div', { class: 'empty' }, h('p', {}, 'No shortcuts here yet.'), h('button', { class: 'btn main', onclick: () => editLink() }, 'Add a shortcut')))));
  document.querySelectorAll('.page').forEach((p, i) => { p.scrollTop = scrolls[i] ?? 0; });
  $('dots').replaceChildren(...(state.pages.length > 1 ? state.pages.map((_, i) => h('button', { class: 'dot', 'aria-label': `Page ${i + 1}`, onclick: () => goTo(i) })) : []));
  goTo(page);
  tick();
}
let moveTimer;
function goTo(n) {
  const from = page;
  page = Math.max(0, Math.min(n, state.pages.length - 1));
  const all = [...$('track').children];
  const place = () => all.forEach((p, i) => { p.inert = i !== page; p.classList.toggle('current', i === page); p.classList.toggle('prev', i < page); p.classList.toggle('next', i > page); });
  if (from !== page && all[from] && state.settings.pageAnim !== 'none') {
    clearTimeout(moveTimer);
    all.forEach((p, i) => p.classList.toggle('moving', i === from || i === page));
    void $('track').offsetWidth; // start the animation from where the pages are now
    moveTimer = setTimeout(() => all.forEach((p) => p.classList.remove('moving')), state.settings.animSpeed + 40);
  }
  place();
  [...$('dots').children].forEach((d, i) => { i === page ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'); });
}

/* ---------- drag and drop ---------- */
function startDrag(e, item, el) {
  suppressClick = false;
  if (e.button !== 0 || e.pointerType === 'touch' || e.ctrlKey) return;
  drag = { id: item.id, item, x: e.clientX, y: e.clientY, live: false, source: el, before: structuredClone(state.pages) };
}
function tilesIn(dlg) { return [...(dlg ?? $('track').children[page]).querySelectorAll('.tile:not(.ghost)')]; }
function findTarget(x, y) {
  const dlg = document.querySelector('dialog.folderbox[open]');
  let best = null, dist = Infinity;
  for (const t of tilesIn(dlg)) {
    const r = t.querySelector('.face').getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), d = Math.hypot(dx, dy * 1.6);
    if (d < dist) { dist = d; best = { t, dx, dy, r }; }
  }
  if (!best) return dlg ? null : { kind: 'end', page };
  const id = best.t.dataset.id;
  if (id === drag.id) return null;
  const mergeable = !dlg && drag.item.type !== 'folder' && Math.abs(best.dx) < best.r.width * .3 && Math.abs(best.dy) < best.r.height * .5;
  return mergeable ? { kind: 'merge', id, el: best.t } : { kind: 'insert', id, after: best.dx > 0, el: best.t };
}
function clearMarks() { document.querySelectorAll('.merge,.before,.after').forEach((e) => e.classList.remove('merge', 'before', 'after')); }
function flip(dir) {
  if (dir > 0 && page === state.pages.length - 1) { if (!state.pages[page].length) return; state.pages.push([]); render(); }
  goTo(page + dir);
}
addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.live) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    drag.live = true;
    drag.source.classList.add('dragging');
    drag.ghost = h('div', { class: 'tile ghost' }, face(drag.item));
    topLayer().append(drag.ghost);
  }
  const { clientX: x, clientY: y } = e;
  drag.ghost.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - var(--icon) / 2))`;
  const dlg = document.querySelector('dialog.folderbox[open]');
  if (dlg) {
    const r = dlg.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) { dlg.close(); document.body.append(drag.ghost); }
  }
  clearMarks();
  drag.target = findTarget(x, y);
  const t = drag.target;
  if (t?.el) t.el.classList.add(t.kind === 'merge' ? 'merge' : t.after ? 'after' : 'before');
  const area = $('viewport').getBoundingClientRect();
  const dir = document.querySelector('dialog[open]') ? 0 : x < area.left + 44 ? -1 : x > area.right - 44 ? 1 : 0;
  if (dir !== drag.dir) { clearInterval(drag.timer); drag.dir = dir; if (dir) drag.timer = setInterval(() => { flip(dir); drag.target = findTarget(x, y); }, 650); }
});
function endDrag(apply) {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.live) return;
  clearInterval(d.timer); d.ghost.remove(); clearMarks();
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 50);
  // A cancelled drag only puts the screen back. Saving here would overwrite a change that has just arrived.
  if (!apply) { state.pages = d.before; render(); refreshFolder(); return; }
  if (d.target) move(state, d.id, d.target);
  commit();
  refreshFolder();
}
addEventListener('pointerup', () => endDrag(true));
addEventListener('pointercancel', () => endDrag(false));
addEventListener('blur', () => endDrag(false));

/* ---------- menus ---------- */
function menu(x, y, entries) {
  document.querySelector('.menu')?.remove();
  const el = h('div', { class: 'menu', role: 'menu', popover: 'auto' }, entries.filter(Boolean).map(([label, fn, cls, icon]) =>
    h('button', { role: 'menuitem', class: cls, onclick: () => { el.remove(); fn(); } }, icon, label)));
  el.addEventListener('toggle', (e) => { if (e.newState === 'closed') el.remove(); });
  el.addEventListener('keydown', (e) => {
    const b = [...el.children], i = b.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus(); }
  });
  topLayer().append(el);
  el.showPopover();
  const r = el.getBoundingClientRect();
  el.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
  el.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  el.firstChild.focus();
}
function itemMenu(item, e, el) {
  const at = locate(state, item.id);
  if (!at) return;
  const r = el.getBoundingClientRect();
  const [x, y] = e.clientX || e.clientY ? [e.clientX, e.clientY] : [r.left + 30, r.top + 30];
  const isLink = item.type === 'link';
  // Its old page disappears if this was the only icon on it, so the page to show is looked up afterwards.
  const toPage = (n) => { move(state, item.id, { kind: 'end', page: n }); page = locate(state, item.id).page; commit(); };
  menu(x, y, [
    isLink && ['Open in new tab', () => openUrl(item.url, true)],
    item.type === 'folder' && ['Open all in new tabs', () => item.items.filter((i) => i.type === 'link').forEach((i) => openUrl(i.url, true, true))],
    isLink && ['Edit', () => editLink(item.id)],
    item.type === 'folder' && ['Rename', () => openFolder(item.id, true)],
    item.type === 'folder' && ['Color', () => folderColor(item.id)],
    at.folder && ['Take out of folder', () => { move(state, item.id, { kind: 'insert', id: at.folder.id, after: true }); commit(); refreshFolder(); }],
    !at.folder && at.page > 0 && ['Move to previous page', () => toPage(at.page - 1)],
    !at.folder && (at.page < state.pages.length - 1 || at.list.length > 1) && ['Move to next page', () => toPage(at.page + 1)],
    ['Remove', () => remove(item.id), 'bad'],
  ]);
}
function remove(id) {
  const at = locate(state, id);
  if (!at) return;
  const before = structuredClone(state.pages);
  at.list.splice(at.index, 1);
  commit(); refreshFolder();
  toast(`Removed ${at.item.name}.`, 'Undo', () => { state.pages = before; commit(); refreshFolder(); });
}

/* ---------- dialogs ---------- */
let pressed = null; // where the last press began
addEventListener('pointerdown', (e) => { pressed = e; }, true);
/** A click beside a dialog, and not a press that began inside it, such as selecting text past its edge. */
function besideDialog(d, e) {
  const r = d.getBoundingClientRect(), out = (p) => p?.target === d && (p.clientX < r.left || p.clientX > r.right || p.clientY < r.top || p.clientY > r.bottom);
  return out(e) && out(pressed);
}
function dialog(cls, title, ...body) {
  const d = h('dialog', { class: cls, onclick: (e) => { if (besideDialog(d, e)) d.close(); }, onclose: () => d.remove() });
  const head = h('div', { class: 'head' }, typeof title === 'string' ? h('h2', {}, title) : title,
    h('button', { class: 'x', type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, svg(UI.close)));
  if (typeof title === 'string') d.setAttribute('aria-label', title);
  d.append(h('div', { class: cls.includes('folderbox') ? 'folderdlg' : 'dlg' }, head, ...body));
  document.body.append(d);
  d.showModal();
  return d;
}

let openFolderId = null;
const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The transform that puts an open folder exactly over its icon on the page. */
function overIcon(d, id) {
  const el = [...document.querySelectorAll('.page.current .tile')].find((t) => t.dataset.id === id)?.querySelector('.face');
  const to = d.getBoundingClientRect(), from = el?.getBoundingClientRect();
  if (!from?.width) return 'scale(.9)';
  const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2;
  return `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`;
}
function growFolder(d, id) {
  if (lessMotion()) return;
  const at = overIcon(d, id);
  d.animate([{ transform: at, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2, .9, .3, 1)' });
  d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, pseudoElement: '::backdrop' });
}
function shrinkFolder(d, id) {
  if (lessMotion()) { d.close(); return; }
  d.dataset.closing = '';
  d.getAnimations().forEach((a) => a.finish());
  const timing = { duration: 170, easing: 'ease-in', fill: 'forwards' };
  d.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, pseudoElement: '::backdrop' });
  d.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .6 }, { transform: overIcon(d, id), opacity: 0 }], timing).finished.then(() => d.close(), () => {});
}
/** The opened folder takes its color, mixed with the panel so the names stay readable. */
function tintFolder(d, color) { d.style.background = color ? `color-mix(in srgb, ${color} ${inkFor(color) === '#fff' ? 55 : 35}%, var(--panel))` : ''; }
/** Picking only previews the color, behind this window; Done saves it, and closing any other way puts it back. */
function folderColor(id) {
  const at = locate(state, id);
  if (!at) return;
  const before = at.item.color ?? null;
  let picked = before;
  // The opened folder is the preview, so open it if it was chosen from the menu.
  const opened = !document.querySelector('dialog.folderbox[open]');
  if (opened) openFolder(id);
  const preview = (color) => {
    const box = document.querySelector('dialog.folderbox[open]'); if (box) tintFolder(box, color);
    const face = $('track').querySelector(`.tile[data-id="${CSS.escape(id)}"] .face`); if (face) face.style.background = color ?? '';
  };
  const choose = (color) => {
    picked = color; preview(color);
    for (const b of swatches.children) b.setAttribute('aria-pressed', String((b.dataset.color || null) === color));
  };
  const swatch = (c, i) => {
    const b = h('button', { type: 'button', class: 'sw', 'data-color': c, 'aria-label': `Color ${i + 1}`, 'aria-pressed': String(before === c), onclick: () => { choose(c); redrawWheel(); } });
    b.style.background = c; return b;
  };
  const none = h('button', { type: 'button', class: 'sw none', 'aria-label': 'No color', title: 'No color', 'aria-pressed': String(!before), onclick: () => { choose(null); redrawWheel(); } });
  const swatches = h('div', { class: 'swatches big' }, none, [...COLORS, ...MORE_COLORS].map(swatch));
  const wheel = () => colorWheel(h, picked ?? COLORS[5], (c) => { picked = c; preview(c); }, choose);
  const redrawWheel = () => d.querySelector('.wheel')?.replaceWith(wheel());
  const more = h('button', { type: 'button', class: 'btn', 'aria-expanded': 'false', onclick: () => {
    const open = d.querySelector('.wheel');
    if (open) open.remove(); else more.parentElement.after(wheel());
    more.setAttribute('aria-expanded', String(!open));
  } }, h('span', { class: 'rainbow' }), 'Color wheel');
  const done = () => { const f = locate(state, id); if (f && (f.item.color ?? null) !== picked) { f.item.color = picked; commit(); } d.close(); };
  const d = dialog('colorbox', 'Folder color', swatches, h('div', { class: 'row' }, more),
    h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'), h('button', { type: 'button', class: 'btn main', onclick: done }, 'Done')));
  d.addEventListener('close', () => {
    preview(locate(state, id)?.item.color ?? null); // what was saved, which is the old color unless Done was pressed
    refreshFolder();
    const box = document.querySelector('dialog.folderbox[open]');
    if (opened && box) shrinkFolder(box, id);
  });
}
function openFolder(id, rename) {
  const at = locate(state, id);
  if (!at) return;
  openFolderId = id;
  const title = h('input', { type: 'text', class: 'title', dir: 'auto', maxlength: 80, value: at.item.name, 'aria-label': 'Folder name',
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
    onchange: (e) => { const f = locate(state, id); if (f) { f.item.name = e.target.value.trim() || 'Folder'; e.target.value = f.item.name; commit(); } } });
  const d = dialog('folderbox', title, h('div', { class: 'grid' }));
  d.setAttribute('aria-label', 'Folder');
  d.addEventListener('close', () => { openFolderId = null; });
  // The first Close, Esc or click outside plays the shrink; another one closes at once.
  d.addEventListener('cancel', (e) => { if (e.target === d && !d.dataset.closing) { e.preventDefault(); shrinkFolder(d, id); } });
  d.addEventListener('click', (e) => {
    if (d.dataset.closing || !(besideDialog(d, e) || e.target.closest('.x'))) return;
    e.stopPropagation(); shrinkFolder(d, id);
  }, true);
  d.querySelector('.head .x').before(h('button', { type: 'button', class: 'colorbtn', 'aria-label': 'Folder color', title: 'Folder color', onclick: (e) => { e.stopPropagation(); folderColor(id); } }, h('span', {})));
  refreshFolder();
  growFolder(d, id);
  if (rename) title.select(); else d.querySelector('.tile')?.focus({ focusVisible: false });
}
function refreshFolder() {
  const d = document.querySelector('dialog.folderbox[open]');
  if (!d) return;
  const at = openFolderId && locate(state, openFolderId);
  if (!at) { d.close(); return; }
  tintFolder(d, at.item.color);
  d.querySelector('.grid').replaceChildren(...at.item.items.map(tile));
}

function pickFile(accept, fn) {
  const i = h('input', { type: 'file', accept, onchange: () => i.files[0] && fn(i.files[0]) });
  i.click();
}
/** Shrinks a picture locally and returns it as a data address. */
async function readPicture(file, max, type, square) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const w = img.naturalWidth || max, ht = img.naturalHeight || max, k = Math.min(1, max / Math.max(w, ht));
    const c = document.createElement('canvas'), W = Math.round(w * k), H = Math.round(ht * k);
    c.width = square ? Math.max(W, H) : W; c.height = square ? c.width : H;
    c.getContext('2d').drawImage(img, (c.width - W) / 2, (c.height - H) / 2, W, H);
    return c.toDataURL(type, .86);
  } finally { URL.revokeObjectURL(url); }
}

/** Puts an item on the current page, or the first page with room. Returns its id. */
function addItem(data) {
  const item = { id: uid(), ...data }, cap = state.settings.cols * state.settings.rows;
  if (state.pages[page].length < cap) state.pages[page].push(item);
  else { const free = state.pages.findIndex((p) => p.length < cap); page = free < 0 ? state.pages.push([]) - 1 : free; state.pages[page].push(item); }
  return item.id;
}
/** Fills in name or icon from the site after a shortcut was already added. */
async function fillLater(id, url, job, setName) {
  const res = await job, it = locate(state, id)?.item;
  if (!it || it.url !== url) return;
  let changed = false;
  if (res.icon && !it.icon && !it.text) { it.icon = res.icon; changed = true; }
  if (res.name && setName) { it.name = res.name; changed = true; }
  if (changed) { commit(); refreshFolder(); }
}
const sameSite = (url) => { const u = new URL(url); return hostOf(url) + u.pathname.replace(/\/$/, ''); };
/** The list of well-known sites. One click adds a site, a second click takes it off again. */
function suggestionBox() {
  let group = 'Popular', filter = '';
  const chips = h('div', { class: 'chips', role: 'tablist', 'aria-label': 'Categories' }), grid = h('div', { class: 'sgrid' });
  const everything = [...new Map(Object.values(SUGGESTIONS).flat().map((x) => [x[1], x])).values()];
  const el = h('section', { class: 'suggest', 'aria-label': 'Suggested sites' }, chips, grid);
  const draw = () => {
    const have = new Map(state.pages.flat().flatMap((i) => i.items ?? [i]).filter((i) => i.type === 'link' && isWeb(i.url)).map((i) => [sameSite(i.url), i.id]));
    const list = filter ? everything.filter(([n, u]) => `${n} ${u}`.toLowerCase().includes(filter)) : SUGGESTIONS[group];
    chips.hidden = !!filter;
    chips.replaceChildren(...Object.keys(SUGGESTIONS).map((g) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(g === group), onclick: () => { group = g; draw(); chips.querySelector('[aria-selected=true]').focus(); } }, g)));
    grid.replaceChildren(...(list.length ? list.map(([name, address]) => {
      const url = cleanUrl(address), id = have.get(sameSite(url));
      return h('button', { type: 'button', class: 'site', 'data-site': address, 'aria-pressed': String(!!id), title: id ? `${name} is on your page. Click to remove it.` : `Add ${name}`, onclick: async () => {
        if (id) { remove(id); draw(); return; }
        const added = addItem({ type: 'link', name, url, icon: null, color: null, text: null });
        commit(); draw(); grid.querySelector(`[data-site="${address}"]`)?.focus();
        if (!brandOf(url) && await canDetect()) fillLater(added, url, detect(url), false);
      } }, face({ type: 'link', name, url, icon: null }, 'mini'), h('span', {}, name), h('span', { class: 'tick' }, svg(UI.check)));
    }) : [h('p', { class: 'note' }, 'No suggestion matches. You can still add this address.')]));
  };
  el.filter = (t) => { filter = cleanUrl(t) && !everything.some(([n, u]) => u.startsWith(t.toLowerCase())) ? '' : t.trim().toLowerCase(); draw(); };
  draw();
  return el;
}

function editLink(id) {
  const old = id && locate(state, id)?.item;
  const draft = { type: 'link', name: old?.name ?? '', url: old?.url ?? '', icon: old?.icon ?? null, color: old?.color ?? null, text: old?.text ?? null };
  const preview = h('div'), sw = h('div', { class: 'swatches' }), err = h('p', { class: 'err', role: 'alert' });
  const found = { url: old?.url ?? null, name: null, icon: null }; // what the site itself reported, and for which address
  let nameTyped = !!old, job = null, timer;
  const autoName = () => { const u = cleanUrl(url.value); return u ? (found.url === u && found.name) || (ICONS[brandOf(u)]?.[0] ?? hostOf(u)) : ''; };
  const status = h('div', { class: 'detect', role: 'status' });
  const look = async () => {
    const u = cleanUrl(url.value);
    if (!u || !isWeb(u) || found.url === u) return;
    if (!await canDetect()) {
      status.replaceChildren(h('button', { type: 'button', class: 'btn', onclick: async () => { if (await allowDetect().catch(() => false)) look(); } }, 'Detect name and icon'),
        h('span', {}, 'Your browser will ask you to allow this once.'));
      return;
    }
    if (found.icon && draft.icon === found.icon) draft.icon = null;
    Object.assign(found, { url: u, name: null, icon: null });
    status.replaceChildren('Looking up the name and icon…'); show();
    const mine = job = detect(u, !brandOf(u));
    const res = await mine;
    if (job !== mine) return;
    job = null; found.name = res.name; found.icon = res.icon;
    if (res.icon && !draft.icon && !draft.text) draft.icon = res.icon;
    if (!nameTyped && res.name) name.value = res.name;
    status.replaceChildren(...(res.name || res.icon ? [] : ['This site did not give a name or icon. You can set them yourself.']));
    show();
  };
  const show = () => {
    const u = cleanUrl(url.value) ?? '';
    preview.replaceChildren(face({ ...draft, url: u, name: name.value.trim() || autoName() || '?' }));
    name.placeholder = autoName();
    const lettered = !draft.icon?.startsWith('data:') && (draft.icon === 'letter' || !brandOf(u));
    sw.hidden = words.hidden = !lettered;
    sw.replaceChildren(...(draft.color && !COLORS.includes(draft.color) ? [draft.color, ...COLORS] : COLORS).map((c, i) => { const b = h('button', { type: 'button', class: 'sw', 'aria-label': `Color ${i + 1}`, 'aria-pressed': String(draft.color === c), onclick: () => { draft.color = c; show(); } }); b.style.background = c; return b; }));
    letter.hidden = lettered; auto.hidden = !(draft.icon || (old && !brandOf(u)));
  };
  const url = h('input', { type: 'text', value: draft.url, placeholder: 'example.com', spellcheck: 'false', autocomplete: 'off', oninput: () => { suggest?.filter(url.value); err.textContent = ''; status.replaceChildren(); if (!nameTyped) name.value = ''; if (found.icon && draft.icon === found.icon) draft.icon = null; job = null; if (found.url !== cleanUrl(url.value)) found.url = null; show(); clearTimeout(timer); timer = setTimeout(look, 500); } });
  const name = h('input', { type: 'text', dir: 'auto', value: draft.name, maxlength: 80, autocomplete: 'off', oninput: () => { nameTyped = !!name.value.trim(); show(); } });
  const words = h('input', { type: 'text', class: 'words', dir: 'auto', maxlength: 12, value: draft.text ?? '', placeholder: 'Icon text or emoji', 'aria-label': 'Icon text or emoji', autocomplete: 'off', oninput: () => { draft.text = words.value.trim() || null; show(); } });
  const letter = h('button', { type: 'button', class: 'btn', onclick: () => { draft.icon = 'letter'; show(); } }, 'Use text');
  const auto = h('button', { type: 'button', class: 'btn', onclick: () => { draft.icon = null; draft.text = null; draft.color = null; words.value = ''; found.url = null; show(); look(); } }, 'Detect again');
  const upload = h('button', { type: 'button', class: 'btn', onclick: () => pickFile('image/*', async (f) => {
    try { draft.icon = await readPicture(f, 192, 'image/png', true); show(); } catch { err.textContent = 'That file could not be read as a picture.'; }
  }) }, 'Choose picture');
  const linkBox = h('div', { class: 'fromlink', hidden: true });
  const linkInput = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'https://example.com/picture.png', 'aria-label': 'Picture link',
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); useLink(); } } });
  const useLink = async () => {
    const u = cleanUrl(linkInput.value);
    if (!u || !isWeb(u)) { err.textContent = 'Enter the link of a picture, starting with https.'; linkInput.focus(); return; }
    if (!await allowDetect().catch(() => false)) { err.textContent = 'The browser needs your OK before it can fetch a picture.'; return; }
    err.textContent = ''; status.replaceChildren('Getting the picture…');
    try { draft.icon = await pictureFrom(u); linkBox.hidden = true; linkInput.value = ''; show(); } catch { err.textContent = 'No picture was found at that link. Right-click the picture and choose “Copy image link”.'; }
    status.replaceChildren();
  };
  linkBox.append(linkInput, h('button', { type: 'button', class: 'btn', onclick: useLink }, 'Use'));
  const fromLink = h('button', { type: 'button', class: 'btn', onclick: () => { linkBox.hidden = !linkBox.hidden; if (!linkBox.hidden) linkInput.focus(); } }, 'Picture link');
  const form = h('form', { onsubmit: (e) => {
    e.preventDefault();
    const u = cleanUrl(url.value);
    if (!u) { err.textContent = 'Enter a web address, such as example.com.'; url.focus(); return; }
    const data = { ...draft, url: u, name: name.value.trim() || autoName() };
    const at = id && locate(state, id);
    if (at) Object.assign(at.item, data);
    const target = at ? id : addItem(data), late = found.url === u && job;
    d.close(); commit(); refreshFolder();
    if (late) fillLater(target, u, late, !nameTyped); // the site answered after the dialog was closed
  } },
  h('label', { class: 'field' }, h('span', {}, 'Address'), url), err, status,
  h('label', { class: 'field' }, h('span', {}, 'Name'), name),
  h('div', { class: 'look' }, preview, h('div', {}, h('div', { class: 'row' }, upload, fromLink, letter, auto), linkBox, words, sw)),
  h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'), h('button', { class: 'btn main' }, old ? 'Save' : 'Add shortcut')));
  const suggest = old ? null : suggestionBox();
  const d = dialog(old ? '' : 'addbox', old ? 'Edit shortcut' : 'Add a shortcut', ...(old ? [form] : [h('div', { class: 'split' }, form, suggest)]));
  d.addEventListener('close', () => clearTimeout(timer));
  show(); url.focus(); url.select();
}

/* ---------- to-do and notes: the same panels are used in the sidebar and in pop-ups ---------- */
const panels = new Set();
function syncPanels(except) { for (const p of panels) { if (!p.isConnected) panels.delete(p); else if (p !== except) p.redraw(); } }
/** The name of the task list or the notes, and the pen button that lets it be changed. */
const linked = (key) => key === 'todoTitle' && !!tasksLink?.on;
const titleOf = (key) => (linked(key) ? '⚓📝To-Do' : state[key]);
function titleInput(key, fallback) {
  const input = h('input', { type: 'text', class: 'title', dir: 'auto', maxlength: 60, value: titleOf(key), readonly: true, tabindex: '-1', 'aria-label': `${fallback} title`,
    onkeydown: (e) => {
      if (e.key === 'Enter') input.blur();
      else if (e.key === 'Escape' && !input.readOnly) { e.preventDefault(); e.stopPropagation(); input.value = state[key]; input.blur(); }
    },
    onblur: () => {
      if (input.readOnly) return;
      input.readOnly = true; input.tabIndex = -1; input.setSelectionRange(0, 0);
      const name = input.value.trim() || fallback; input.value = name;
      if (name !== state[key]) { state[key] = name; save(); syncPanels(); }
    } });
  const pen = h('button', { type: 'button', class: 'x pen', hidden: linked(key), title: 'Rename', 'aria-label': `Rename ${fallback}`, onclick: () => { input.readOnly = false; input.tabIndex = 0; input.focus(); input.select(); } }, svg(UI.pen));
  return key === 'todoTitle' ? [input, syncButton(), pen] : [input, pen];
}
/** Syncs with Google Tasks at once: the arrows spin, then a tick shows for a moment. */
function syncButton() {
  const icon = () => svg(UI.sync);
  const button = h('button', { type: 'button', class: 'x syncnow', hidden: !tasksLink?.on, title: 'Sync now', 'aria-label': 'Sync with Google Tasks now', onclick: async () => {
    if (button.classList.contains('busy') || button.classList.contains('done')) return;
    button.classList.add('busy');
    const shown = new Promise((done) => setTimeout(done, 600)); // long enough to be seen
    await chrome.runtime.sendMessage({ type: 'tasks-sync' }).catch(() => {});
    await shown;
    const error = (await tasks.link())?.error;
    button.classList.remove('busy');
    if (error) return toast(error === 'offline' ? 'Google could not be reached.' : 'Reconnect Google Tasks in Settings.');
    button.classList.add('done'); button.replaceChildren(svg(UI.tick));
    setTimeout(() => { button.classList.remove('done'); button.replaceChildren(icon()); }, 1200);
  } }, icon());
  return button;
}
/** Enter saves a task; the box itself wraps long text onto new lines, so it never has line breaks of its own. */
const oneLine = (text) => text.replace(/\s*[\r\n]+\s*/g, ' ').trim();
const newTask = (text, parent = null) => ({ id: uid(), text, done: false, notes: '', due: null, remind: null, parent });
/** A moment as a date-and-time box writes it, in local time. */
const moment = (d) => `${d.toLocaleDateString('en-CA')}T${d.toTimeString().slice(0, 5)}`;
const nextHour = () => { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); return moment(d); };
const mayNotify = () => chrome.permissions?.contains({ permissions: ['notifications'] }) ?? Promise.resolve(false);
/** Must be called straight from a click, because the browser shows its own question. */
const allowNotify = () => chrome.permissions?.request({ permissions: ['notifications'] }).catch(() => false) ?? Promise.resolve(false);
function todoPanel(head) {
  const title = head?.querySelector('input');
  const list = h('ul', { class: 'todo' }), foot = h('div', { class: 'todofoot' });
  let expanded = null; // the task whose details are open
  let deleted = [], deletedAt = 0; // what Undo would bring back
  const input = h('textarea', { class: 'newtask', rows: 1, dir: 'auto', maxlength: 500, placeholder: 'Add a task', 'aria-label': 'New task', onkeydown: (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault(); input.form.requestSubmit();
  } });
  const change = () => { save(); el.redraw(); syncPanels(el); };
  let busy = false; // true while a task is being edited or dragged, so the list isn't rebuilt under it
  const row = (t) => h('li', { class: [t.done && 'done', t.parent && 'sub'].filter(Boolean).join(' '), 'data-id': t.id },
    h('button', { class: 'grab', type: 'button', title: 'Drag to rearrange, or use the up and down arrow keys', 'aria-label': `Move ${t.text}`, onpointerdown: (e) => lift(e), onkeydown: (e) => nudge(e, t.id) }, svg(UI.grip)),
    h('input', { type: 'checkbox', checked: t.done, 'aria-label': `Done: ${t.text}`, onchange: (e) => {
      const task = state.todo.find((x) => x.id === t.id); if (!task) return;
      task.done = e.target.checked;
      if (task.done) for (const x of state.todo) if (x.parent === task.id) x.done = true;
      const r = e.target.getBoundingClientRect(), all = state.todo.every((x) => x.done), s = state.settings;
      change();
      if (!task.done) return;
      if (s.sound) playSound(all, s.volume);
      if (s.celebrate) { celebrate(r.left + r.width / 2, r.top + r.height / 2, all); if (all) toast('All done. Well done!'); }
    } }),
    h('button', { class: 'text', type: 'button', dir: 'auto', title: 'Click to edit', onclick: (e) => edit(e.currentTarget, t.id) }, h('span', {}, t.text), preview(t), dueChip(t)),
    h('button', { class: 'x more', type: 'button', title: expanded === t.id ? 'Hide details' : 'Details, due date and reminder', 'aria-label': `Details for ${t.text}`, 'aria-expanded': String(expanded === t.id), onclick: () => unfold(expanded === t.id ? null : t.id, t.id) }, svg(UI.chevron)),
    h('button', { class: 'x', type: 'button', 'aria-label': `Remove ${t.text}`, onclick: () => remove(t.id) }, svg(UI.close)),
    expanded === t.id && details(t));
  /** Deletes a task and its subtasks, with a few seconds to take it back. Deletes made in a row are undone together. */
  const remove = (id) => {
    const gone = state.todo.map((task, at) => ({ task, at })).filter(({ task }) => task.id === id || task.parent === id);
    if (!gone.length) return;
    deleted = Date.now() - deletedAt < 3000 ? [...deleted, gone] : [gone]; deletedAt = Date.now();
    state.todo = state.todo.filter((x) => x.id !== id && x.parent !== id); change();
    const batches = deleted;
    toast(batches.length > 1 ? `${batches.length} tasks deleted.` : 'Task deleted.', 'Undo', () => {
      const list = [...state.todo];
      for (const batch of [...batches].reverse()) for (const { task, at } of batch) if (!list.some((x) => x.id === task.id)) list.splice(at, 0, task);
      state.todo = orderTasks(list); deletedAt = 0; change();
    });
  };
  /** Slides a task's details open or shut. `next` is the task to leave open, `id` the one that was pressed. */
  const unfold = async (next, id) => {
    const slide = async (box, opening) => {
      if (!box || lessMotion()) return;
      const full = { height: `${box.offsetHeight}px`, opacity: 1, paddingTop: '4px', paddingBottom: '6px' }, none = { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px' };
      box.style.overflow = 'hidden';
      await box.animate(opening ? [none, full] : [full, none], { duration: 240, easing: 'cubic-bezier(.3, .7, .3, 1)', fill: opening ? 'none' : 'forwards' }).finished.catch(() => {});
      if (opening) box.style.overflow = '';
    };
    const turn = (arrow, from, to) => !lessMotion() && arrow?.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], { duration: 240, easing: 'ease-out' });
    const open = list.querySelector('.taskmore'), was = expanded;
    expanded = next;
    if (open) { turn(open.parentElement.querySelector('.more svg'), 180, 0); await slide(open, false); }
    el.redraw(true);
    const row = list.querySelector(`[data-id="${id}"]`);
    row?.querySelector('.more')?.focus();
    if (next && next !== was) { turn(row?.querySelector('.more svg'), 0, 180); await slide(row?.querySelector('.taskmore'), true); row?.querySelector('.taskmore')?.scrollIntoView({ block: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' }); }
  };
  /** The task's details, in small text under its name. */
  const preview = (t) => h('small', { class: 'preview', dir: 'auto', hidden: !t.notes?.trim() }, t.notes?.trim() ?? '');
  const dueChip = (t) => {
    const at = reminderAt({ ...t, done: false }, state.settings);
    const day = (v) => new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const time = at !== null ? new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    const label = [t.local && tasksLink?.on && 'Only here', t.due && day(t.due + 'T12:00'), t.remind && t.remind !== 'none' && `⏰ ${t.due === t.remind.slice(0, 10) ? '' : day(at) + ' '}${time}`].filter(Boolean).join(' · ');
    const late = !t.done && t.due && t.due < new Date().toLocaleDateString('en-CA');
    return h('small', { class: late ? 'chip late' : 'chip', hidden: !label }, label);
  };
  /** The part that opens under a task: details, due date, reminder and subtasks. */
  const details = (t) => {
    const task = () => state.todo.find((x) => x.id === t.id);
    const set = (patch) => { // saved without rebuilding the list, so the field being typed in stays put
      const now = task(); if (!now) return;
      Object.assign(now, patch); save(); syncPanels(el);
      box.parentElement?.querySelector('.chip')?.replaceWith(dueChip(now));
      box.parentElement?.querySelector('.preview')?.replaceWith(preview(now));
      offer();
    };
    const due = h('input', { type: 'date', value: t.due ?? '', onchange: () => set({ due: due.value || null }) });
    const mode = h('select', { onchange: () => {
      when.hidden = mode.value !== 'at';
      if (mode.value === 'at' && !when.value) when.value = `${task()?.due || new Date().toLocaleDateString('en-CA')}T${state.settings.remindTime}`;
      set({ remind: mode.value === 'none' ? 'none' : mode.value === 'at' ? when.value : null });
    } }, ...[['due', state.settings.notifyDue ? `On the due day, ${state.settings.remindTime}` : 'No reminder'], ['at', 'At a date and time'], ...(state.settings.notifyDue ? [['none', 'No reminder']] : [])].map(([v, label]) => h('option', { value: v }, label)));
    mode.value = t.remind === 'none' && state.settings.notifyDue ? 'none' : t.remind && t.remind !== 'none' ? 'at' : 'due';
    const when = h('input', { type: 'datetime-local', 'aria-label': 'Reminder date and time', hidden: mode.value !== 'at', value: mode.value === 'at' ? t.remind : '', onchange: () => { if (when.value) set({ remind: when.value }); } });
    const notes = h('textarea', { class: 'tasknotes', rows: 2, dir: 'auto', maxlength: 8192, value: t.notes ?? '', placeholder: 'Details', 'aria-label': 'Details', onchange: () => set({ notes: notes.value }), onblur: () => { if (task() && notes.value !== task().notes) set({ notes: notes.value }); } });
    const allow = h('button', { type: 'button', class: 'btn', hidden: true, onclick: async () => { if (await allowNotify()) allow.hidden = true; } }, 'Allow notifications');
    const offer = () => mayNotify().then((ok) => { const now = task(); allow.hidden = ok || !now || reminderAt(now, state.settings) === null; });
    offer();
    const sub = !t.parent && h('textarea', { class: 'subtask', rows: 1, dir: 'auto', maxlength: 500, placeholder: 'Add a subtask', 'aria-label': 'New subtask', onkeydown: (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault(); const text = oneLine(sub.value); if (!text) return;
      state.todo = orderTasks([...state.todo, { ...newTask(text, t.id), ...(task()?.local && { local: true }) }]); save(); syncPanels(el); el.redraw(true);
      list.querySelector(`[data-id="${t.id}"] .subtask`)?.focus();
    } });
    const keep = h('input', { type: 'checkbox', checked: !!t.local, onchange: () => {
      for (const x of state.todo) if (x.id === t.id || x.parent === t.id) { if (keep.checked) x.local = true; else delete x.local; }
      save(); syncPanels(el); el.redraw(true); list.querySelector(`[data-id="${t.id}"] .keep input`)?.focus();
    } });
    const box = h('div', { class: 'taskmore', onkeydown: (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); unfold(null, t.id); } } },
      notes, h('label', {}, h('span', {}, 'Due date'), due), h('label', {}, h('span', {}, 'Remind me'), mode), when, allow, !t.parent && tasksLink?.on && h('label', { class: 'keep' }, keep, 'Only in this browser, not in Google Tasks'), sub);
    return box;
  };
  const edit = (button, id) => {
    const task = state.todo.find((x) => x.id === id); if (!task || busy) return;
    busy = true;
    const finish = (keep) => {
      if (!busy) return; busy = false;
      const text = oneLine(field.value), now = state.todo.find((x) => x.id === id);
      if (keep && text && now && text !== now.text) { now.text = text; change(); } else el.redraw();
    };
    const field = h('textarea', { class: 'edit', rows: 1, dir: 'auto', maxlength: 500, value: task.text, 'aria-label': 'Edit task', onblur: () => finish(true), onkeydown: (e) => {
      if ((e.key !== 'Enter' && e.key !== 'Escape') || e.isComposing) return;
      e.preventDefault(); e.stopPropagation(); finish(e.key === 'Enter');
      list.querySelector(`[data-id="${id}"] .text`)?.focus();
    } });
    button.replaceWith(field); field.focus(); field.setSelectionRange(field.value.length, field.value.length);
  };
  const reorder = (ids) => { // ignored if the list changed in another tab meanwhile
    const by = new Map(state.todo.map((x) => [x.id, x]));
    if (ids.length !== by.size || !ids.every((i) => by.has(i)) || ids.every((i, n) => state.todo[n].id === i)) return el.redraw();
    state.todo = orderTasks(ids.map((i) => by.get(i))); change(); // a subtask stays with its own task
  };
  const nudge = (e, id) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!step) return;
    e.preventDefault(); e.stopPropagation();
    const ids = state.todo.map((x) => x.id), task = state.todo.find((x) => x.id === id); if (!task) return;
    const peers = state.todo.filter((x) => (x.parent ?? null) === (task.parent ?? null)).map((x) => x.id), other = peers[peers.indexOf(id) + step];
    if (!other) return;
    const a = ids.indexOf(id), b = ids.indexOf(other); [ids[a], ids[b]] = [ids[b], ids[a]]; reorder(ids);
    list.querySelector(`[data-id="${id}"] .grab`)?.focus();
  };
  const lift = (e) => {
    if (e.button || busy) return;
    e.preventDefault(); busy = true;
    const li = e.currentTarget.closest('li'), stop = new AbortController(), on = { signal: stop.signal };
    li.classList.add('lifted'); document.body.classList.add('sorting');
    let y = e.clientY, frame = 0;
    const place = () => {
      const box = list.getBoundingClientRect();
      if (y < box.top + 24) list.scrollTop -= 8; else if (y > box.bottom - 24) list.scrollTop += 8;
      const next = [...list.children].find((o) => { if (o === li) return false; const r = o.getBoundingClientRect(); return y < r.top + r.height / 2; }) ?? null;
      if (li.nextElementSibling !== next) list.insertBefore(li, next);
      frame = requestAnimationFrame(place);
    };
    const drop = (keep) => { stop.abort(); cancelAnimationFrame(frame); busy = false; document.body.classList.remove('sorting'); li.classList.remove('lifted'); if (keep) reorder([...list.children].map((o) => o.dataset.id)); else el.redraw(); };
    addEventListener('pointermove', (m) => { y = m.clientY; }, on);
    addEventListener('pointerup', (m) => { y = m.clientY; cancelAnimationFrame(frame); place(); drop(true); }, on);
    addEventListener('pointercancel', () => drop(false), on); addEventListener('blur', () => drop(false), on);
    frame = requestAnimationFrame(place);
  };
  const at = h('input', { type: 'datetime-local', 'aria-label': 'Remind me at' });
  const only = h('input', { type: 'checkbox' });
  const onlyRow = h('label', { class: 'keep' }, only, 'Only in this browser, not in Google Tasks');
  const quick = h('div', { class: 'quick', hidden: true }, at, onlyRow, h('button', { class: 'btn main' }, 'Add reminder'));
  const bell = h('button', { type: 'button', class: 'x bell', title: 'Add with a reminder', 'aria-label': 'Add with a reminder', 'aria-pressed': 'false', onclick: () => {
    quick.hidden = !quick.hidden; bell.setAttribute('aria-pressed', String(!quick.hidden));
    if (quick.hidden) return;
    at.value = nextHour(); onlyRow.hidden = !tasksLink?.on; input.focus();
    allowNotify(); // straight from the click, so the browser may ask
  } }, svg(UI.bell));
  const add = () => {
    const text = oneLine(input.value); if (!text) return input.focus();
    const task = newTask(text);
    if (!quick.hidden) {
      if (!at.value || new Date(at.value).getTime() <= Date.now()) { toast('Pick a time that is still to come.'); return at.focus(); }
      task.remind = at.value;
      if (tasksLink?.on && only.checked) task.local = true;
      quick.hidden = true; bell.setAttribute('aria-pressed', 'false'); only.checked = false;
    }
    state.todo.push(task); input.value = ''; change();
  };
  const el = h('section', { class: 'panel' }, head, h('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); add(); } }, h('div', { class: 'addrow' }, input, bell), quick), list, foot);
  el.redraw = (force) => {
    if (title && document.activeElement !== title) title.value = titleOf('todoTitle');
    const pen = head?.querySelector('.pen'); if (pen) pen.hidden = linked('todoTitle');
    const now = head?.querySelector('.syncnow'); if (now) now.hidden = !linked('todoTitle');
    // Not rebuilt under someone who is typing in a task's details.
    if (!busy && (force === true || !list.querySelector('.taskmore')?.contains(document.activeElement))) list.replaceChildren(...state.todo.map(row));
    const done = state.todo.filter((t) => t.done).length;
    foot.replaceChildren(h('span', {}, state.todo.length ? `${done} of ${state.todo.length} done` : 'Nothing to do yet.'),
      ...(done ? [h('button', { type: 'button', onclick: () => { const before = state.todo; state.todo = before.filter((t) => !t.done); change(); toast('Finished tasks cleared.', 'Undo', () => { const now = new Map(state.todo.map((t) => [t.id, t])), had = new Set(before.map((t) => t.id)); state.todo = orderTasks([...before.map((t) => now.get(t.id) ?? t), ...state.todo.filter((t) => !had.has(t.id))]); change(); }); } }, 'Clear finished')] : []));
  };
  panels.add(el); el.redraw(); el.focusInput = () => input.focus();
  return el;
}
function notesPanel(head) {
  const title = head?.querySelector('input');
  let timer;
  const flush = () => { if (!timer) return; clearTimeout(timer); timer = null; if (state.notes !== area.value) { state.notes = area.value; save(); syncPanels(el); } };
  const area = h('textarea', { class: 'notes', dir: 'auto', maxlength: 200000, value: state.notes, 'aria-label': 'Notes', placeholder: 'Write anything. It saves as you type.', oninput: () => { clearTimeout(timer); timer = setTimeout(flush, 300); }, onblur: () => flush() });
  const el = h('section', { class: 'panel grow' }, head, area);
  el.redraw = () => { if (title && document.activeElement !== title) title.value = state.notesTitle; if (!timer && (document.activeElement !== area || !document.hasFocus())) area.value = state.notes; };
  addEventListener('pagehide', () => { if (timer) flush(); });
  panels.add(el); el.flush = flush; el.focusInput = () => area.focus();
  return el;
}
function openTodo() { const p = todoPanel(), d = dialog('todobox', titleInput('todoTitle', 'To-do'), p); d.setAttribute('aria-label', 'To-do'); p.focusInput(); }
function openNotes() { const p = notesPanel(), d = dialog('notesbox', titleInput('notesTitle', 'Notes'), p); d.setAttribute('aria-label', 'Notes'); d.addEventListener('close', p.flush); p.focusInput(); }

const docked = {}; // the two sidebar panels, kept so that moving one never loses what is being typed
const DOCKED = { todo: 'tasks', notes: 'notes' };
/** The side each one belongs on, open or not. */
const homeSides = () => {
  const { todoSide, notesSide } = state.settings;
  const narrow = innerWidth <= 900 && todoSide !== 'off' && notesSide !== 'off'; // no room for two sidebars
  return { todo: todoSide, notes: narrow ? todoSide : notesSide };
};
const isOpen = (key) => state.settings.sidebar && !state.settings[key + 'Closed'] && state.settings[key + 'Side'] !== 'off';
const dockSides = () => { const at = homeSides(); return { todo: isOpen('todo') ? at.todo : 'off', notes: isOpen('notes') ? at.notes : 'off' }; };
/** Opens or closes the given panels and leaves the other as it is. */
function setOpen(keys, open) {
  const now = Object.fromEntries(Object.keys(DOCKED).map((k) => [k, keys.includes(k) ? open : isOpen(k)])), any = now.todo || now.notes;
  Object.assign(state.settings, { sidebar: any, todoClosed: any && !now.todo, notesClosed: any && !now.notes });
  commit();
}
/** Closes only tasks or only notes. Where each one belongs is remembered for the next time. */
function closeDocked(key) {
  const { sidebar, todoClosed, notesClosed } = state.settings, side = homeSides()[key];
  setOpen([key], false); $('side-' + side).focus({ focusVisible: false });
  toast(`${key === 'todo' ? 'Tasks' : 'Notes'} closed.`, 'Undo', () => { Object.assign(state.settings, { sidebar, todoClosed, notesClosed }); commit(); });
}
const onSide = (side) => { const at = homeSides(); return Object.keys(DOCKED).filter((k) => at[k] === side); };
function toggleSide(side) { const keys = onSide(side); setOpen(keys, !keys.every(isOpen)); }

/** Moves tasks or notes to a side, and above or below the other one when both are there. */
function moveDocked(key, side, top) {
  const s = state.settings, other = key === 'todo' ? 'notes' : 'todo';
  s[key + 'Side'] = side;
  if (innerWidth <= 900 && s[other + 'Side'] !== 'off') s[other + 'Side'] = side; // a small window keeps them together
  if (top !== null && s[other + 'Side'] === side) s.sidebarTop = top ? key : other;
  commit();
}
/** Drags a panel by its title bar to the other side, or above or below the other panel. */
function dragDocked(key, head, e) {
  const title = head.querySelector('input');
  if (e.button || e.target.closest('.x') || document.activeElement === title) return;
  const x0 = e.clientX, y0 = e.clientY, stop = new AbortController(), on = { signal: stop.signal }, other = docked[key === 'todo' ? 'notes' : 'todo'];
  let zone = null, chip, goal;
  const aim = (x, y) => {
    const side = x < innerWidth / 2 ? 'left' : 'right', shared = $('dock-' + side).contains(other);
    const width = shared || $('dock-' + side).contains(head) ? $('dock-' + side).offsetWidth : Math.min(state.settings[side + 'Width'], innerWidth / 2);
    const top = shared ? y < innerHeight / 2 : null;
    goal = { side, top };
    Object.assign(zone.style, { width: width + 'px', left: side === 'left' ? 0 : innerWidth - width + 'px', top: top === false ? '50%' : 0, height: shared ? '50%' : '100%' });
    chip.style.transform = `translate(${x + 12}px, ${y + 12}px)`;
  };
  const end = (keep) => {
    stop.abort();
    if (!zone) return;
    zone.remove(); chip.remove(); head.parentElement.classList.remove('lifted'); document.body.classList.remove('sorting');
    if (keep) moveDocked(key, goal.side, goal.top);
  };
  addEventListener('pointermove', (m) => {
    if (!zone) {
      if (Math.hypot(m.clientX - x0, m.clientY - y0) < 8) return;
      title.blur(); getSelection().removeAllRanges();
      zone = h('div', { class: 'dropzone', 'aria-hidden': 'true' }); chip = h('div', { class: 'dragchip', dir: 'auto' }, title.value);
      head.parentElement.classList.add('lifted'); document.body.classList.add('sorting'); document.body.append(zone, chip);
    }
    m.preventDefault(); aim(m.clientX, m.clientY);
  }, on);
  addEventListener('pointerup', () => end(true), on);
  addEventListener('pointercancel', () => end(false), on); addEventListener('blur', () => end(false), on);
  addEventListener('keydown', (k) => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); end(false); } }, { ...on, capture: true });
}
/** The title bar of a sidebar panel: a handle, the title and a close button. */
function dockHead(key, title) {
  const name = DOCKED[key];
  const nudge = (e) => {
    const move = { ArrowLeft: ['left', null], ArrowRight: ['right', null], ArrowUp: [homeSides()[key], true], ArrowDown: [homeSides()[key], false] }[e.key]; if (!move) return;
    e.preventDefault(); e.stopPropagation(); moveDocked(key, ...move); e.target.focus();
  };
  const head = h('div', { class: 'dockhead', onpointerdown: (e) => dragDocked(key, head, e) },
    h('button', { type: 'button', class: 'grab', title: 'Drag to the other side, or use the arrow keys', 'aria-label': `Move ${name}`, onkeydown: nudge }, svg(UI.grip)), title,
    h('button', { type: 'button', class: 'x', 'aria-label': `Close ${name}`, title: `Close ${name}`, onclick: () => closeDocked(key) }, svg(UI.close)));
  return head;
}
/** Places tasks and notes in the left and right sidebars. Returns the width left for the page. */
function drawSidebar() {
  const at = dockSides(), order = state.settings.sidebarTop === 'notes' ? ['notes', 'todo'] : ['todo', 'notes'];
  docked.todo ??= todoPanel(dockHead('todo', titleInput('todoTitle', 'To-do'))); docked.notes ??= notesPanel(dockHead('notes', titleInput('notesTitle', 'Notes')));
  const used = ['left', 'right'].filter((side) => at.todo === side || at.notes === side);
  const beside = innerWidth > 900; // on a small window the sidebar covers the page instead
  const chosen = used.reduce((sum, side) => sum + state.settings[side + 'Width'], 0);
  const fit = Math.min(1, (beside ? innerWidth - 420 : innerWidth) / (chosen || 1)); // always leave room for the page
  let taken = 0;
  for (const side of ['left', 'right']) {
    const bar = $('dock-' + side), want = order.filter((k) => at[k] === side).map((k) => docked[k]);
    if (want.length !== bar.children.length || want.some((el, i) => bar.children[i] !== el)) {
      docked.notes.flush(); bar.replaceChildren(...want);
      for (const el of want) { panels.add(el); el.redraw(); }
    }
    const width = Math.floor(state.settings[side + 'Width'] * fit), push = beside && want.length ? width : 0, grip = $('grip-' + side);
    bar.hidden = grip.hidden = !want.length; taken += push;
    grip.setAttribute('aria-valuenow', width); grip.setAttribute('aria-valuemin', RANGES[side + 'Width'][0]); grip.setAttribute('aria-valuemax', RANGES[side + 'Width'][1]);
    root.style.setProperty('--dock-' + side, width + 'px'); root.style.setProperty('--' + side, push + 'px');
  }
  // Each side that holds something has a button in its top corner, just past the sidebar while it is open.
  for (const side of ['left', 'right']) {
    const button = $('side-' + side), keys = onSide(side), shown = used.includes(side), label = (keys.length && keys.every(isOpen) ? 'Hide ' : 'Show ') + keys.map((k) => DOCKED[k]).join(' and ');
    button.hidden = !keys.length; button.title = label; button.setAttribute('aria-label', label); button.setAttribute('aria-pressed', String(shown));
    button.style[side] = Math.min(shown ? $('dock-' + side).offsetWidth + 14 : 18, innerWidth - 60) + 'px';
  }
  return innerWidth - taken;
}
/** Lets the inner edge of a sidebar be dragged, or moved with the arrow keys. */
function resizable(side) {
  const grip = $('grip-' + side), key = side + 'Width', [min, max] = RANGES[key], sign = side === 'left' ? 1 : -1;
  const set = (px) => { state.settings[key] = Math.round(Math.max(min, Math.min(max, px))); };
  let offset = null, frame = 0;
  grip.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault(); grip.setPointerCapture(e.pointerId); grip.focus({ focusVisible: false });
    offset = $('dock-' + side).offsetWidth - sign * e.clientX; grip.classList.add('on'); document.body.classList.add('resizing');
  });
  grip.addEventListener('pointermove', (e) => {
    if (offset === null) return;
    set(offset + sign * e.clientX); cancelAnimationFrame(frame); frame = requestAnimationFrame(render);
  });
  const end = () => { if (offset === null) return; offset = null; cancelAnimationFrame(frame); grip.classList.remove('on'); document.body.classList.remove('resizing'); commit(); };
  grip.addEventListener('pointerup', end); grip.addEventListener('lostpointercapture', end);
  grip.addEventListener('dblclick', () => { set(DEFAULT_SETTINGS[key]); commit(); });
  grip.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (!step) return;
    e.preventDefault(); e.stopPropagation(); set(state.settings[key] + sign * step); commit();
  });
}

function drawWeather() {
  const s = state.settings, box = $('weather'), place = state.weather;
  box.hidden = !s.showWeather;
  if (!s.showWeather) return;
  Object.assign(box.style, { color: s.clockColor, fontFamily: FONTS[s.clockFont][1], fontSize: Math.max(22, Math.min(56, Math.round(s.clockSize * 0.4))) + 'px' });
  const now = place && current(place, drawWeather);
  const label = !place ? 'Choose your city' : now ? `${place.name}, ${describe(now.code)}` : `${place.name}, ${failed(place) ? 'not available' : 'loading'}`;
  box.replaceChildren(...(now ? [weatherIcon(now.code, now.day)] : []), h('span', {}, now ? h('span', { class: 'temp' }, `${Math.round(now.temp) || 0}°C`) : null, h('span', { class: 'sky', dir: 'auto' }, label)));
  box.title = now ? `Updated ${new Date(now.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: s.clock24 ? 'h23' : 'h12' })}. Click to change the city.` : 'Click to choose the city';
}
/** The city search shown in Settings. */
function cityPicker(onpick) {
  const list = h('div', { class: 'cities' }), input = h('input', { type: 'text', dir: 'auto', maxlength: 80, placeholder: 'Type your city', 'aria-label': 'City', value: state.weather?.name ?? '' });
  let asked = 0;
  const say = (text) => list.replaceChildren(h('p', { class: 'note' }, text));
  const search = async (e) => {
    e.preventDefault();
    const text = input.value.trim(), turn = ++asked; if (text.length < 2) return;
    say('Searching…');
    try {
      const found = await findCity(text); if (turn !== asked) return;
      if (!found.length) return say('No city found. Check the spelling or try a bigger city nearby.');
      list.replaceChildren(...found.map((c) => h('button', { type: 'button', onclick: () => {
        state.weather = { name: c.name, lat: c.lat, lon: c.lon }; state.settings.showWeather = true; input.value = c.name; list.replaceChildren(); commit(); onpick();
      } }, h('bdi', {}, c.name), h('small', { dir: 'auto' }, c.area))));
    } catch { if (turn === asked) say("Couldn't reach the weather service. Check your connection and try again."); }
  };
  return [h('form', { class: 'row', onsubmit: search }, input, h('button', { class: 'btn' }, 'Find')), list];
}

function showNews(news = NEWS) {
  const d = dialog('newsbox', 'What’s new', h('div', { class: 'news' }, news.map((n) => [h('h3', {}, `Version ${n.version}`), ...n.items.map(([title, text]) => h('p', {}, h('b', {}, title), text))]).flat()),
    h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn main', onclick: () => d.close() }, 'Got it')));
  d.querySelector('.btn.main').focus({ focusVisible: false });
}
function openSettings() {
  const s = () => state.settings;
  const toggle = (key, label) => h('label', { class: 'opt' }, h('span', {}, label), h('input', { type: 'checkbox', role: 'switch', checked: s()[key], onchange: (e) => { s()[key] = e.target.checked; commit(); } }));
  const range = (key, label, min, max, step = 1) => h('label', { class: 'opt' }, h('span', {}, label), h('input', { type: 'range', min, max, step, value: s()[key],
    oninput: (e) => { s()[key] = +e.target.value; render(); }, onchange: () => commit() }));
  const count = (key, label, min, max) => h('label', { class: 'opt' }, h('span', {}, label), h('select', { onchange: (e) => { s()[key] = +e.target.value; commit(); } },
    Array.from({ length: max - min + 1 }, (_, i) => h('option', { value: String(min + i), selected: s()[key] === min + i }, String(min + i)))));
  const pick = (key, label, options, style) => h('label', { class: 'opt' }, h('span', {}, label), h('select', { onchange: (e) => { s()[key] = e.target.value; commit(); } },
    Object.entries(options).map(([k, n]) => { const o = h('option', { value: k, selected: s()[key] === k }, Array.isArray(n) ? n[0] : n); if (style) o.style.fontFamily = n[1]; return o; })));
  const color = (key, label) => h('label', { class: 'opt' }, h('span', {}, label), h('input', { type: 'color', value: s()[key], oninput: (e) => { s()[key] = e.target.value; render(); }, onchange: () => commit() }));
  const place = (key, label) => { const row = pick(key, label, SIDES); row.querySelector('select').addEventListener('change', (e) => { if (e.target.value !== 'off') { setOpen([key.replace('Side', '')], true); d.querySelectorAll('.opt').forEach((o) => { if (o.textContent === 'Show beside the page') o.querySelector('input').checked = true; }); } }); return row; };
  const group = (title, open, ...kids) => h('details', { open }, h('summary', {}, title), ...kids);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches && h('p', { class: 'note' }, 'Windows has animation effects turned off, so animations and confetti are skipped. Turn them on under Settings > Accessibility > Visual effects.');
  const walls = h('div', { class: 'walls' });
  const drawWalls = () => walls.replaceChildren(...Object.entries(WALLS).map(([k, n]) => {
    const b = h('button', { type: 'button', class: 'wallbtn', 'aria-label': n, title: n, 'aria-pressed': String(s().wall === k), onclick: () => { s().wall = k; commit(); drawWalls(); } });
    b.style.backgroundImage = `url("wallpapers/${k}.svg")`; return b;
  }), ...(wallpaper ? [(() => { const b = h('button', { type: 'button', class: 'wallbtn', 'aria-label': 'Your picture', title: 'Your picture', 'aria-pressed': String(s().wall === 'custom'), onclick: () => { s().wall = 'custom'; commit(); drawWalls(); } }); b.style.backgroundImage = `url("${wallpaper}")`; return b; })()] : []));
  drawWalls();
  const sites = h('div'), backup = h('div'), gbox = h('div');
  const drawSites = async () => {
    const on = await canDetect();
    const note = h('p', { class: 'note' }, on ? 'When you add a shortcut, the extension reads that site once for its name and icon.' : 'Off. Turning it on lets the extension read the sites you add, once each, for their name and icon.');
    sites.replaceChildren(h('div', { class: 'row' },
      on && h('button', { class: 'btn', onclick: async (e) => { e.target.disabled = true; note.textContent = 'Looking for icons…'; const [n, all] = await findMissing(); await drawSites(); sites.querySelector('.note').textContent = all ? `Found ${n} of ${all} missing icons.` : 'No icons are missing.'; } }, 'Find missing icons'),
      h('button', { class: 'btn', onclick: async () => { await (on ? stopDetect() : allowDetect()).catch(() => {}); drawSites(); } }, on ? 'Turn off' : 'Turn on')), note);
  };
  const drawBackup = async () => {
    const dir = await drive.getFolder().catch(() => null), { backupAt } = await chrome.storage.local.get('backupAt');
    const ok = dir && await drive.allowed(dir).catch(() => false);
    const last = backupAt ? `Last backup: ${when(backupAt)}.` : '';
    backup.replaceChildren(h('div', { class: 'row' },
      dir && h('button', { class: 'btn', onclick: async () => { if (await backupNow(true)) toast('Backup saved.'); drawBackup(); } }, ok ? 'Back up now' : 'Resume backup'),
      h('button', { class: 'btn', onclick: async () => { await connectFolder(); drawBackup(); } }, dir ? 'Change folder' : 'Choose a folder'),
      dir && h('button', { class: 'btn', onclick: async () => { await drive.setFolder(null); drawBackup(); } }, 'Stop')),
    h('p', { class: 'note' }, dir ? `${ok ? 'Backing up after every change to' : 'Paused. The browser needs your OK to write to'} the folder “${dir.name}”. ${last}`
      : 'Saves a backup after every change to a folder you choose, such as one that Google Drive for desktop or OneDrive syncs.'));
  };
  const drawGoogle = async () => {
    if (!google.available()) { gbox.replaceChildren(h('p', { class: 'note' }, 'Signing in with Google is not set up in this copy yet.')); return; }
    const acc = await google.account(), { googleAt, googleError } = await chrome.storage.local.get(['googleAt', 'googleError']);
    const state = acc?.hold ? 'Not backing up yet. Press Back up now to start.'
      : { signin: 'Paused: Google needs you to sign in again. Press Back up now.', refused: 'Paused: Google refused the backup. Your Drive may be full.', offline: 'Google could not be reached. It will try again.' }[googleError] ?? 'Backs up by itself after every change.';
    const busy = (fn) => async (e) => { e.target.disabled = true; await fn(); drawGoogle(); };
    gbox.replaceChildren(h('div', { class: 'row' }, ...(acc ? [
      h('button', { class: 'btn', onclick: busy(async () => { if (await googleNow()) toast('Backup saved to Google Drive.'); }) }, 'Back up now'),
      h('button', { class: 'btn', onclick: busy(() => google.signOut()) }, 'Sign out')] : [h('button', { class: 'btn main', onclick: busy(connectGoogle) }, 'Sign in with Google')])),
    h('p', { class: 'note' }, acc ? `Signed in as ${acc.email}. ${state} ${googleAt ? `Last backup: ${when(googleAt)}.` : 'No backup yet.'}`
      : 'Backs up your shortcuts, folders, settings, to-do list and notes to your own Google Drive after every change. The extension can only see the files it creates there.'));
  };
  drawSites(); drawBackup(); drawGoogle();
  const remindAt = h('label', { class: 'field' }, h('span', {}, 'Time for due-day notifications'), h('input', { type: 'time', value: state.settings.remindTime, onchange: (e) => { if (e.target.value) { state.settings.remindTime = e.target.value; commit(); } } }));
  const allowBox = h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: async () => { if (await allowNotify()) drawTasks(); } }, 'Allow notifications'));
  const gtasks = h('div', {});
  let preview = null;
  const hear = () => {
    preview?.close(); preview = null;
    if (isOwn(s().remindSound) && s().remindVolume) { preview = new AudioContext(); chime(preview, s().remindSound, s().remindVolume); }
  };
  const soundPick = pick('remindSound', 'Reminder sound', REMINDER_SOUNDS), loudness = range('remindVolume', 'Reminder volume', 0, 100, 5), again = toggle('remindRepeat', 'Repeat until dismissed');
  const play = h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: hear }, 'Play sound'));
  const fit = () => { for (const el of [loudness, again, play]) el.hidden = !isOwn(s().remindSound); };
  soundPick.querySelector('select').addEventListener('change', () => { fit(); hear(); });
  loudness.querySelector('input').addEventListener('change', hear);
  fit();
  const reminderSound = [soundPick, loudness, again, play, pick('snooze', 'Snooze button waits', SNOOZES)];
  const drawTasks = () => {
    mayNotify().then((ok) => { allowBox.hidden = ok; });
    if (!chrome.identity) return gtasks.replaceChildren(h('p', { class: 'note' }, 'Not available in this browser.'));
    const on = tasksLink?.on;
    const connect = async (button) => {
      const asked = allowNotify(); // first, while the click still counts
      button.disabled = true;
      try { await tasks.connect(tasksLink?.email ?? (await google.account())?.email); await asked; await chrome.runtime.sendMessage({ type: 'tasks-sync' }); }
      catch (e) { toast(e.message === 'scope' ? 'Tick the Google Tasks box when signing in.' : 'Google sign-in did not finish.'); }
      button.disabled = false; drawTasks();
    };
    const problem = { signin: 'Google needs you to sign in again.', refused: 'Google refused the request. Reconnect and tick the Google Tasks box.', offline: 'Google could not be reached. It will try again.' }[tasksLink?.error];
    gtasks.replaceChildren(
      h('p', { class: 'note' }, !on ? `Optional. Keeps this to-do list and a Google Tasks list called “${tasks.LIST_NAME}” the same, both ways. Your other Google lists are left alone.`
        : `Connected to the list “${tasks.LIST_NAME}”${tasksLink.email ? ` of ${tasksLink.email}` : ''}. ${problem ?? (tasksLink.lastSync ? `Last synced ${when(tasksLink.lastSync)}.` : 'Syncing…')} Google Tasks keeps only the due date, so reminder times stay in this browser.`),
      h('div', { class: 'row' }, ...(!on ? [h('button', { type: 'button', class: 'btn main', onclick: (e) => connect(e.currentTarget) }, 'Connect Google Tasks')]
        : [problem && tasksLink.error !== 'offline' ? h('button', { type: 'button', class: 'btn main', onclick: (e) => connect(e.currentTarget) }, 'Reconnect')
            : h('button', { type: 'button', class: 'btn', onclick: () => chrome.runtime.sendMessage({ type: 'tasks-sync' }) }, 'Sync now'),
          h('button', { type: 'button', class: 'btn', onclick: () => tasks.disconnect() }, 'Disconnect')])));
  };
  const d = dialog('side', 'Settings',
    group('Wallpaper', true, walls,
      h('button', { class: 'btn', onclick: () => pickFile('image/*', async (f) => {
        try { wallpaper = await readPicture(f, 2560, 'image/jpeg'); await chrome.storage.local.set({ wallpaper }); s().wall = 'custom'; commit(); drawWalls(); } catch { toast('That file could not be used as a wallpaper.'); }
      }) }, 'Use your own picture'),
      range('dim', 'Darken', 0, 70), range('blur', 'Blur', 0, 40)),
    group('Icons and pages', false, count('cols', 'Columns', 3, 12), count('rows', 'Rows on each page', 1, 8), range('icon', 'Icon size', 48, 104, 4), range('round', 'Roundness', 0, 50),
      toggle('showLabels', 'Show names'), color('labelColor', 'Name color'), range('labelSize', 'Name size', 10, 22),
      (() => { const row = pick('openAnim', 'Opening animation', OPENINGS); row.querySelector('select').addEventListener('change', (e) => playIntro(e.target.value)); return row; })(),
      pick('pageAnim', 'Page animation', ANIMATIONS), range('animSpeed', 'Animation length', 120, 1200, 20), still, toggle('newTab', 'Open sites in a new tab')),
    group('Clock', false, toggle('showClock', 'Show clock'), toggle('clock24', '24-hour clock'), toggle('seconds', 'Show seconds'), pick('clockFont', 'Font', FONTS, true), range('clockWeight', 'Thickness', 200, 800, 100), range('clockSize', 'Size', 32, 220, 2), color('clockColor', 'Color')),
    group('Weather', false, toggle('showWeather', 'Show weather beside the clock'),
      ...cityPicker(() => { for (const o of d.querySelectorAll('.opt')) if (o.textContent === 'Show weather beside the clock') o.querySelector('input').checked = true; }),
      h('p', { class: 'note' }, 'Current temperature in Celsius, updated every 30 minutes. Your city goes to ', h('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noreferrer' }, 'Open-Meteo'), ', which provides the weather data. Nothing is sent while this is off.')),
    group('Date', false, toggle('showDate', 'Show date'), pick('dateStyle', 'Format', DATES), pick('dateFont', 'Font', FONTS, true), range('dateSize', 'Size', 11, 48), color('dateColor', 'Color')),
    group('Search', false, toggle('showSearch', 'Show search bar'), h('p', { class: 'note' }, 'Click the icon in the search bar to change the search engine. Hold Ctrl and click to pick several, and each search opens all of them in new tabs.'),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => engineList() }, 'Edit search sites'))),
    group('Tasks and notes', false, (() => { const row = toggle('sidebar', 'Show beside the page'); row.querySelector('input').addEventListener('change', () => { Object.assign(s(), { todoClosed: false, notesClosed: false }); commit(); }); return row; })(), place('todoSide', 'Tasks'), place('notesSide', 'Notes'), pick('sidebarTop', 'On top when together', { todo: 'Tasks', notes: 'Notes' }), range('leftWidth', 'Left width', ...RANGES.leftWidth, 10), range('rightWidth', 'Right width', ...RANGES.rightWidth, 10),
      h('p', { class: 'note' }, 'Choose the same side to keep them together, different sides to separate them, or hide one. You can also drag the inner edge of a sidebar to resize it.'), h('h3', {}, 'Reminders'), toggle('notifyDue', 'Notify me on a task’s due day'), remindAt, ...reminderSound, allowBox, h('h3', {}, 'Google Tasks'), gtasks, h('h3', {}, 'Finishing tasks'), toggle('celebrate', 'Confetti for finished tasks'), toggle('sound', 'Sound for finished tasks'),
      (() => { const row = range('volume', 'Sound volume', 0, 100, 5); row.querySelector('input').addEventListener('change', () => playSound(false, s().volume)); return row; })()),
    group('Site names and icons', false, sites),
    group('Backup', false, ...(chrome.identity ? [h('h3', {}, 'Google account'), gbox] : []), h('h3', {}, 'Folder on this computer'), backup,
      h('h3', {}, 'Backup file'), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: exportBackup }, 'Save backup file'), h('button', { class: 'btn', onclick: () => pickFile('.json,application/json', importBackup) }, 'Restore backup')),
      h('h3', {}, 'From Infinity New Tab'), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => pickFile('.infinity,.json,.txt,application/json,text/plain', importBackup) }, 'Add icons from Infinity')),
      h('p', { class: 'note' }, 'Choose a backup file saved by Infinity. Its name starts with “infinityBackup”. Only shortcuts and folders are read. Icons that show a letter can be filled in with Find missing icons, under Site names and icons.'),
      h('p', { class: 'note' }, 'Your setup is stored in this browser. Save a backup before you remove the extension.')),
    group('Help', false, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => { d.close(); startTour(h); } }, 'Take the tour'), h('button', { type: 'button', class: 'btn', onclick: () => showNews() }, 'What’s new')),
      h('p', { class: 'note' }, `Marsa New Tab ${chrome.runtime.getManifest().version}`)));
  d.drawTasks = drawTasks; drawTasks();
  d.drawGoogle = drawGoogle;
  d.redraw = () => { drawWalls(); drawBackup(); drawGoogle(); drawTasks(); };
}
const when = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
async function findMissing() {
  const todo = state.pages.flat().flatMap((i) => i.items ?? [i]).filter((i) => i.type === 'link' && isWeb(i.url) && !i.icon && !i.text && !brandOf(i.url)).map((i) => [i.id, i.url]);
  const got = await Promise.all(todo.map(async ([id, url]) => [id, url, (await detect(url)).icon]));
  let n = 0;
  for (const [id, url, icon] of got) { const it = locate(state, id)?.item; if (icon && it?.url === url && !it.icon) { it.icon = icon; n++; } }
  if (n) { commit(); refreshFolder(); }
  return [n, todo.length];
}
const backupText = () => { const { _w, ...clean } = state; return JSON.stringify({ app: 'marsa-new-tab', state: clean, wallpaper }); };

let backupTimer, backupHold = false;
let googlePaused = false;
function queueBackup() {
  clearTimeout(backupTimer); backupTimer = setTimeout(() => backupNow(false), 1500);
}
/** Backs up to Google Drive at once, for a button the person pressed. Automatic backups run in the background. */
async function googleNow() {
  if (backupHold || !google.available() || !await google.account()) return false;
  try { await google.authorize(); } catch { toast('Google sign-in did not finish.'); return false; }
  await google.release();
  const r = await chrome.runtime.sendMessage({ type: 'drive-backup', force: true }).catch(() => null);
  if (r?.ok) { googlePaused = false; return true; }
  toast(r?.error === 'refused' ? 'Google Drive refused the backup. Your Drive may be full.' : 'The backup to Google Drive did not finish. Check your connection and try again.');
  return false;
}
/** Says once on this page that the automatic backup needs the person. Being offline is not worth a message. */
async function googleTrouble(error) {
  if (googlePaused || !error || error === 'offline' || !await google.account()) return;
  googlePaused = true;
  toast('Google Drive backup is paused.', 'Resume', async () => { if (await googleNow()) toast('Backup saved to Google Drive.'); });
}
async function connectGoogle() {
  backupHold = true;
  try {
    await google.signIn();
    const last = await google.newest(), text = last && await last.text();
    if (text && text !== backupText()) {
      const restore = await askRestore('Your Google Drive already has a backup', last.when);
      if (restore === null) { await google.signOut(); return; }
      if (restore) await importBackup({ text: async () => text });
    }
  } catch (e) {
    await google.signOut();
    toast(e.message === 'scope' ? 'Tick the Google Drive box when signing in, so the backup can be saved.' : 'Google sign-in did not finish.'); return;
  } finally { backupHold = false; }
  if (await googleNow()) toast('Signed in. Your setup is backed up to Google Drive.');
}
/** Asks which side to keep. Resolves to true (restore), false (keep this one) or null (closed). */
function askRestore(title, time) {
  return new Promise((done) => {
    let choice = null;
    const b = (label, v, cls) => h('button', { type: 'button', class: cls, onclick: () => { choice = v; d.close(); } }, label);
    const d = dialog('', title, h('p', {}, `The newest one was saved ${time ? new Date(time).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' }) : 'earlier'}. Which setup do you want to keep?`),
      h('div', { class: 'row end' }, b('Keep what I have here', false, 'btn'), b('Restore the backup', true, 'btn main')));
    d.addEventListener('close', () => done(choice));
  });
}
/** Saves to the chosen folder. Only asks for permission when the person clicked something. */
async function backupNow(asked) {
  clearTimeout(backupTimer);
  if (backupHold) return false;
  try {
    const dir = await drive.getFolder();
    if (!dir) return false;
    if (!await drive.allowed(dir, asked)) { if (!asked) pausedToast(); return false; }
    const at = Date.now();
    await drive.writeBackup(dir, backupText());
    await chrome.storage.local.set({ backupAt: at });
    return true;
  } catch { toast('The backup could not be saved. Check that the folder still exists.'); return false; }
}
let pausedShown = false;
function pausedToast() {
  if (pausedShown) return;
  pausedShown = true;
  toast('Folder backup is paused.', 'Resume', async () => { pausedShown = false; if (await backupNow(true)) toast('Backup saved.'); });
}
async function connectFolder() {
  let dir;
  try { dir = await drive.pickFolder(); } catch (e) { if (e.name !== 'AbortError') toast('That folder could not be used. Try a new folder inside My Drive.'); return; }
  const file = await drive.newest(dir).catch(() => null);
  if (file && await file.text() !== backupText()) {
    // Never overwrite an existing backup before asking which side to keep.
    backupHold = true;
    const restore = await askRestore('This folder already has a backup', file.lastModified);
    if (restore === null) { backupHold = false; return; }
    if (restore) await importBackup(file);
    backupHold = false;
  }
  await drive.setFolder(dir);
  if (await backupNow(true)) toast('Backup is on. Your setup was saved to the folder.');
}

function exportBackup() {
  const a = h('a', { href: URL.createObjectURL(new Blob([backupText()], { type: 'application/json' })), download: `marsa-backup-${new Date().toLocaleDateString('en-CA')}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
/** Adds the shortcuts from an Infinity New Tab backup, or puts them in place of the current ones. */
async function importInfinity({ pages, skipped }) {
  const total = countLinks(pages), fresh = onlyNew(pages, state.pages), n = countLinks(fresh);
  if (!total) { toast('There are no shortcuts in that file.'); return; }
  const icons = (k) => `${k} ${k === 1 ? 'icon' : 'icons'}`;
  const choice = await new Promise((done) => {
    let picked = null;
    const b = (label, v, cls) => h('button', { type: 'button', class: cls, onclick: () => { picked = v; d.close(); } }, label);
    const d = dialog('', 'Add icons from Infinity', h('p', {}, `This backup has ${icons(total)}, counting the ones in folders. ${n === total ? 'All of them are new here.' : n ? `${n} of them ${n === 1 ? 'is' : 'are'} new here.` : 'You already have all of them.'}`),
      skipped.length ? h('p', { class: 'note' }, `Left out because they only work inside Infinity: ${skipped.slice(0, 6).join(', ')}${skipped.length > 6 ? '…' : ''}`) : null,
      h('p', { class: 'note' }, 'Adding puts them on new pages after yours. Replacing removes the icons you have now. Your settings, tasks and notes stay either way.'),
      h('div', { class: 'row end' }, b('Replace my icons', 'replace', 'btn'), n ? b(`Add ${icons(n)}`, 'add', 'btn main') : null));
    d.addEventListener('close', () => done(picked));
  });
  if (!choice) return;
  const before = structuredClone(state), start = choice === 'add' ? state.pages.filter((p) => p.length).length : 0;
  document.querySelector('dialog.side')?.close();
  state = sanitize({ ...state, pages: choice === 'add' ? [...state.pages, ...fresh] : pages });
  page = Math.min(start, state.pages.length - 1);
  commit();
  toast(choice === 'add' ? `Added ${icons(n)}.` : 'Icons replaced.', 'Undo', () => { state = before; page = 0; commit(); });
}
async function importBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { /* handled below */ }
  const other = readInfinity(data);
  if (other) { await importInfinity(other); return; }
  if (!['marsa-new-tab', 'safe-infinity-new-tab'].includes(data?.app) || // the second is this extension's earlier name
     !Array.isArray(data.state?.pages)) { toast('That is not a backup file from Marsa New Tab or Infinity.'); return; }
  const before = state, beforeWall = wallpaper;
  const put = async (st, w) => { await tasks.reset(); state = st; wallpaper = w; page = 0; syncPanels(); await (w ? chrome.storage.local.set({ wallpaper: w }) : chrome.storage.local.remove('wallpaper')); commit(); };
  document.querySelector('dialog.side')?.close();
  const w = typeof data.wallpaper === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.wallpaper) ? data.wallpaper : null;
  await put(sanitize(data.state), w);
  toast('Backup restored.', 'Undo', () => put(before, beforeWall));
}

/* ---------- clock, search, keys ---------- */
function tick() {
  const now = new Date(), s = state.settings;
  const parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hourCycle: s.clock24 ? 'h23' : 'h12' }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  $('time').textContent = `${s.clock24 ? get('hour').padStart(2, '0') : get('hour')}:${get('minute')}${s.seconds ? ':' + get('second') : ''}`;
  $('ampm').textContent = get('dayPeriod');
  $('date').textContent = new Intl.DateTimeFormat('en-GB', DATES[s.dateStyle][1]).format(now);
}
/* ---------- search sites ---------- */
const catsNow = () => allCategories(state.search);
/** Keeps the chosen engines to ones that still exist and are shown. */
function keepEngines() {
  const s = state.settings, all = allEngines(state.search), left = s.engines.filter((k) => all[k] && !state.search.hidden.includes(k));
  s.engines = left.length ? left : ['default']; s.engine = s.engines[0];
}
function engineMenu() {
  document.querySelector('.menu')?.remove();
  const r = $('search').getBoundingClientRect(), s = state.settings;
  const cols = h('div', { class: 'cols' });
  const mark = () => el.querySelectorAll('[data-engine]').forEach((b) => b.setAttribute('aria-checked', String(state.settings.engines.includes(b.dataset.engine))));
  const choose = (k, many) => {
    const s = state.settings;
    if (!many) { s.engines = [k]; el.remove(); } else if (!s.engines.includes(k)) s.engines.push(k); else if (s.engines.length > 1) s.engines = s.engines.filter((x) => x !== k);
    s.engine = s.engines[0]; commit(); if (many) mark(); else $('q').focus();
  };
  const draw = () => {
    const all = allEngines(state.search), { hidden, folded } = state.search;
    cols.replaceChildren(...catsNow().map((g) => {
      const keys = Object.keys(all).filter((k) => all[k][3] === g && !hidden.includes(k)); if (!keys.length) return null;
      const shut = folded.includes(g), used = keys.filter((k) => state.settings.engines.includes(k)).length;
      // Picks the whole category to search at once; Ctrl adds it to what is already picked.
      const every = used === keys.length;
      const pick = (e) => {
        const s = state.settings, add = e.ctrlKey || e.metaKey;
        const next = every ? s.engines.filter((k) => !keys.includes(k)) : [...new Set([...(add ? s.engines : []), ...keys])];
        s.engines = next.length ? next : ['default']; s.engine = s.engines[0]; commit(); draw();
        cols.querySelector(`[aria-label="${CSS.escape(g)}"] .pickall`)?.focus();
      };
      return h('div', { class: 'grp', role: 'group', 'aria-label': g },
        h('div', { class: 'grphead' }, h('button', { type: 'button', class: 'fold', 'aria-expanded': String(!shut), onclick: () => {
          state.search.folded = shut ? folded.filter((x) => x !== g) : [...folded, g]; save(); draw(); cols.querySelector(`[aria-label="${CSS.escape(g)}"] .fold`)?.focus();
        } }, svg(UI.chevron), h('span', { class: 'nm', dir: 'auto' }, g), shut && h('span', { class: 'n' }, used ? `${used} of ${keys.length} on` : String(keys.length))),
          keys.length > 1 && h('button', { type: 'button', class: 'pickall', 'aria-label': `${every ? 'Clear' : 'Select all in'} ${g}`, onclick: pick }, every ? 'Clear' : 'Select all')),
        ...(shut ? [] : keys.map((k) => h('button', { role: 'menuitemcheckbox', 'data-engine': k, onclick: (e) => choose(k, e.ctrlKey || e.metaKey) },
          h('span', { class: 'chip' }, engineIcon(k)), h('span', { class: 'nm', dir: 'auto' }, all[k][0]), h('span', { class: 'tick' }, svg(UI.check))))));
    }).filter(Boolean));
    mark();
  };
  const el = h('div', { class: 'menu engines', role: 'menu', popover: 'auto' },
    h('div', { class: 'enghead' }, h('p', { class: 'hint' }, 'Hold Ctrl and click to search several at once.'),
      h('button', { type: 'button', class: 'btn', onclick: () => { el.remove(); editEngine(); } }, 'Add a site'),
      h('button', { type: 'button', class: 'btn', onclick: () => { el.remove(); engineList(); } }, 'Edit list')),
    cols);
  el.addEventListener('toggle', (e) => { if (e.newState === 'closed') el.remove(); });
  document.body.append(el); el.showPopover(); draw();
  fillLogos(() => { if (el.isConnected) draw(); });
  el.style.left = Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8)) + 'px'; el.style.top = r.bottom + 8 + 'px'; el.style.maxHeight = innerHeight - r.bottom - 20 + 'px';
}
const originOf = (url) => new URL(url.replaceAll('%s', '')).origin;
const LOGO_WAIT = 3 * 24 * 3600e3; // a site that gave no logo is left alone for three days
const logoBusy = new Set();
async function smallPicture(src) {
  const img = new Image(); img.src = src; await img.decode();
  const c = h('canvas', { width: 64, height: 64 }), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 64, 64);
  return c.toDataURL('image/png');
}
/** Fetches the logo of each shown search site that only has a letter. Does nothing until the browser has your OK. */
async function fillLogos(after, again) {
  if (!navigator.onLine || !await canDetect()) return;
  const { logoTried = {} } = await chrome.storage.local.get('logoTried'), now = Date.now();
  const all = allEngines(state.search), waiting = (url) => url !== again && now - (logoTried[url] ?? 0) < LOGO_WAIT;
  const todo = Object.keys(all).filter((k) => k !== 'default' && !ICONS[all[k][2]] && !state.search.icons[k] && !state.search.hidden.includes(k) && !logoBusy.has(all[k][1]) && !waiting(all[k][1]));
  if (!todo.length) return;
  let found = 0;
  const failed = {};
  await Promise.all(todo.map(async (k) => {
    const url = all[k][1]; logoBusy.add(url);
    try {
      const { icon } = await detect(originOf(url) + '/');
      if (!icon) { failed[url] = now; return; }
      const logo = await smallPicture(icon);
      if (allEngines(state.search)[k]?.[1] !== url) return; // removed or changed while we looked
      if (state.search.icons[k]) return; // you chose one meanwhile
      state.search.icons[k] = logo; found++;
    } catch { failed[url] = now; /* keeps its letter */ } finally { logoBusy.delete(url); }
  }));
  if (Object.keys(failed).length) await chrome.storage.local.set({ logoTried: { ...Object.fromEntries(Object.entries(logoTried).filter(([, at]) => now - at < LOGO_WAIT)), ...failed } });
  if (found) { commit(); after?.(); }
}
/** Gives any search site the logo you choose: an image link, a file, or back to its own. */
function editLogo(id, done) {
  const [name, url] = allEngines(state.search)[id];
  const err = h('p', { class: 'err', role: 'alert' }), preview = h('span', { class: 'chip big' }, engineIcon(id));
  const link = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'https://example.com/logo.png', 'aria-label': 'Image link', oninput: () => { err.textContent = ''; } });
  const finish = (message) => { d.close(); commit(); done?.(); toast(message); };
  const keep = async (picture) => { state.search.icons[id] = await smallPicture(picture); finish('Logo changed.'); };
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault();
    const u = cleanUrl(link.value);
    if (!u || !isWeb(u)) { err.textContent = 'Paste the link of a picture, starting with https.'; link.focus(); return; }
    if (!await allowDetect().catch(() => canDetect())) { err.textContent = 'The browser needs your OK before it can fetch a picture.'; return; }
    err.textContent = 'Getting the picture…';
    try { await keep(await pictureFrom(u)); } catch { err.textContent = 'That link did not give a picture. Use the address of the image itself.'; }
  } },
  h('div', { class: 'row' }, preview, h('span', { dir: 'auto' }, name)),
  h('label', { class: 'field' }, h('span', {}, 'Image link'), link), err,
  h('div', { class: 'row' },
    h('button', { type: 'button', class: 'btn', onclick: () => pickFile('image/*', async (f) => {
      try { await keep(await readPicture(f, 192, 'image/png', true)); } catch { err.textContent = 'That file could not be read as a picture.'; }
    }) }, 'Choose picture'),
    state.search.icons[id] && h('button', { type: 'button', class: 'btn', onclick: () => {
      delete state.search.icons[id]; finish('Back to the site’s own logo.'); fillLogos(done, url);
    } }, 'Use the site’s own logo')),
  h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'), h('button', { class: 'btn main' }, 'Use this link')));
  const d = dialog('', 'Change logo', form);
  link.focus();
}
/** Adds a search site, or changes one of your own. */
function editEngine(id, done) {
  const old = id && state.search.custom.find((c) => c.id === id);
  const err = h('p', { class: 'err', role: 'alert' });
  const name = h('input', { type: 'text', dir: 'auto', maxlength: 40, value: old?.name ?? '', autocomplete: 'off', placeholder: 'My favourite site' });
  const link = h('input', { type: 'text', value: old ? old.url.replaceAll('%s', TEST_WORD) : '', spellcheck: 'false', autocomplete: 'off', placeholder: `https://example.com/search?q=${TEST_WORD}`, oninput: () => { err.textContent = ''; } });
  const fresh = h('input', { type: 'text', dir: 'auto', maxlength: 40, placeholder: 'Name of the new category', 'aria-label': 'Name of the new category', autocomplete: 'off', hidden: true });
  const cat = h('select', { onchange: () => { fresh.hidden = cat.value !== ''; if (!fresh.hidden) fresh.focus(); } },
    ...catsNow().map((c) => h('option', { value: c }, c)), h('option', { value: '' }, 'New category…'));
  cat.value = old?.cat ?? 'My sites';
  const logo = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'Leave empty to use the site’s own logo', oninput: () => { err.textContent = ''; } });
  let busy = false;
  const read = () => {
    const url = templateFrom(link.value);
    if (!url) { err.textContent = link.value.trim() ? `This link doesn’t have the word “${TEST_WORD}” in it. Search the site for that word and copy the address of the results. Some sites don’t put the search in the address, and those can’t be added.` : 'Paste the link of the results page.'; link.focus(); }
    return url;
  };
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault();
    if (busy) return;
    const url = read(); if (!url) return;
    const title = name.value.trim() || hostOf(url), into = cat.value || fresh.value.trim().slice(0, 40);
    if (!into) { err.textContent = 'Give the new category a name.'; fresh.focus(); return; }
    // A logo from your link is fetched first, so a bad link can be put right before anything is saved.
    let picture = null;
    if (logo.value.trim()) {
      const u = cleanUrl(logo.value);
      if (!u || !isWeb(u)) { err.textContent = 'The logo link must be the address of a picture, starting with https.'; logo.focus(); return; }
      busy = true;
      try {
        if (!await allowDetect().catch(() => canDetect())) { err.textContent = 'The browser needs your OK before it can fetch the logo.'; return; }
        err.textContent = 'Getting the logo…';
        picture = await smallPicture(await pictureFrom(u));
      } catch { err.textContent = 'The logo link did not give a picture. Use the address of the image itself, or leave it empty.'; logo.focus(); return; }
      finally { busy = false; }
      if (!d.open) return; // closed while we were fetching
      err.textContent = '';
    }
    if (!catsNow().includes(into)) state.search.cats.push(into);
    const now = old && state.search.custom.find((c) => c.id === id);
    if (now && originOf(now.url) !== originOf(url)) delete state.search.icons[id];
    if (now) Object.assign(now, { name: title, url, cat: into });
    else state.search.custom.push({ id: 'c-' + uid(), name: title, url, cat: into });
    if (picture) state.search.icons[now ? id : state.search.custom.at(-1).id] = picture;
    state.search.folded = state.search.folded.filter((x) => x !== into);
    d.close(); commit(); done?.(); toast(old ? 'Saved.' : `Added to ${into}.`);
    // Asked here because the browser only allows the question right after a click.
    allowDetect().catch(() => false).then(() => fillLogos(done)); // fillLogos itself checks for the OK
  } },
  h('label', { class: 'field' }, h('span', {}, 'Site name'), name),
  h('ol', { class: 'steps' }, h('li', {}, 'Open the site and search for the word ', h('b', {}, TEST_WORD), '.'), h('li', {}, 'Copy the address of the results page.'), h('li', {}, 'Paste it here.')),
  h('label', { class: 'field' }, h('span', {}, 'Link of the results page'), link), err,
  h('label', { class: 'field' }, h('span', {}, 'Category'), cat), fresh,
  h('label', { class: 'field' }, h('span', {}, 'Logo image link (optional)'), logo),
  h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => { const url = read(); if (url) openUrl(searchUrl(url, 'chair'), true); } }, 'Try it'),
    h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'), h('button', { class: 'btn main' }, old ? 'Save' : 'Add site')));
  const d = dialog('', old ? 'Edit search site' : 'Add a search site', form);
  name.focus();
}
/** Which sites and categories the search menu shows, and where each one sits. */
function engineList() {
  const body = h('div', { class: 'englist' });
  const change = () => { keepEngines(); commit(); draw(); };
  const undoable = (message, act) => {
    const before = structuredClone({ search: state.search, engines: state.settings.engines });
    act(); change();
    toast(message, 'Undo', () => { state.search = before.search; state.settings.engines = before.engines; state.settings.engine = before.engines[0]; change(); });
  };
  const shown = (keys, on) => { const set = new Set(state.search.hidden); for (const k of keys) if (k !== 'default') set[on ? 'delete' : 'add'](k); state.search.hidden = [...set]; change(); };
  const newCat = h('input', { type: 'text', dir: 'auto', maxlength: 40, placeholder: 'New category', 'aria-label': 'New category', autocomplete: 'off' });
  const open = new Set(); // which categories are unfolded here
  /** Keeps the sites of one category in this order. */
  const arrange = (ids) => { state.search.order = [...state.search.order.filter((k) => !ids.includes(k)), ...ids]; change(); };
  /** A handle that drags `item` among its siblings, or moves it with the arrow keys. `done` gets their new order. */
  const grab = (name, item, done) => h('button', { type: 'button', class: 'grab', title: 'Drag to rearrange, or use the up and down arrow keys', 'aria-label': `Move ${name}`,
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); }, // on a category it must not open or close it
    onkeydown: (e) => {
      const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!step) return;
      e.preventDefault(); e.stopPropagation();
      const row = item(e.currentTarget), all = [...row.parentElement.children], i = all.indexOf(row), j = i + step;
      if (j < 0 || j >= all.length) return;
      [all[i], all[j]] = [all[j], all[i]]; done(all, row);
    },
    onpointerdown: (e) => {
      if (e.button) return;
      e.preventDefault(); e.stopPropagation();
      const row = item(e.currentTarget), rows = row.parentElement, pane = body.closest('.dlg'), stop = new AbortController(), on = { signal: stop.signal };
      row.classList.add('lifted'); document.body.classList.add('sorting');
      let y = e.clientY, frame = 0;
      const place = () => {
        const box = pane.parentElement.getBoundingClientRect(); // a long list scrolls when the pointer is near an edge
        for (const el of [pane, pane.parentElement]) if (y < box.top + 36) el.scrollTop -= 8; else if (y > box.bottom - 36) el.scrollTop += 8;
        const next = [...rows.children].find((o) => { if (o === row) return false; const r = o.getBoundingClientRect(); return y < r.top + r.height / 2; }) ?? null;
        if (row.nextElementSibling !== next) rows.insertBefore(row, next);
        frame = requestAnimationFrame(place);
      };
      const drop = (keep) => { stop.abort(); cancelAnimationFrame(frame); document.body.classList.remove('sorting'); row.classList.remove('lifted'); if (keep) done([...rows.children], row); else draw(); };
      addEventListener('pointermove', (m) => { y = m.clientY; }, on);
      addEventListener('pointerup', (m) => { y = m.clientY; cancelAnimationFrame(frame); place(); drop(true); }, on);
      addEventListener('pointercancel', () => drop(false), on); addEventListener('blur', () => drop(false), on);
      addEventListener('keydown', (k) => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); drop(false); } }, { ...on, capture: true });
      frame = requestAnimationFrame(place);
    } }, svg(UI.grip));
  const siteGrab = (k, name) => grab(name, (b) => b.closest('.eng'), (rows) => { arrange(rows.map((o) => o.dataset.row)); body.querySelector(`[data-row="${k}"] .grab`)?.focus(); });
  const catGrab = (g) => grab(g, (b) => b.closest('details'), (boxes) => {
    // Categories with nothing in them are not listed, so they keep their places after these.
    state.search.catOrder = [...new Set([...boxes.map((o) => o.dataset.cat), ...catsNow()])]; change(); body.querySelector(`[data-cat="${CSS.escape(g)}"] summary .grab`)?.focus();
  });
  function draw() {
    const all = allEngines(state.search), { hidden, cats } = state.search, top = body.closest('.dlg')?.scrollTop;
    body.replaceChildren(...catsNow().map((g) => {
      const keys = Object.keys(all).filter((k) => all[k][3] === g), own = cats.includes(g);
      if (!keys.length && !own) return null;
      const on = keys.filter((k) => !hidden.includes(k)).length;
      const whole = h('input', { type: 'checkbox', 'aria-label': `Show ${g}`, checked: on > 0 && on === keys.length, onchange: () => shown(keys, whole.checked) });
      whole.indeterminate = on > 0 && on < keys.length; // one click then ticks them all
      const box = h('details', { open: open.has(g), 'data-cat': g, ontoggle: () => { open[box.open ? 'add' : 'delete'](g); } },
        h('summary', {}, catGrab(g), h('span', { class: 'nm', dir: 'auto' }, g), h('span', { class: 'n' }, `${on} of ${keys.length} shown`)),
        h('label', { class: 'eng all' }, whole, h('span', { class: 'nm' }, 'Show this category')),
        h('div', { class: 'rows' }, keys.map((k) => {
          const move = h('select', { 'aria-label': `Category of ${all[k][0]}`, onchange: () => {
            const c = state.search.custom.find((x) => x.id === k);
            if (c) c.cat = move.value; else if (move.value === ENGINES[k][3]) delete state.search.moved[k]; else state.search.moved[k] = move.value;
            open.add(move.value); change();
          } }, ...catsNow().map((c) => h('option', { value: c, selected: c === g }, c)));
          return h('div', { class: 'eng', 'data-row': k }, siteGrab(k, all[k][0]), h('label', {}, h('input', { type: 'checkbox', checked: !hidden.includes(k), disabled: k === 'default', onchange: (e) => shown([k], e.target.checked) }), k === 'default' ? h('span', { class: 'chip' }, engineIcon(k)) : h('button', { type: 'button', class: 'chip logobtn', 'aria-label': `Change the logo of ${all[k][0]}`, title: 'Change logo', onclick: (e) => { e.preventDefault(); editLogo(k, draw); } }, engineIcon(k)), h('span', { class: 'nm', dir: 'auto' }, all[k][0])),
            k !== 'default' && move,
            k.startsWith('c-') && h('button', { type: 'button', class: 'x', 'aria-label': `Edit ${all[k][0]}`, title: 'Edit', onclick: () => editEngine(k, draw) }, svg(UI.pen)),
            k.startsWith('c-') && h('button', { type: 'button', class: 'x', 'aria-label': `Remove ${all[k][0]}`, title: 'Remove', onclick: () => undoable(`Removed ${all[k][0]}.`, () => { state.search.custom = state.search.custom.filter((c) => c.id !== k); state.search.hidden = state.search.hidden.filter((x) => x !== k); }) }, svg(UI.close)));
        })),
        own && h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => undoable(`Removed the category ${g}.`, () => {
          // Its sites go back where they came from; your own go to "My sites".
          const search = state.search;
          search.cats = search.cats.filter((c) => c !== g); search.folded = search.folded.filter((c) => c !== g);
          search.catOrder = search.catOrder.filter((c) => c !== g);
          for (const c of search.custom) if (c.cat === g) c.cat = 'My sites';
          for (const [k, c] of Object.entries(search.moved)) if (c === g) delete search.moved[k];
        }) }, 'Remove category')));
      return box;
    }).filter(Boolean));
    if (top) body.closest('.dlg').scrollTop = top;
  }
  const d = dialog('englistbox', 'Search sites',
    h('p', { class: 'note' }, 'Untick what you don’t use. Open a category to pick single sites, drag categories and sites into your order, or move them to another category. Click a logo to change it.'),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn main', onclick: () => editEngine(null, draw) }, 'Add a site')),
    h('form', { class: 'row', onsubmit: (e) => {
      e.preventDefault(); const c = newCat.value.trim().slice(0, 40); if (!c) return newCat.focus();
      if (!catsNow().includes(c)) state.search.cats.push(c);
      newCat.value = ''; open.add(c); change();
    } }, newCat, h('button', { class: 'btn' }, 'Add category')),
    body);
  d.redraw = draw; draw(); fillLogos(draw);
  // Without your OK nothing is fetched; this is where to give it.
  canDetect().then((yes) => { if (!yes) body.before(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: async (e) => {
    const row = e.currentTarget.parentElement;
    if (await allowDetect().catch(() => false)) { row.remove(); fillLogos(draw); }
  } }, 'Get site logos'), h('span', { class: 'note' }, 'Your browser will ask you to allow this once.'))); });
}
function engineIcon(k) {
  const [name, , slug] = allEngines(state.search)[k], i = ICONS[slug], logo = state.search.icons[k];
  if (logo) return h('img', { class: 'logo', src: logo, alt: '', draggable: 'false' });
  const el = i ? svg(i[2]) : k === 'default' ? svg(UI.globe, true) : h('span', { class: 'el' }, name[0]);
  el.style.color = i ? i[1] : '#44546a';
  return el;
}
function searchIn(k, text, where) { // where: 'here', 'tab' or 'background'
  if (k === 'default') { chrome.search.query({ text, disposition: where === 'here' ? 'CURRENT_TAB' : 'NEW_TAB' }); return; }
  openUrl(searchUrl(allEngines(state.search)[k][1], text), where !== 'here', where === 'background');
}
// Looks like an address, but no site can end this way, so it is searched for: node.js, part.stl.
const FILE_NAME = /^[^/:?#]+\.(js|jsx|ts|tsx|json|css|html?|php|cpp|txt|pdf|docx?|xlsx?|pptx?|csv|png|jpe?g|gif|svg|webp|psd|stl|obj|fbx|blend|step|stp|dxf|dwg|gcode|3mf|glb|gltf|exe|dll|msi|apk|rar|7z|mp[34]|wav)$/i;
$('search').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('q').value.trim(), { engines, newTab } = state.settings;
  if (!text) return;
  const url = FILE_NAME.test(text) ? null : cleanUrl(text);
  if (url) openUrl(url, newTab);
  else if (engines.length === 1) searchIn(engines[0], text, newTab ? 'tab' : 'here');
  else { [...engines].sort((a) => (a === 'default' ? -1 : 1)).forEach((k) => searchIn(k, text, k === 'default' ? 'tab' : 'background')); $('q').select(); }
});
$('engine').addEventListener('click', engineMenu);
$('go').append(svg(UI.search)); $('add').append(svg(UI.plus)); $('settings').append(svg(UI.sliders, true));
$('add').addEventListener('click', () => editLink());
$('weather').addEventListener('click', () => { openSettings(); const g = [...document.querySelectorAll('dialog details')].find((x) => x.firstChild.textContent === 'Weather'); g.open = true; g.scrollIntoView({ block: 'nearest' }); g.querySelector('input[type=text]').focus(); });
for (const side of ['left', 'right']) { $('side-' + side).append(svg(UI.panel, true)); $('side-' + side).addEventListener('click', () => toggleSide(side)); }
resizable('left'); resizable('right');
$('settings').addEventListener('click', openSettings);
$('viewport').addEventListener('contextmenu', (e) => { if (e.target.closest('.tile')) return; e.preventDefault(); menu(e.clientX, e.clientY, [['Add a shortcut', () => editLink()], ['Settings', openSettings]]); });
let wheelAt = 0;
$('viewport').addEventListener('wheel', (e) => {
  const p = $('track').children[page], dy = e.deltaY || e.deltaX;
  if (e.ctrlKey || Math.abs(dy) < 8) return;
  if (!e.deltaX && (dy > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 2 : p.scrollTop > 1)) { wheelAt = Date.now(); return; }
  if (Date.now() - wheelAt < Math.max(450, state.settings.animSpeed)) return;
  wheelAt = Date.now(); goTo(page + Math.sign(dy));
}, { passive: true });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drag?.live) { e.preventDefault(); endDrag(false); return; }
  if (document.querySelector('dialog[open]') || e.target.closest('input,textarea,.menu') || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === '/') { e.preventDefault(); $('q').focus(); }
  else if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(page + 1);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(page - 1);
});
addEventListener('resize', () => state && !drag && render());

/* ---------- start ---------- */
chrome.storage.onChanged.addListener((c, area) => {
  if (area !== 'local' || !state) return;
  if (c.gtasks) {
    tasksLink = c.gtasks.newValue ?? null;
    document.querySelector('dialog.side')?.drawTasks?.();
    if (!!c.gtasks.oldValue?.on !== !!tasksLink?.on) syncPanels();
  }
  if (c.wallpaper) wallpaper = c.wallpaper.newValue ?? null;
  if (c.googleAt || c.googleError || c.google) document.querySelector('dialog.side')?.drawGoogle?.();
  if (c.googleError) googleTrouble(c.googleError.newValue);
  if (c.state?.newValue && c.state.newValue._w !== TAB) { endDrag(false); state = sanitize(c.state.newValue); }
  else if (!c.wallpaper) return;
  render(); refreshFolder(); syncPanels();
  document.querySelectorAll('dialog[open]').forEach((d) => d.redraw?.());
});
if (await restartIfNewer()) await new Promise(() => {}); // this page is replaced in a moment
const stored = await chrome.storage.local.get(['state', 'wallpaper']);
wallpaper = stored.wallpaper ?? null;
state = stored.state ? sanitize(stored.state) : defaults();
tasksLink = await tasks.link();
if (!stored.state) save();
render();
$('home').hidden = false;
playIntro(state.settings.openAnim);
setInterval(tick, 1000);
// A notification about a task opens this page with the list showing.
if (location.hash === '#tasks') { history.replaceState(null, '', location.pathname); if (!isOpen('todo')) openTodo(); }
// Google Tasks is checked when a page opens or comes back into view, and once a minute while it is showing.
const askSync = () => { if (tasksLink?.on && !document.hidden) chrome.runtime.sendMessage({ type: 'tasks-sync' }).catch(() => {}); };
// Using the new tab is a sign the reminder was noticed, so its sound stops.
const hush = () => chrome.runtime.sendMessage({ type: 'sound-stop' }).catch(() => {});
hush(); addEventListener('pointerdown', hush, true); addEventListener('keydown', hush, true); addEventListener('visibilitychange', () => !document.hidden && hush());
askSync(); setInterval(askSync, 60e3); addEventListener('visibilitychange', askSync);
if (!stored.state) startTour(h);
justUpdated().then((from) => {
  if (!from) return;
  const news = NEWS.filter((n) => newer(n.version, from));
  if (news.length) showNews(news); else toast(`Updated to version ${chrome.runtime.getManifest().version}.`);
});
setInterval(() => state && !document.hidden && drawWeather(), 60e3);
addEventListener('visibilitychange', () => state && !document.hidden && drawWeather());
// A change made just before a tab closed may not have been backed up yet.
const { changedAt = 0, backupAt = 0, googleError } = await chrome.storage.local.get(['changedAt', 'backupAt', 'googleError']);
if (changedAt > backupAt) queueBackup();
if (await google.account()) { googleTrouble(googleError); chrome.runtime.sendMessage({ type: 'drive-backup' }).catch(() => {}); }
