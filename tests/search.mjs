// The search sites: the built-in ones, adding your own, categories, folding and hiding.
import { chromium } from 'playwright'; import fs from 'fs'; import os from 'os'; import path from 'path';
import { ENGINES, CATEGORIES, allEngines, templateFrom, searchUrl, sanitize, defaults } from '../extension/model.js';
const ext = path.resolve('../extension'), dir = fs.mkdtempSync(os.tmpdir() + '/s-');
const ctx = await chromium.launchPersistentContext(dir, { executablePath: process.env.CH, headless: true, viewport: { width: 1440, height: 860 }, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); };
const errs = [];

// the rules
ok('every site has an https address and a known category', Object.entries(ENGINES).every(([k, e]) => k === 'default' || (e[1].startsWith('https://') && CATEGORIES.includes(e[3]))));
ok('a results link becomes a search address', templateFrom('https://example.com/find?q=marsa&p=1') === 'https://example.com/find?q=%s&p=1' && templateFrom('example.com/s/Marsa') === 'https://example.com/s/%s');
ok('the word in the site name is left alone', templateFrom('https://marsa.com/?q=marsa') === 'https://marsa.com/?q=%s');
ok('links without the word, or unsafe ones, are refused', [templateFrom('https://example.com/search'), templateFrom('javascript:alert("marsa")'), templateFrom('https://marsa.com/'), templateFrom('file:///marsa')].every((x) => x === null));
ok('the words go in their place', searchUrl('https://a.com/%s?x=1', 'a b&$') === 'https://a.com/a%20b%26%24?x=1' && searchUrl('https://a.com/?q=', 'a b') === 'https://a.com/?q=a%20b');
const bad = sanitize({ ...defaults(), settings: { engine: 'c-1', engines: ['c-1', 'c-evil', 'google'] }, search: { cats: ['Mine', 'Mine', 'Web'], custom: [{ id: 'c-1', name: 'Good', url: 'https://g.com/%s', cat: 'Mine' }, { id: 'c-evil', name: 'Bad', url: 'javascript:alert(%s)' }, { id: '__proto__', name: 'x', url: 'https://x.com/%s' }], moved: { google: 'Mine', nothing: 'Mine' }, hidden: ['default', 'bing', 'zzz'] } });
ok('a backup is cleaned', bad.search.custom.length === 1 && bad.search.cats.join() === 'Mine' && JSON.stringify(bad.search.moved) === '{"google":"Mine"}' && bad.search.hidden.join() === 'bing' && bad.settings.engines.join() === 'c-1,google', JSON.stringify([bad.search, bad.settings.engines]));
ok('older setups get an empty list', JSON.stringify(sanitize({ settings: { engine: 'google' } }).search) === JSON.stringify(defaults().search));

await ctx.route(/^https:\/\//, (r) => r.fulfill({ body: 'stub', contentType: 'text/html' }));
ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker');
const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const open = async () => { await p.goto('chrome://newtab'); await p.waitForSelector('.tile'); await p.waitForTimeout(300); if (await p.locator('.tour[open]').count()) await p.keyboard.press('Escape'); await p.waitForTimeout(700); };
await open();
const S = async () => { await p.waitForTimeout(150); return p.evaluate(async () => (await chrome.storage.local.get('state')).state); };
const menu = async () => { await p.click('#engine'); await p.waitForSelector('.menu.engines [data-engine]'); };
const in_ = (cat) => p.$$eval(`.menu.engines [aria-label="${cat}"] [data-engine]`, (l) => l.map((x) => x.dataset.engine));

await menu(); ok('the new categories are in the menu', (await in_('3D models')).includes('sketchfab') && (await in_('Graphics and photos')).includes('freepik') && (await in_('Fonts and icons')).length === 5);
await p.screenshot({ path: 'shots/v-sites.png' });
// folding
{
  const chosen = async () => (await S()).settings.engines, all = await in_('3D models'), btn = '.menu [aria-label="3D models"] .pickall';
  await p.click(btn); ok('a whole category can be selected at once', (await chosen()).join() === all.join() && await p.locator('.menu.engines').isVisible() && await p.$$eval('.menu [aria-label="3D models"] [aria-checked=true]', (l) => l.length) === all.length, (await chosen()).join());
  await p.screenshot({ path: 'shots/v-pickall.png' });
  await p.click('.menu [aria-label="Fonts and icons"] .pickall', { modifiers: ['Control'] }); ok('Ctrl adds another category', (await chosen()).length > all.length && (await chosen())[0] === all[0]);
  await p.click('.menu [aria-label="Fonts and icons"] .pickall'); ok('Clear removes just that category', (await chosen()).join() === all.join());
  await p.click(btn); ok('clearing the last one goes back to the web', (await chosen()).join() === 'default');
}
await p.click('.menu [aria-label="3D models"] .fold'); ok('a category folds', (await in_('3D models')).length === 0 && await p.locator('.menu.engines').isVisible());
await p.keyboard.press('Escape'); await menu(); ok('and stays folded', (await in_('3D models')).length === 0);
await p.click('.menu [aria-label="3D models"] .fold'); ok('and opens again', (await in_('3D models')).length === 12);

// adding your own
await p.click('.enghead >> text=Add a site');
const field = (n) => p.locator('dialog label.field', { hasText: n }).locator('input, select');
await field('Site name').fill('My Models'); await field('Link of the results').fill('https://models.test/search'); await p.click('dialog .btn.main');
ok('a link without the word is explained', (await p.locator('dialog .err').textContent()).includes('marsa'));
await field('Link of the results').fill('https://models.test/search?q=marsa'); await field('Category').selectOption(''); await p.fill('dialog [aria-label="Name of the new category"]', 'مواقعي');
await p.screenshot({ path: 'shots/v-addsite.png' });
const [tried] = await Promise.all([ctx.waitForEvent('page'), p.click('dialog >> text=Try it')]); await tried.waitForURL(/chair/); ok('Try it searches the site', tried.url() === 'https://models.test/search?q=chair', tried.url()); await tried.close(); await p.bringToFront();
await p.click('dialog .btn.main'); let st = await S(); const mine = st.search.custom[0];
ok('saved in a new category', mine?.url === 'https://models.test/search?q=%s' && mine.cat === 'مواقعي' && st.search.cats[0] === 'مواقعي', JSON.stringify(st.search));
await menu(); ok('shown in the menu', (await in_('مواقعي')).join() === mine.id);
await p.click(`[data-engine="${mine.id}"]`); await p.fill('#q', 'red chair'); await p.keyboard.press('Enter'); await p.waitForURL(/models\.test/); ok('searching goes there', p.url() === 'https://models.test/search?q=red%20chair', p.url());
await open(); ok('the choice is kept', (await p.getAttribute('#engine', 'title')).includes('My Models'));

// the list
await menu(); await p.click('.enghead >> text=Edit list'); await p.waitForSelector('.englist details');
const cat = (n) => p.locator(`.englist details[data-cat="${n}"]`);
await cat('Ask AI').locator('summary').click(); await cat('Ask AI').locator('[data-row=claude] input').uncheck();
ok('one site can be hidden', (await S()).search.hidden.join() === 'claude'); ok('the category stays open', await cat('Ask AI').getAttribute('open') !== null);
await cat('Places and shopping').locator('summary').click(); await cat('Places and shopping').locator('[aria-label="Show Places and shopping"]').click();
ok('a whole category can be hidden', (await S()).search.hidden.length === 5);
await cat('3D models').locator('summary').click(); await cat('3D models').locator('[data-row=sketchfab] select').selectOption('مواقعي');
ok('a built-in site can be moved', (await S()).search.moved.sketchfab === 'مواقعي');
await p.screenshot({ path: 'shots/v-sitelist.png' });
// arranging
const rows = () => cat('3D models').locator('[data-row]').evaluateAll((l) => l.map((x) => x.dataset.row));
const dragRow = async (from, to) => { const a = await cat('3D models').locator(`[data-row=${from}] .grab`).boundingBox(), b = await cat('3D models').locator(`[data-row=${to}]`).boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + 5, b.y + 4, { steps: 12 }); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(200); };
await cat('3D models').locator('[data-row=thingiverse]').scrollIntoViewIfNeeded(); await dragRow('thangs', 'thingiverse');
ok('a favorite can be dragged to the top', (await rows())[0] === 'thangs' && (await S()).search.order[0] === 'thangs', (await rows()).join());
await cat('3D models').locator('[data-row=printables] .grab').focus(); await p.keyboard.press('ArrowUp');
ok('arrow keys move it too', (await rows()).slice(0, 3).join() === 'thangs,printables,thingiverse' && await p.evaluate(() => document.activeElement.closest('[data-row]')?.dataset.row) === 'printables', (await rows()).join());
await p.screenshot({ path: 'shots/v-arrange.png' });
const groups = () => p.$$eval('.englist details', (l) => l.map((x) => x.dataset.cat));
await cat('3D models').locator('summary').scrollIntoViewIfNeeded();
{ const a = await cat('3D models').locator('summary .grab').boundingBox(), b = await cat('Web').locator('summary').boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + 5, b.y + 3, { steps: 14 }); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(250); }
ok('a category can be dragged to the top', (await groups())[0] === '3D models' && (await S()).search.catOrder[0] === '3D models', (await groups()).join());
await cat('Ask AI').locator('summary .grab').focus(); const was = (await groups()).indexOf('Ask AI'), shut = await cat('Ask AI').getAttribute('open'); await p.keyboard.press('ArrowUp');
ok('arrow keys move a category too', (await groups()).indexOf('Ask AI') === was - 1 && await p.evaluate(() => document.activeElement.closest('details')?.dataset.cat) === 'Ask AI', (await groups()).join());
await cat('Ask AI').locator('summary .grab').click(); ok('the handle does not open or close it', (await cat('Ask AI').getAttribute('open')) === shut);
await p.fill('.englistbox [aria-label="New category"]', 'Printing'); await p.click('.englistbox >> text=Add category'); ok('a category can be added here', (await S()).search.cats.join() === 'مواقعي,Printing');
await cat('مواقعي').locator('summary').click().catch(() => {}); if (await cat('مواقعي').getAttribute('open') === null) await cat('مواقعي').locator('summary').click();
await cat('مواقعي').locator('[aria-label="Edit My Models"]').click(); await field('Site name').fill('Renamed'); await p.locator('dialog:not(.englistbox) .btn.main').click(); ok('your own site can be edited', (await S()).search.custom[0].name === 'Renamed');
await cat('مواقعي').locator('[data-row=' + mine.id + '] input').uncheck(); st = await S(); ok('hiding the chosen site falls back to the browser', st.settings.engine === 'default' && st.settings.engines.join() === 'default');
await cat('مواقعي').locator('text=Remove category').click(); st = await S(); ok('removing a category keeps the sites', st.search.custom[0].cat === 'My sites' && !st.search.moved.sketchfab && st.search.cats.join() === 'Printing', JSON.stringify(st.search));
await p.click('.toast button'); st = await S(); ok('and can be undone', st.search.cats.includes('مواقعي') && st.search.custom[0].cat === 'مواقعي');
if (await cat('مواقعي').getAttribute('open') === null) await cat('مواقعي').locator('summary').click();
await cat('مواقعي').locator('[aria-label="Remove Renamed"]').click(); ok('your own site can be removed', (await S()).search.custom.length === 0);
await p.keyboard.press('Escape'); await menu(); ok('the menu lists categories in your order', (await p.$$eval('.menu.engines .grp', (l) => l.map((x) => x.getAttribute('aria-label'))))[0] === '3D models'); ok('the menu uses your order', (await in_('3D models')).slice(0, 2).join() === 'thangs,printables', (await in_('3D models')).join()); ok('hidden sites are not in the menu', !(await in_('Ask AI')).includes('claude') && await p.locator('.menu [aria-label="Places and shopping"]').count() === 0);
await p.keyboard.press('Escape');
await p.setViewportSize({ width: 390, height: 700 }); await menu(); ok('fits a narrow window', await p.$eval('.menu.engines', (m) => m.getBoundingClientRect().right <= innerWidth && m.scrollWidth <= m.clientWidth + 1)); await p.screenshot({ path: 'shots/v-sites-narrow.png' }); await p.click('.enghead >> text=Edit list'); await p.screenshot({ path: 'shots/v-sitelist-narrow.png' });

// logos, with the copy that already has permission to read sites
{
  const ext2 = path.resolve('.granted'), dir2 = fs.mkdtempSync(os.tmpdir() + '/l-');
  const c = await chromium.launchPersistentContext(dir2, { executablePath: process.env.CH, headless: true, viewport: { width: 1440, height: 860 }, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext2}`, `--load-extension=${ext2}`] });
  const asked = [];
  await c.route(/^https?:/, (r) => {
    const u = new URL(r.request().url()); asked.push(u.href);
    if (u.hostname !== 'models.test' && u.hostname !== 'polyhaven.com') return r.abort();
    if (u.pathname === '/mine.svg') return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#c22"/></svg>' });
    const head = { 'access-control-allow-origin': '*' };
    if (u.pathname === '/logo.svg') return r.fulfill({ headers: head, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#0a8"/><circle cx="64" cy="64" r="36" fill="#fff"/></svg>' });
    return r.fulfill({ headers: head, contentType: 'text/html', body: '<title>Models</title><link rel="icon" type="image/svg+xml" href="/logo.svg">' });
  });
  const q = await c.newPage(); q.on('pageerror', (x) => errs.push(x.message)); await q.goto('chrome://newtab/'); await q.waitForSelector('#engine');
  const state = () => q.evaluate(async () => (await chrome.storage.local.get('state')).state);
  await q.keyboard.press('Escape'); await q.click('#engine'); await q.click('.enghead >> text=Add a site');
  await q.getByLabel('Site name').fill('My Models'); await q.getByLabel('Link of the results').fill('https://models.test/search?q=marsa'); await q.click('dialog .btn.main');
  for (let n = 0; n < 40 && !Object.keys((await state())?.search?.icons ?? {}).some((k) => k.startsWith('c-')); n++) await q.waitForTimeout(200);
  let st = await state(); const id = st.search.custom[0]?.id;
  ok('the logo of an added site is detected', st.search.icons[id]?.startsWith('data:image/png') && st.search.icons[id].length < 20000, JSON.stringify(Object.keys(st.search.icons)));
  ok('it survives a backup and restore', sanitize(st).search.icons[id] === st.search.icons[id]);
  ok('unsafe pictures in a backup are dropped', !Object.keys(sanitize({ ...st, search: { ...st.search, icons: { [id]: 'https://x.com/a.png', nothing: st.search.icons[id] } } }).search.icons).length);
  await q.click('#engine'); await q.waitForSelector(`[data-engine="${id}"] img.logo`);
  await q.waitForSelector('[data-engine="polyhaven"] img.logo', { timeout: 8000 }).catch(() => {});
  ok('a built-in site with only a letter gets its logo too', await q.locator('[data-engine="polyhaven"] img.logo').count() === 1);
  ok('sites that already have a logo are not contacted', !asked.some((u) => /sketchfab|google\.com|youtube/.test(u)), asked.join(' '));
  await q.click(`[data-engine="${id}"]`); ok('the search box shows the logo', await q.locator('#engine img.logo').count() === 1);
  await q.click('#engine'); await q.screenshot({ path: 'shots/v-logos.png' });
  // choosing a logo by link
  await q.keyboard.press('Escape'); await q.click('#engine'); await q.click('.enghead >> text=Edit list');
  const open = async (cat) => { const d = q.locator(`.englist details[data-cat="${cat}"]`); if (await d.getAttribute('open') === null) await d.locator('summary').click(); };
  const logoOf = async (k) => (await state()).search.icons[k];
  const until = async (fn) => { for (let n = 0; n < 40 && !await fn(); n++) await q.waitForTimeout(150); };
  await open('Web'); await q.click('[aria-label="Change the logo of Google"]');
  await q.getByLabel('Image link').fill('nonsense'); await q.click('text=Use this link'); ok('a bad link is refused', /starting with https/.test(await q.locator('dialog .err').last().textContent()));
  await q.getByLabel('Image link').fill('https://models.test/'); await q.click('text=Use this link'); await until(async () => /did not give a picture/.test(await q.locator('dialog .err').last().textContent()));
  ok('a page that is not a picture is refused', !await logoOf('google') && /did not give a picture/.test(await q.locator('dialog .err').last().textContent()));
  await q.getByLabel('Image link').fill('https://models.test/mine.svg'); await q.click('text=Use this link'); await until(() => logoOf('google'));
  ok('a built-in site takes the logo from your link', (await logoOf('google'))?.startsWith('data:image/png') && await q.locator('[data-row=google] img.logo').count() === 1);
  await q.screenshot({ path: 'shots/v-logo-list.png' });
  await q.click('[aria-label="Change the logo of Google"]'); await q.screenshot({ path: 'shots/v-logo-dialog.png' }); await q.click('text=Use the site’s own logo'); await until(async () => !await logoOf('google'));
  ok('its own logo can be put back', !await logoOf('google') && await q.locator('[data-row=google] img.logo').count() === 0 && await q.locator('[data-row=google] .chip svg').count() === 1);
  // a logo link in the add and edit window
  await q.click('.englistbox >> text=Add a site');
  await q.getByLabel('Site name').fill('Red Site'); await q.getByLabel('Link of the results').fill('https://models.test/find?q=marsa');
  await q.getByLabel('Logo image link').fill('https://models.test/'); await q.click('dialog >> text=Add site'); await until(async () => /did not give a picture/.test(await q.locator('dialog .err').last().textContent()));
  ok('a bad logo link keeps the window open and saves nothing', (await state()).search.custom.length === 1);
  await q.getByLabel('Logo image link').fill('https://models.test/mine.svg'); await q.screenshot({ path: 'shots/v-logo-add.png' }); await q.click('dialog >> text=Add site'); await until(async () => (await state()).search.custom.length === 2);
  st = await state(); const red = st.search.custom[1], first = st.search.icons[id];
  ok('a new site takes the logo from the link', st.search.icons[red?.id]?.startsWith('data:image/png') && st.search.icons[red.id] !== first);
  await open('My sites'); await q.click('[aria-label="Edit My Models"]'); await q.getByLabel('Logo image link').fill('https://models.test/mine.svg'); await q.click('dialog >> text=Save'); await until(async () => await logoOf(id) !== first);
  ok('and so does an edited one', await logoOf(id) === (await state()).search.icons[red.id]);
  await c.close(); fs.rmSync(dir2, { recursive: true, force: true });
}
ok('no errors', !errs.length, errs.join('\n'));
await ctx.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
