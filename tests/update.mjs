// A copy loaded from a folder should restart itself when the files there become newer.
import { chromium } from 'playwright'; import path from 'path'; import fs from 'fs'; import os from 'os';
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); };
const ext = fs.mkdtempSync(os.tmpdir() + '/ext-'); fs.cpSync(path.resolve('../extension'), ext, { recursive: true });
const c = await chromium.launchPersistentContext(fs.mkdtempSync(os.tmpdir() + '/p-'), { executablePath: process.env.CH, headless: true, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
const d = await c.newPage(); await d.goto('chrome://extensions'); await d.evaluate(() => chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true })); await d.close();
const open = async () => { const p = await c.newPage(); await p.goto('chrome://newtab').catch(() => {}); return p; };
const version = (p) => p.evaluate(() => globalThis.chrome?.runtime?.getManifest?.().version).catch(() => null);
const setVersion = (v) => { const f = ext + '/manifest.json', m = JSON.parse(fs.readFileSync(f)); const old = m.version; m.version = v; fs.writeFileSync(f, JSON.stringify(m)); return old; };
const until = async (test) => { for (let i = 0; i < 50; i++) { if (await test()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
const ours = async () => (await Promise.all(c.pages().map(version))).filter((v) => v === '99.0.0').length;
const a = await open(); await a.waitForSelector('dialog.tour'); await a.keyboard.press('Escape'); ok('first run shows no update message', await a.locator('.toast').count() === 0);
await a.evaluate(async () => { const { state } = await chrome.storage.local.get('state'); state.notes = 'keep me'; state._w = 'x'; await chrome.storage.local.set({ state }); });
const real = setVersion('99.0.0'); const b = await open();
ok('both open tabs come back on the new version', await until(async () => await ours() === 2), JSON.stringify(c.pages().map((p) => p.url())));
ok('says it was updated', await until(async () => (await Promise.all([a, b].map((p) => p.locator('.toast', { hasText: 'Updated to version 99.0.0' }).count()))).some(Boolean)));
ok('data is kept', await b.evaluate(() => chrome.storage.local.get('state').then((r) => r.state.notes)) === 'keep me');
setVersion(real); const e = await open(); await e.waitForSelector('.tile'); ok('older files do not cause a restart', await version(e) === '99.0.0');
await c.close(); fs.rmSync(ext, { recursive: true, force: true }); console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
