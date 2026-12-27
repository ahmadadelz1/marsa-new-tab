// Adding icons from an Infinity New Tab backup. The files here are made up in that format.
import { chromium } from 'playwright'; import path from 'path'; import fs from 'fs'; import os from 'os';
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); };
const ext = path.resolve('../extension'), errs = [], sent = [];
const c = await chromium.launchPersistentContext(fs.mkdtempSync(os.tmpdir() + '/p-'), { executablePath: process.env.CH, headless: true, viewport: { width: 1440, height: 860 }, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
c.on('request', (r) => /^http/.test(r.url()) && sent.push(r.url()));
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto('chrome://newtab'); await p.waitForSelector('dialog.tour'); await p.keyboard.press('Escape'); await p.waitForSelector('dialog.tour', { state: 'detached' });
const png = 'data:image/png;base64,' + fs.readFileSync(ext + '/icons/16.png').toString('base64');
const web = (name, target, more = {}) => ({ id: 's' + name, uuid: 'u' + name, type: 'web', name, target, bgType: 'image', bgImage: 'https://icons.invalid/x.png', bgColor: 'transparent', bgText: '', ...more });
const v2 = { version: 'v2', backupType: 'local', data: { todo: { todoList: [] }, site: { sites: [
  [web('YouTube', 'https://www.youtube.com/'), web('Work\u200e', 'work.example.com', { bgType: 'color', bgColor: 'rgb(10, 20, 30)', bgText: 'WK', bgImage: '' }), web('Mine', 'https://mine.example.com/', { bgImage: png }),
    { id: 'f', name: 'Study', children: [web('Wikipedia', 'https://www.wikipedia.org/'), web('Gmail', 'infinity://gmail'), web('Bad', 'javascript:alert(1)')] }],
  [web('Notes', 'infinity://notes', { type: 'app' }), web('Weather', 'infinity://weather', { type: 'app' }), web('GitHub', 'https://github.com/')]] } } };
const old = { version: 10, settings: {}, searches: {}, otherData: {}, icons: [[{ name: 'Reddit', url: 'https://www.reddit.com/', src: 'https://icons.invalid/r.png', iconType: 'official', bgColor: 'transparent' }, { name: 'One', url: 'https://one.example.com/', showText: 'ON', customType: 'text', src: '', bgColor: '#aabbcc', _v2: { folderId: 'a' } }, { name: 'Two', url: 'https://two.example.com/', showText: 'TW', src: '', bgColor: '#aabbcc', _v2: { folderId: 'a' } }]] };
const state = () => p.evaluate(async () => (await chrome.storage.local.get('state')).state);
const names = (s) => s.pages.map((g) => g.map((i) => (i.items ? `${i.name}(${i.items.map((x) => x.name)})` : i.name)).join()).join('|');
const load = async (data, name = 'infinityBackup-2026-1-1.infinity', button = 'Add icons from Infinity') => {
  await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => { d.open = true; }));
  const [f] = await Promise.all([p.waitForEvent('filechooser'), p.click(`text=${button}`)]);
  await f.setFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) });
};
const before = names(await state());
await load(v2); await p.waitForSelector('text=This backup has 7 icons'); await p.screenshot({ path: 'shots/infinity.png' });
ok('counts what is new', /4 of them are new/.test(await p.textContent('dialog:last-of-type')), await p.textContent('dialog:last-of-type'));
ok('names what is left out', /Bad, Weather/.test(await p.textContent('dialog:last-of-type')));
await p.click('text=Add 4 icons'); await p.waitForSelector('.toast'); await p.waitForTimeout(450); let s = await state();
ok('adds only new icons, on new pages', names(s) === before + '|Work,Mine,Study(Wikipedia)|GitHub', names(s));
ok('letters, color and picture are kept', s.pages[1][0].text === 'WK' && s.pages[1][0].color === '#0a141e' && s.pages[1][0].icon === 'letter' && s.pages[1][1].icon === png && s.pages[1][0].url === 'https://work.example.com/', JSON.stringify(s.pages[1][0]));
ok('shows the new page', await p.locator('.page.current .tile', { hasText: 'Work' }).count() === 1); await p.screenshot({ path: 'shots/infinity-added.png' });
await p.click('.toast >> text=Undo'); await p.waitForTimeout(100); ok('undo', names(await state()) === before, names(await state()));
await load(v2, 'x.json', 'Restore backup'); await p.click('text=Replace my icons'); await p.waitForTimeout(450); s = await state();
ok('restore also reads it, and replace works', names(s) === 'YouTube,Work,Mine,Study(Wikipedia,Gmail)|Notes,GitHub', names(s));
await load(v2); await p.waitForSelector('text=You already have all of them'); ok('nothing to add twice', await p.locator('dialog button', { hasText: /^Add \d/ }).count() === 0); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(80);
await load(old); await p.click('text=Add 3 icons'); await p.waitForTimeout(450); s = await state(); ok('reads the older format', names(s).endsWith('|Reddit,Folder(One,Two)') && s.pages.at(-1)[1].items[0].color === '#aabbcc', names(s));
const keep = names(await state()); await load('{"hello":1}'); await p.waitForSelector('text=That is not a backup file'); await p.keyboard.press('Escape'); await p.waitForTimeout(80);
await load('not json'); await p.waitForTimeout(150); ok('other files change nothing', names(await state()) === keep);
ok('nothing was downloaded', !sent.length, sent.join()); ok('no errors', !errs.length, errs.join('\n')); await c.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
