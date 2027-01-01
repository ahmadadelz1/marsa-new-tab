// Bugs found in a review, kept here so they don't come back.
import { chromium } from 'playwright'; import fs from 'fs'; import os from 'os'; import path from 'path';
const ext = path.resolve('.granted'), dir = fs.mkdtempSync(os.tmpdir() + '/r-');
const c = await chromium.launchPersistentContext(dir, { executablePath: process.env.CH, headless: true, viewport: { width: 1440, height: 860 }, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
let fails = 0; const ok = (n, v, x = '') => { if (!v) fails++; console.log(v ? 'PASS' : 'FAIL', n, v ? '' : x); };
const asked = [], errs = []; await c.route(/^https?:/, (r) => { asked.push(r.request().url()); r.abort(); });
const sw = c.serviceWorkers()[0] ?? await c.waitForEvent('serviceworker'), id = new URL(sw.url()).host;
const open = async (hash = '') => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(`chrome-extension://${id}/newtab.html${hash}`); await p.waitForTimeout(900); if (await p.locator('.tour[open]').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); } return p; };
const st = (p) => p.evaluate(async () => (await chrome.storage.local.get('state')).state);
const windows = (p) => p.locator('dialog[open]').count();
const change = (p, fn) => p.evaluate(fn).then(() => p.waitForTimeout(300));
const p = await open();

await p.click('#engine'); await p.click('.enghead >> text=Edit list');
await p.click('.englist details[data-cat="Learn"] summary .nm'); await p.click('[data-row=wikipedia] input[type=checkbox]');
const whole = p.locator('[aria-label="Show Learn"]');
ok('a partly shown group looks partly ticked', await whole.evaluate((x) => x.indeterminate) && (await st(p)).search.hidden.length === 1);
await whole.click(); await p.waitForTimeout(200); ok('one click then shows all of it', (await st(p)).search.hidden.length === 0, String((await st(p)).search.hidden));
await whole.click(); await p.waitForTimeout(200); ok('and another hides all of it', (await st(p)).search.hidden.length === 6, String((await st(p)).search.hidden));
await p.keyboard.press('Escape'); await p.waitForTimeout(200);

const selectOut = async (box) => { await p.mouse.move(box.x + 60, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(20, 830, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400); };
await p.click('#add'); const address = p.locator('dialog input').first(); await address.fill('example.com/long/address'); await selectOut(await address.boundingBox());
ok('selecting text past the edge keeps the window open', await windows(p) === 1 && await address.inputValue() === 'example.com/long/address');
await p.mouse.click(15, 840); await p.waitForTimeout(300); ok('a click beside it still closes it', await windows(p) === 0);
await p.locator('.page.current .tile', { hasText: 'Google tools' }).click(); await p.waitForTimeout(400); await selectOut(await p.locator('.folderdlg .title').boundingBox());
ok('the same in a folder', await windows(p) === 1); await p.mouse.click(15, 840); await p.waitForTimeout(500); ok('and a click beside a folder closes it', await windows(p) === 0);

for (const [w, site] of [['node.js', false], ['part.stl', false], ['example.com', true], ['example.com/app.js', true], ['https://node.js/', true]]) {
  const q = await open(); asked.length = 0; await q.fill('#q', w); await q.keyboard.press('Enter'); await q.waitForTimeout(700);
  ok(`${w} ${site ? 'opens as an address' : 'is searched for'}`, asked.some((u) => new URL(u).host === new URL(site && w.includes(':') ? w : `https://${w}`).host) === site, asked.join(' ')); await q.close();
}

await change(p, async () => { const { state } = await chrome.storage.local.get('state'); Object.assign(state.settings, { sidebar: true, todoClosed: true, notesClosed: false }); state.todo = ['a', 'b'].map((t) => ({ id: t, text: t, done: t === 'a', notes: '', due: null, remind: null, parent: null })); await chrome.storage.local.set({ state: { ...state, _w: 'x' } }); });
const n = await open('#tasks'); ok('a notification shows the tasks even when only notes are open', await n.locator('.newtask:visible').count() === 1);
await n.click('text=Clear finished'); await n.locator('.newtask:visible').fill('c'); await n.keyboard.press('Enter'); await n.click('.toast >> text=Undo'); await n.waitForTimeout(300);
ok('undoing a clear keeps a task added since', (await st(n)).todo.map((t) => t.text).sort().join('') === 'abc', JSON.stringify((await st(n)).todo.map((t) => t.text))); await n.close();

const tabs = []; for (let i = 0; i < 2; i++) { const q = await open(); asked.length = 0; await q.click('#engine'); await q.waitForTimeout(2500); tabs.push(asked.length); await q.close(); }
ok('sites that gave no logo are not asked again in the next tab', tabs[1] === 0, tabs.join());

await change(p, async () => { const { state } = await chrome.storage.local.get('state'); await chrome.storage.local.set({ big: 'x'.repeat(14e6), state }); });
ok('more than 10 MB can be saved', await p.evaluate(async () => (await chrome.storage.local.get('big')).big?.length) === 14e6);
ok('no errors', !errs.length, errs.join('\n'));
await c.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
