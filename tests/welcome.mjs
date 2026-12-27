// The tour for new users, and the list of new features after an update.
import { chromium } from 'playwright'; import path from 'path'; import fs from 'fs'; import os from 'os';
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); };
const ext = path.resolve('../extension'), errs = [];
const c = await chromium.launchPersistentContext(fs.mkdtempSync(os.tmpdir() + '/p-'), { executablePath: process.env.CH, headless: true, viewport: { width: 1440, height: 860 }, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
const open = async () => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await p.goto('chrome://newtab'); await p.waitForSelector('.tile'); await p.waitForTimeout(250); return p; };
const inside = (p) => p.evaluate(() => { const r = document.querySelector('.tourcard').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
const clear = (p) => p.evaluate(() => { const a = document.querySelector('.tourcard').getBoundingClientRect(), b = document.querySelector('.spot').getBoundingClientRect(); return !b.width || a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom; });
let p = await open(); const seen = []; let fits = true, apart = true;
ok('tour opens for a new user', await p.locator('dialog.tour').count() === 1);
for (let i = 0; i < 6; i++) {
  await p.waitForTimeout(330); seen.push(await p.textContent('.tourcard h2')); fits &&= await inside(p); apart &&= await clear(p);
  await p.screenshot({ path: `shots/tour-${i + 1}.png` }); await p.click('.tourcard .main');
}
ok('six steps', new Set(seen).size === 6, seen.join()); ok('each card is on screen', fits); ok('no card covers what it points at', apart);
await p.waitForTimeout(80); ok('tour ends', await p.locator('dialog.tour').count() === 0);
await p.close(); p = await open(); ok('tour is not shown again, and no news on a first install', await p.locator('dialog').count() === 0);
await p.click('#settings'); await p.click('summary >> text=Help'); await p.click('text=Take the tour'); await p.waitForSelector('dialog.tour');
ok('settings closes for the tour', await p.locator('dialog.side').count() === 0);
await p.setViewportSize({ width: 480, height: 640 }); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(330); ok('fits a small window', await inside(p)); await p.click('.tourcard >> text=Skip');
await p.setViewportSize({ width: 1440, height: 860 });
await p.evaluate(() => chrome.storage.local.set({ seen: '2.5.0' })); await p.close(); p = await open();
const news = await p.locator('.news h3').allTextContents(); ok('news lists only newer versions', news.includes('Version 2.7.0') && news.includes('Version 2.6.0') && !news.includes('Version 2.5.0'), news.join());
await p.screenshot({ path: 'shots/news.png' }); await p.click('text=Got it'); await p.close(); p = await open(); ok('news is shown once', await p.locator('dialog').count() === 0);
await p.click('#settings'); await p.click('summary >> text=Help'); await p.screenshot({ path: 'shots/help.png' }); await p.locator('.side button', { hasText: 'What’s new' }).click(); ok('news can be read again', await p.locator('.news h3').count() >= 4);
ok('no errors', !errs.length, errs.join('\n')); await c.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
