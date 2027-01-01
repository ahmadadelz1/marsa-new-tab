// Moving icons every way there is: on a page, inside a folder, in and out of folders and between pages.
import { chromium } from 'playwright'; import fs from 'fs'; import os from 'os'; import path from 'path';
const ext = path.resolve('../extension'), dir = fs.mkdtempSync(os.tmpdir() + '/d-');
const ctx = await chromium.launchPersistentContext(dir, { executablePath: process.env.CH, headless: true, viewport: { width: 1440, height: 860 }, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); };
const errs = [];
const sw = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker');
const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto('chrome://newtab');
if (await p.locator('.tour[open]').count()) await p.keyboard.press('Escape');
const id = p.url();
const link = (n) => ({ id: n, type: 'link', name: n, url: `https://${n}.test/`, icon: null, color: null, text: null });
const folder = (n, items) => ({ id: n, type: 'folder', name: n, items: [...items].map(link) });
const seed = async (pages) => {
  await p.evaluate(async (pages) => { const { state } = await chrome.storage.local.get('state'); await chrome.storage.local.set({ state: { ...state, pages, _w: 'test' } }); }, pages);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  await p.reload(); await p.waitForTimeout(900);
};
const base = () => [[folder('F', 'abcdefghij'), link('x'), link('y'), link('z'), folder('G', 'mn')], [link('q'), link('r')]];
const stored = async () => { await p.waitForTimeout(150); return p.evaluate(async () => (await chrome.storage.local.get('state')).state.pages.map((pg) => pg.map((i) => (i.items ? `${i.name}[${i.items.map((x) => x.name).join('')}]` : i.name)).join(' ')).join(' | ')); };
const tile = (n) => p.locator(`dialog.folderbox .tile[data-id="${n}"], .page.current .tile[data-id="${n}"]`).last();
const centre = async (n) => { const b = await tile(n).locator('.face').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b.width]; };
/** Drags `from` to a point beside, or on, `to`. */
const drag = async (from, to, side = 0, { drop = true, hold = 0 } = {}) => {
  const [x, y] = await centre(from), [tx, ty, w] = typeof to === 'string' ? await centre(to) : [...to, 72];
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(tx + side * w * 0.42, ty, { steps: 14 });
  if (hold) await p.waitForTimeout(hold);
  if (drop) { await p.mouse.up(); await p.waitForTimeout(250); }
};
const openF = async (n = 'F') => { await p.locator(`.page.current .tile[data-id="${n}"]`).click(); await p.waitForSelector('dialog.folderbox[open] .tile'); await p.waitForTimeout(400); };
const shown = () => p.$$eval('dialog.folderbox[open] .tile .label', (l) => l.map((x) => x.textContent).join(''));
const at0 = async (name, want) => { const got = await stored(); ok(name, got === want, got); };
const PAGE2 = ' | q r';

// inside a folder
await seed(base()); await openF();
await drag('a', 'c', 1); await at0('folder: move forward', 'F[bcadefghij] x y z G[mn]' + PAGE2);
ok('folder: stays open and shows the new order', (await shown()) === 'bcadefghij', await shown());
await drag('e', 'b', -1); await at0('folder: move back', 'F[ebcadfghij] x y z G[mn]' + PAGE2);
await drag('e', 'j', 1); await at0('folder: move to the end', 'F[bcadfghije] x y z G[mn]' + PAGE2);
await drag('e', 'b', -1); await at0('folder: move to the start', 'F[ebcadfghij] x y z G[mn]' + PAGE2);
await drag('a', 'f', 0); await at0('folder: dropping onto an icon moves beside it, no folder in a folder', 'F[ebcdafghij] x y z G[mn]' + PAGE2);
await drag('b', 'i', 1); await at0('folder: move to the second row', 'F[ecdafghibj] x y z G[mn]' + PAGE2);
await drag('c', 'f', 0, { drop: false }); await p.keyboard.press('Escape'); await p.mouse.up();
await at0('folder: Escape cancels the move', 'F[ecdafghibj] x y z G[mn]' + PAGE2);
ok('folder: nothing left behind', await p.locator('.ghost, .dragging, .before, .after').count() === 0);
await p.keyboard.press('Escape'); await p.waitForTimeout(400);
ok('folder: order is kept after reopening', await openF().then(shown) === 'ecdafghibj', await shown());

// out of a folder
await seed(base()); await openF(); 
await drag('a', [40 + 200, 700]); const out = await stored();
ok('out of a folder onto the page', out.includes('F[bcdefghij] ') && out.split(' | ')[0].split(' ').includes('a'), out);
ok('the folder window closed', await p.locator('dialog.folderbox').count() === 0);
await seed(base()); await openF('G'); await drag('m', [120, 700]); const two = await stored();
ok('a folder of two keeps the other one', two.includes('G[n]') && two.split(' | ')[0].split(' ').includes('m'), two);

// on a page
await seed(base()); await drag('x', 'z', 1); await at0('page: move forward', 'F[abcdefghij] y z x G[mn]' + PAGE2);
await drag('x', 'y', -1); await at0('page: move back', 'F[abcdefghij] x y z G[mn]' + PAGE2);
await drag('y', 'G', 0); await at0('page: drop onto a folder adds to it', 'F[abcdefghij] x z G[mny]' + PAGE2);
await drag('x', 'z', 0); await at0('page: drop onto an icon makes a folder', 'F[abcdefghij] Folder[zx] G[mny]' + PAGE2);
await seed(base()); await drag('F', 'y', 0); await at0('page: a folder never goes inside another item', 'x F[abcdefghij] y z G[mn]' + PAGE2);
await drag('F', 'G', 0); const fg = await stored(); ok('page: a folder never goes inside a folder', fg.includes('F[abcdefghij]') && fg.includes('G[mn]'), fg);
await seed(base()); ok('a click still opens after a drag', await openF().then(shown) === 'abcdefghij');
await p.keyboard.press('Escape'); await p.waitForTimeout(400);

// between pages
await seed(base()); await drag('x', [1425, 500], 0, { drop: false, hold: 1000 }); await drag_end('r');
async function drag_end(n) { const [tx, ty, w] = await centre(n); await p.mouse.move(tx + w * 0.42, ty, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(250); }
await at0('to the next page', 'F[abcdefghij] y z G[mn] | q r x');
await drag('x', [15, 500], 0, { drop: false, hold: 1000 }); await drag_end('y');
await at0('and back to the previous page', 'F[abcdefghij] y x z G[mn]' + PAGE2);
await seed(base()); await openF(); await drag('a', [120, 700], 0, { drop: false }); await p.mouse.move(1425, 500, { steps: 8 }); await p.waitForTimeout(850); await drag_end('r');
await at0('from a folder straight to another page', 'F[bcdefghij] x y z G[mn] | q r a');

// a change arriving from elsewhere while an icon is held
await seed(base()); await openF(); await drag('a', 'c', 1, { drop: false });
await p.evaluate(async () => { const { state } = await chrome.storage.local.get('state'); state.pages[1].push({ id: 's', type: 'link', name: 's', url: 'https://s.test/', icon: null, color: null, text: null }); await chrome.storage.local.set({ state: { ...state, _w: 'other' } }); });
await p.waitForTimeout(400); await p.mouse.up();
await at0('a change from elsewhere during a drag is not overwritten', 'F[abcdefghij] x y z G[mn] | q r s');
ok('and the drag is over', await p.locator('.ghost').count() === 0);

// the folder's menu
await seed(base()); await openF();
const item = async (n, label) => { await tile(n).click({ button: 'right' }); await p.click(`.menu button:text-is("${label}")`); await p.waitForTimeout(250); };
await item('c', 'Take out of folder'); await at0('menu: take out of folder', 'F[abdefghij] c x y z G[mn]' + PAGE2);
await item('d', 'Remove'); await at0('menu: remove inside a folder', 'F[abefghij] c x y z G[mn]' + PAGE2);
await p.click('.toast button'); await at0('menu: undo', 'F[abdefghij] c x y z G[mn]' + PAGE2);
ok('menu: the open folder shows it again', (await shown()) === 'abdefghij', await shown());
await item('b', 'Edit'); await p.locator('dialog:not(.folderbox) label.field input').nth(1).fill('B2'); await p.click('dialog:not(.folderbox) .btn.main'); await p.waitForTimeout(250);
ok('menu: edit inside a folder updates it', (await shown()) === 'aB2defghij', await shown());
await p.keyboard.press('Escape'); await p.waitForTimeout(400);
await item('x', 'Move to next page'); ok('menu: move to next page', (await stored()).split(' | ')[1] === 'q r x', await stored());
await item('x', 'Move to previous page'); ok('menu: move to previous page', (await stored()).split(' | ')[0].endsWith('x'), await stored());
await seed(base()); await openF('G'); await item('m', 'Remove'); await item('n', 'Remove');
ok('removing the last icon closes the folder', await p.locator('dialog.folderbox').count() === 0 && !(await stored()).includes('G['), await stored());

// a full page
const many = (from, n) => Array.from({ length: n }, (_, i) => link(from + i));
await seed([many('a', 24), many('b', 24)]);
await item('a0', 'Move to next page'); let pg = (await stored()).split(' | ').map((x) => x.split(' '));
ok('menu: an icon sent to a full next page lands on it', pg[1].includes('a0') && pg.every((x) => x.length <= 24), JSON.stringify(pg));
await seed([many('a', 24), many('b', 24)]); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
await item('b5', 'Move to previous page'); pg = (await stored()).split(' | ').map((x) => x.split(' '));
ok('menu: an icon sent to a full previous page lands on it', pg[0].includes('b5') && pg.every((x) => x.length <= 24), JSON.stringify(pg));
await seed([[link('only')], [link('q')], [link('r')]]);
await item('only', 'Move to next page'); ok('menu: the view follows the icon when its old page disappears', await p.locator('.page.current .tile[data-id="only"]').count() === 1, await stored());

// renaming a folder, however it is closed
const rename = async (name, how) => { await openF(); await p.locator('.folderdlg .title').fill(name); await how(); await p.waitForTimeout(450); ok(`folder name is kept (${name})`, (await stored()).startsWith(name + '['), await stored()); };
await seed(base()); await rename('One', () => p.mouse.click(20, 800));
await rename('Two', () => p.keyboard.press('Escape'));
await rename('Three', () => p.click('dialog.folderbox .x'));
await openF(); await p.locator('.folderdlg .title').fill('Four'); await p.reload(); await p.waitForTimeout(900);

// folder colors
await seed(base());
const color = () => p.evaluate(async () => (await chrome.storage.local.get('state')).state.pages[0][0].color ?? null);
const bg = (sel) => p.$eval(sel, (el) => getComputedStyle(el).backgroundColor);
const plain = await bg('.page.current .tile[data-id="F"] .face');
const pick = async () => { await tile('F').click({ button: 'right' }); await p.click('.menu >> text=Color'); await p.waitForTimeout(400); };
const done = async () => { await p.click('dialog.colorbox >> text=Done'); await p.waitForTimeout(500); };
const folders = () => p.locator('dialog.folderbox[open]').count(), face = () => bg('.page.current .tile[data-id="F"] .face');
await pick(); const untinted = await bg('dialog.folderbox');
ok('the folder opens behind the choices', await folders() === 1);
ok('there are more colors to pick', await p.locator('dialog .swatches .sw').count() === 25);
await p.click('dialog [aria-label="Color 4"]'); await p.waitForTimeout(250); await p.screenshot({ path: 'shots/v-color-pick.png' });
ok('picking shows the color behind without saving it', await color() === null && await face() === 'rgb(63, 125, 78)' && await bg('dialog.folderbox') !== untinted && await p.locator('dialog.colorbox[open]').count() === 1, await color());
await p.click('dialog.colorbox >> text=Cancel'); await p.waitForTimeout(500);
ok('Cancel puts the old look back', await color() === null && await face() === plain && await folders() === 0);
await pick(); await p.click('dialog [aria-label="Color 4"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
ok('so does Esc', await color() === null && await face() === plain && await folders() === 0);
await pick(); await p.click('dialog [aria-label="Color 4"]'); await done();
ok('Done saves it', await color() === '#3f7d4e' && await face() === 'rgb(63, 125, 78)' && await folders() === 0, await color());
await openF(); await p.click('dialog.folderbox .colorbtn'); await p.click('dialog [aria-label="No color"]'); await done();
ok('it can be removed from inside the folder, which stays open', await color() === null && await bg('dialog.folderbox') === untinted && await folders() === 1, await bg('dialog.folderbox'));
await p.click('dialog.folderbox .colorbtn'); await p.click('dialog [aria-label="Color 6"]'); await done(); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(900);
ok('the color stays after a reload', await color() === '#2f6db3' && await face() === 'rgb(47, 109, 179)');
ok('a folder without one looks as before', await bg('.page.current .tile[data-id="G"] .face') === plain);
// the color wheel
await pick(); await p.click('dialog >> text=Color wheel'); const disc = await p.locator('.wheel .disc').boundingBox();
const mid = [disc.x + disc.width / 2, disc.y + disc.height / 2], hex = () => p.inputValue('.wheel .hex');
await p.mouse.move(...mid); await p.mouse.down(); await p.mouse.move(mid[0] + disc.width / 2 + 20, mid[1], { steps: 8 }); await p.mouse.up();
const code = await hex(), [r, g, b] = [1, 3, 5].map((i) => parseInt(code.slice(i, i + 2), 16));
ok('the edge to the right is pure red at that brightness', r > 150 && g < 8 && b < 8, await hex());
ok('the wheel only previews too', await color() === '#2f6db3' && await face() === `rgb(${r}, ${g}, ${b})`, await face());
await p.locator('.wheel [aria-label="Brightness"]').fill('100'); ok('brightness changes it', await hex() === '#ff0000', await hex());
await p.locator('.wheel .disc').focus(); await p.keyboard.press('ArrowRight'); ok('arrow keys move around the wheel', await hex() === '#ff1100', await hex());
await p.fill('.wheel .hex', '12ab9f'); await p.keyboard.press('Enter');
ok('an exact color code can be typed', await face() === 'rgb(18, 171, 159)', await face());
await p.click('dialog [aria-label="Color 4"]'); ok('a swatch moves the wheel with it', await hex() === '#3f7d4e');
await p.fill('.wheel .hex', '12ab9f'); await p.screenshot({ path: 'shots/v-wheel.png' }); await done();
ok('Done saves the wheel color', await color() === '#12ab9f', await color());

ok('no errors', !errs.length, errs.join('\n'));
await ctx.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
