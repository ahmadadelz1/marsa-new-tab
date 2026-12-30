// Google Tasks sync and reminders, against a stand-in for Google that keeps its lists in memory.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
const { chromium } = await import('playwright');
import path from 'path'; import fs from 'fs'; import os from 'os';
let fails = 0; const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); }; const errs = [];
const g = { lists: [{ id: 'other', title: 'My Tasks' }], tasks: { other: [{ id: 'keep', title: 'Someone else', status: 'needsAction' }] }, n: 0, writes: [], down: false };
const view = (id) => g.tasks[id].map((t) => ({ ...t, position: String(g.tasks[id].filter((x) => (x.parent ?? '') === (t.parent ?? '')).indexOf(t)).padStart(5, '0') }));
async function google(route) {
  const q = route.request(), u = new URL(q.url()), m = q.method(), body = q.postData() ? JSON.parse(q.postData()) : {};
  const J = (json, status = 200) => route.fulfill({ status, json, headers: { 'access-control-allow-origin': '*' } });
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  if (u.pathname.endsWith('/userinfo')) return J({ email: 'test@example.com' });
  if (g.down) return J({}, 500);
  if (m !== 'GET') g.writes.push(`${m} ${u.pathname}${u.search}`);
  const p = u.pathname.replace('/tasks/v1', '').split('/').filter(Boolean);
  if (p[0] === 'users') { if (m === 'GET') return J({ items: g.lists }); const l = { id: 'L' + ++g.n, title: body.title }; g.lists.push(l); g.tasks[l.id] = []; return J(l); }
  const list = g.tasks[p[1]]; if (!list) return J({}, 404);
  const place = (t) => { // position: after `previous`, or first among its siblings
    const prev = u.searchParams.get('previous'), parent = u.searchParams.get('parent') ?? undefined; t.parent = parent;
    const at = prev ? list.findIndex((x) => x.id === prev) + 1 : list.findIndex((x) => x.parent === parent);
    list.splice(at < 0 ? list.length : at, 0, t);
  };
  if (!p[3]) {
    if (m === 'GET') return J({ items: view(p[1]) });
    const t = { id: 'g' + ++g.n, ...body }; place(t); return J(t);
  }
  const i = list.findIndex((x) => x.id === p[3]); if (i < 0) return J({}, 404);
  if (m === 'DELETE') { list.splice(i, 1); return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }); }
  if (p[4] === 'move') { const [t] = list.splice(i, 1); place(t); return J(t); }
  for (const [k, v] of Object.entries(body)) if (v === null) delete list[i][k]; else list[i][k] = v;
  return J(list[i]);
}
const ext = path.resolve(process.env.EXT ?? '.granted');
const c = await chromium.launchPersistentContext(fs.mkdtempSync(os.tmpdir() + '/t-'), { executablePath: process.env.CH, headless: true, viewport: { width: 1440, height: 860 }, args: ['--headless=new', '--no-sandbox', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`] });
await c.route(/googleapis\.com/, google);
await c.addInitScript(() => { if (globalThis.chrome?.identity) chrome.identity.launchWebAuthFlow = async ({ url }) => { const q = new URL(url).searchParams; window.__scope = q.get('scope'); return `https://x.chromiumapp.org/#access_token=T&expires_in=3600&state=${q.get('state')}&scope=${encodeURIComponent(q.get('scope'))}`; }; });
const p = await c.newPage();
p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('chrome://newtab'); await p.waitForSelector('.tile'); await p.waitForTimeout(300);
if (await p.locator('dialog.tour').count()) await p.keyboard.press('Escape');
const state = () => p.evaluate(() => chrome.storage.local.get('state').then((r) => r.state));
const names = () => state().then((s) => s.todo.map((t) => (t.parent ? '>' : '') + t.text).join(','));
const remote = () => { const all = view(g.lists.find((l) => l.title === '⚓New Tab Tasks').id); return all.filter((t) => !t.parent).flatMap((t) => [t.title, ...all.filter((x) => x.parent === t.id).map((x) => '>' + x.title)]).join(','); };
const sync = () => p.evaluate(() => chrome.runtime.sendMessage({ type: 'tasks-sync' }));
const until = async (f) => { for (let i = 0; i < 60; i++) { if (await f()) return true; await p.waitForTimeout(100); } return false; };

// add tasks the ordinary way, before connecting
await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true)));
await p.locator('.opt', { hasText: 'Show beside the page' }).locator('input').check(); await p.keyboard.press('Escape');
const box = p.locator('.dock textarea.newtask');
for (const t of ['Milk', 'مهمة طويلة '.repeat(8).trim()]) { await box.fill(t); await box.press('Enter'); }
const row = (n) => p.locator('.dock .todo li', { has: p.locator(`.text:has-text("${n}")`) });

// details: due date, reminder, subtask
await row('Milk').locator('.more').click(); await p.waitForTimeout(400);
const more = row('Milk').locator('.taskmore');
await more.locator('textarea.tasknotes').fill('two litres');
await more.locator('input[type=date]').fill('2030-05-04');
ok('due date saved and shown', (await state()).todo[0].due === '2030-05-04' && /4 May/.test(await row('Milk').locator('.chip').textContent()));
await more.locator('select').selectOption('at'); await more.locator('input[type=datetime-local]').fill('2030-05-03T18:30');
ok('reminder time saved and shown', (await state()).todo[0].remind === '2030-05-03T18:30' && /18:30/.test(await row('Milk').locator('.chip').textContent()), await row('Milk').locator('.chip').textContent());
await more.locator('textarea.subtask').fill('Skimmed'); await more.locator('textarea.subtask').press('Enter');
await more.locator('textarea.subtask').fill('Full fat'); await more.locator('textarea.subtask').press('Enter');
ok('subtasks sit under their task', (await names()).startsWith('Milk,>Skimmed,>Full fat,'), await names());
ok('the next subtask can be typed at once', await p.evaluate(() => document.activeElement.classList.contains('subtask')));
await p.screenshot({ path: 'shots/v-task.png' });
const preview = row('Milk').first().locator('.preview');
const sizes = () => preview.evaluate((x) => ({ small: parseFloat(getComputedStyle(x).fontSize) < parseFloat(getComputedStyle(x.parentElement).fontSize), under: x.getBoundingClientRect().top >= x.previousElementSibling.getBoundingClientRect().bottom - 1, h: x.clientHeight }));
ok('details show under the task, smaller', await preview.isVisible() && await preview.textContent() === 'two litres' && (await sizes()).small && (await sizes()).under, JSON.stringify(await sizes()));
await more.locator('textarea.tasknotes').fill('سطر أول\nسطر تاني\n' + 'تفاصيل طويلة '.repeat(60)); await more.locator('input[type=date]').focus();
ok('long details stop at four lines', (await sizes()).h < 80 && (await preview.textContent()).startsWith('سطر أول'), JSON.stringify(await sizes()));
await p.screenshot({ path: 'shots/v-preview.png' });
await more.locator('textarea.tasknotes').fill(''); await more.locator('input[type=date]').focus();
ok('no details, nothing shown', !await preview.isVisible());
await more.locator('textarea.tasknotes').fill('two litres'); await more.locator('input[type=date]').focus();
ok('nothing in the details is cut off', await more.evaluate((el) => [el, ...el.querySelectorAll('*')].every((x) => x.getBoundingClientRect().right <= el.closest('.todo').getBoundingClientRect().right + 1)));
await row('Milk').locator('.more').click(); await p.waitForTimeout(400);
ok('details close', await p.locator('.dock .taskmore').count() === 0);

// the arrow slides details open and shut
const arrow = row('Milk').locator('.more');
await arrow.click(); await p.waitForTimeout(400);
ok('the arrow opens the details and points up', await arrow.getAttribute('aria-expanded') === 'true' && await arrow.locator('svg').evaluate((e) => getComputedStyle(e).transform) !== 'none' && await row('Milk').locator('.taskmore').evaluate((e) => e.offsetHeight > 100));
await arrow.click(); await p.waitForTimeout(80);
ok('it slides shut', await p.locator('.dock .taskmore').evaluate((e) => e.offsetHeight > 0 && e.getAnimations().length > 0).catch(() => false));
await p.waitForTimeout(400);
ok('and is gone, arrow pointing down', await p.locator('.dock .taskmore').count() === 0 && await arrow.getAttribute('aria-expanded') === 'false');

// connect
ok('nothing is sent to Google before connecting', g.writes.length === 0);
await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true)));
await p.getByRole('button', { name: 'Connect Google Tasks' }).click();
ok('creates its own list and uploads', await until(() => g.lists.some((l) => l.title === '⚓New Tab Tasks') && remote().split(',').length === 4));
ok('asks only for Tasks and the email', await p.evaluate(() => window.__scope) === 'https://www.googleapis.com/auth/tasks https://www.googleapis.com/auth/userinfo.email');
ok('same order and subtasks in Google', remote() === await names(), remote());
const gl = () => g.tasks[g.lists.find((l) => l.title === '⚓New Tab Tasks').id];
ok('due date and details reach Google, reminder does not', gl()[0].due === '2030-05-04T00:00:00.000Z' && gl()[0].notes === 'two litres' && !JSON.stringify(gl()).includes('18:30'));
ok('settings say connected', await until(async () => /Connected to the list .*test@example\.com.*Last synced/.test(await p.locator('dialog.side').textContent())));
await p.screenshot({ path: 'shots/v-tasks-set.png' }); await p.keyboard.press('Escape');
ok('title is fixed and the pen is gone', await p.locator('.dock input.title').first().inputValue() === '⚓📝To-Do' && !await p.locator('.dock [aria-label="Rename To-do"]').isVisible());
let n = g.writes.length; await sync();
ok('an unchanged list writes nothing', g.writes.length === n, g.writes.slice(n).join());

// the sync button beside the title
const syncNow = p.locator('.dock .syncnow');
ok('a sync icon sits beside the title', await syncNow.isVisible() && (await syncNow.textContent()).trim() === '' && await p.evaluate(() => { const t = document.querySelector('.dock .syncnow').previousElementSibling.getBoundingClientRect(), b = document.querySelector('.dock .syncnow').getBoundingClientRect(); return b.left - t.right < 16; }));
await p.screenshot({ path: 'shots/v-sync.png' });
ok('the close button stays at the edge', await p.evaluate(() => { const b = document.querySelector('.dock .syncnow'), head = b.parentElement, x = head.lastElementChild; return head.getBoundingClientRect().right - x.getBoundingClientRect().right < 2; }));
gl().push({ id: 'now', title: 'Pressed for', status: 'needsAction' });
await syncNow.click();
ok('it spins while syncing', await p.evaluate(() => document.querySelector('.dock .syncnow').classList.contains('busy')));
ok('then shows a tick', await until(() => p.evaluate(() => document.querySelector('.dock .syncnow').classList.contains('done'))));
ok('and has fetched the new task', (await names()).includes('Pressed for'));
ok('then the arrows return', await until(() => p.evaluate(() => !document.querySelector('.dock .syncnow').matches('.busy, .done'))));
gl().splice(gl().findIndex((t) => t.id === 'now'), 1); await sync();

// changes made in Google arrive here
gl().push({ id: 'phone', title: 'From phone', status: 'needsAction', due: '2030-06-01T00:00:00.000Z' });
gl().find((t) => t.title === 'Skimmed').status = 'completed';
gl()[0].title = 'Oat milk';
await sync();
ok('new, renamed and ticked tasks arrive', await until(async () => /^Oat milk,>Skimmed,>Full fat,.*From phone$/.test(await names())) && (await state()).todo[1].done, await names());
ok('the screen updates', await until(async () => await row('From phone').count() === 1));
ok('the reminder stays with the renamed task', (await state()).todo[0].remind === '2030-05-03T18:30');

// changes made here go to Google, without pressing anything
await box.fill('Added here'); await box.press('Enter');
ok('a new task is uploaded by itself', await until(() => gl().some((t) => t.title === 'Added here')));
await row('Oat milk').locator('input[type=checkbox]').check();
ok('ticking a task ticks its subtasks in Google', await until(() => gl().filter((t) => t.status === 'completed').length === 3));
await row('From phone').locator('button[aria-label^=Remove]').click();
ok('deleting here deletes there', await until(() => !gl().some((t) => t.title === 'From phone')));
await row('Added here').locator('.grab').press('ArrowUp'); await row('Added here').locator('.grab').press('ArrowUp');
ok('reordering reaches Google', await until(async () => remote() === await names() && remote().startsWith('Added here,')), `${remote()} | ${await names()}`);
gl().splice(gl().findIndex((t) => t.title === 'Added here'), 1); await sync();
ok('deleting in Google deletes here', await until(async () => !(await names()).includes('Added here')));

// Google down: nothing is lost
g.down = true; await box.fill('While offline'); await box.press('Enter'); await sync();
ok('a failed sync keeps every task', (await names()).includes('While offline') && (await names()).includes('Oat milk'));
g.down = false; await sync();
ok('and catches up', await until(() => gl().some((t) => t.title === 'While offline')));

// restoring an old backup never deletes from Google
const before = gl().length;
const backup = JSON.stringify({ app: 'marsa-new-tab', state: { ...(await state()), todo: [{ id: 'old', text: 'Old task', done: false }] } });
await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true)));
const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.getByRole('button', { name: 'Restore backup' }).click()]);
await chooser.setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
ok('restore merges instead of deleting', await until(async () => gl().length === before + 1 && (await names()).includes('Old task') && (await names()).includes('Oat milk')), `${remote()} | ${await names()}`);
ok('other Google lists are untouched', g.tasks.other.length === 1 && !g.writes.some((w) => w.includes('/lists/other')));

// reminders
const soon = new Date(Date.now() + 2000); const two = (x) => String(x).padStart(2, '0');
await p.evaluate(async (when) => { const { state } = await chrome.storage.local.get('state'); state.todo.push({ id: 'r1', text: 'Ring me', done: false, notes: '', due: null, remind: when, parent: null }, { id: 'r2', text: 'Long gone', done: false, notes: '', due: '2020-01-01', remind: null, parent: null }); await chrome.storage.local.set({ state: { ...state, _w: 'test' } }); },
  `${soon.getFullYear()}-${two(soon.getMonth() + 1)}-${two(soon.getDate())}T${two(soon.getHours())}:${two(soon.getMinutes())}`);
const shown = () => p.evaluate(() => chrome.notifications.getAll().then((a) => Object.keys(a)));
ok('a reminder notifies', await until(async () => (await shown()).some((k) => k.startsWith('task:r1:'))), String(await shown()));
const note = () => p.evaluate(() => chrome.notifications.getAll().then(() => 0));
const worker = c.serviceWorkers()[0];
ok('a sound page plays it', await until(() => c.serviceWorkers()[0].evaluate(() => chrome.offscreen.hasDocument())));
await worker.evaluate(() => { globalThis.__made = []; const real = chrome.notifications.create.bind(chrome.notifications); chrome.notifications.create = (id, o) => { __made.push(o); return real(id, o); }; });
const ringOnce = async (id, settings) => { await p.evaluate(async ([id, settings]) => { const { state } = await chrome.storage.local.get('state'); Object.assign(state.settings, settings); const d = new Date(Date.now() - 60e3), two = (x) => String(x).padStart(2, '0'); state.todo.push({ id, text: id, done: false, notes: '', due: null, remind: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`, parent: null }); await chrome.storage.local.set({ state: { ...state, _w: 'test' } }); }, [id, settings]); await until(async () => (await shown()).some((k) => k.startsWith(`task:${id}:`))); return worker.evaluate(() => __made.at(-1)); };
let made = await ringOnce('r3', { remindSound: 'bell' });
ok('the notification stays until dismissed, without a second sound', made.requireInteraction === true && made.silent === true, JSON.stringify(made));
made = await ringOnce('r4', { remindSound: 'system' });
ok('the computer’s sound can be chosen instead', made.silent === false);
ok('the notification has two snooze buttons', JSON.stringify(made.buttons) === JSON.stringify([{ title: 'Snooze 10 min' }, { title: 'Snooze 1 hour' }]), JSON.stringify(made.buttons));
const press = (id, button) => worker.evaluate(async ([id, button]) => { const key = Object.keys(await chrome.notifications.getAll()).find((k) => k.startsWith(`task:${id}:`)); chrome.notifications.onButtonClicked.dispatch(key, button); }, [id, button]);
const remindOf = (id) => state().then((s) => new Date(s.todo.find((t) => t.id === id).remind).getTime() - Date.now());
await press('r3', 0);
ok('snooze moves the reminder 10 minutes on', await until(async () => { const d = await remindOf('r3'); return d > 9.9 * 60e3 && d <= 11 * 60e3; }), String(await remindOf('r3')));
ok('and closes the notification', await until(async () => !(await shown()).some((k) => k.startsWith('task:r3:'))));
ok('with an alarm set to ring again', await until(() => worker.evaluate(() => chrome.alarms.get('remind').then((a) => !!a))));
await press('r4', 1);
ok('or 1 hour', await until(async () => { const d = await remindOf('r4'); return d > 59.9 * 60e3 && d <= 61 * 60e3; }), String(await remindOf('r4')));
// a repeating sound stops
const ringing = () => worker.evaluate(() => chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).then(() => p.evaluate(() => chrome.runtime.sendMessage({ type: 'sound-state' }).catch(() => null)));
await ringOnce('s1', { remindSound: 'chime', remindRepeat: true });
ok('a repeating sound keeps going', await until(ringing) && (await p.waitForTimeout(6000), await ringing()) === true);
await worker.evaluate(async () => { for (const k of Object.keys(await chrome.notifications.getAll())) if (k.startsWith('task:s1:')) await chrome.notifications.clear(k); });
ok('and stops when the notification is closed', await until(async () => await ringing() === false));
await ringOnce('s2', {}); await until(ringing);
await worker.evaluate(async () => { // the computer closed it without saying so, and the task was ticked
  const { state } = await chrome.storage.local.get('state'); state.todo.find((t) => t.id === 's2').done = true; await chrome.storage.local.set({ state: { ...state, _w: 'test' } }); });
let quiet = false; for (let i = 0; i < 80 && !quiet; i++) { await p.waitForTimeout(100); quiet = await ringing() === false; }
ok('or, without that news, before the next repeat', quiet);
await ringOnce('s3', {}); await until(ringing);
await p.mouse.click(700, 40);
ok('or when the new tab is used', await until(async () => await ringing() === false));
await p.evaluate(async () => { const { state } = await chrome.storage.local.get('state'); state.settings.remindRepeat = false; await chrome.storage.local.set({ state: { ...state, _w: 'test' } }); });
await ringOnce('s4', {}); await until(ringing);
ok('a single sound ends by itself', await (async () => { for (let i = 0; i < 60; i++) { await p.waitForTimeout(100); if (await ringing() === false) return true; } return false; })());
ok('something long overdue does not', !(await shown()).some((k) => k.startsWith('task:r2:')));

// a quick reminder, kept out of Google
const at = new Date(Date.now() + 26 * 3600e3), later = `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}T${two(at.getHours())}:${two(at.getMinutes())}`;
await p.keyboard.press('Escape'); await sync();
await p.locator('.dock [aria-label="Add with a reminder"]').click();
ok('the reminder time is offered', await p.locator('.dock .quick input[type=datetime-local]').inputValue() !== '' && await p.locator('.dock .quick .keep').isVisible());
await p.locator('.dock .quick input[type=datetime-local]').fill('2020-01-01T10:00'); await box.fill('Secret call'); await box.press('Enter');
ok('a past time is refused', !(await names()).includes('Secret call'));
await p.locator('.dock .quick input[type=datetime-local]').fill(later); await p.locator('.dock .quick .keep input').check();
await p.screenshot({ path: 'shots/v-quick.png' });
await p.getByRole('button', { name: 'Add reminder' }).click(); await p.waitForTimeout(2200); await sync();
const secret = () => state().then((s) => s.todo.find((t) => t.text === 'Secret call'));
ok('added with its time', (await secret())?.remind === later);
ok('and kept out of Google', !gl().some((t) => t.title === 'Secret call') && !JSON.stringify(g.writes).includes('Secret'));
ok('marked as only here', /Only here/.test(await row('Secret call').locator('.chip').textContent()));
gl().reverse(); for (const t of gl()) delete t.parent; await sync();
ok('a sync that reorders keeps it', !!(await secret()));
await row('Secret call').locator('.more').click(); await row('Secret call').locator('.keep input').uncheck();
ok('it can be sent to Google later', await until(() => gl().some((t) => t.title === 'Secret call')));
await row('Secret call').locator('.keep input').check();
ok('and taken back, staying here', await until(() => !gl().some((t) => t.title === 'Secret call')) && !!(await secret()));
await row('Secret call').locator('.more').click();
await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true)));

// undo a delete
await p.keyboard.press('Escape'); await sync();
const order = await names(), google0 = remote();
await row('Milk').first().locator('button[aria-label^=Remove]').click();
ok('a delete offers Undo', await p.locator('.toast button', { hasText: 'Undo' }).isVisible() && !(await names()).includes('Oat milk'));
await p.waitForTimeout(2200); // long enough for Google to be told
await p.locator('.toast button', { hasText: 'Undo' }).click();
ok('Undo brings the task back with its subtasks, in place', await until(async () => (await names()) === order), `${await names()} | ${order}`);
ok('and back to Google too', await until(() => remote().split(',').sort().join() === google0.split(',').sort().join()), `${remote()} | ${google0}`);
const count = (await state()).todo.length;
await p.locator('.dock .todo li button[aria-label^=Remove]').last().click(); await p.locator('.dock .todo li button[aria-label^=Remove]').last().click();
ok('two deletes in a row are counted', /2 tasks deleted/.test(await p.locator('.toast').textContent()));
await p.locator('.toast button', { hasText: 'Undo' }).click();
ok('and both come back', (await state()).todo.length === count);
await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true)));

// sound settings
await p.keyboard.press('Escape'); await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true)));
const pickSound = p.locator('.opt', { hasText: 'Reminder sound' }).locator('select');
for (const name of ['chime', 'bell', 'marimba', 'digital']) await pickSound.selectOption(name);
ok('volume, repeat and play are offered', await p.getByRole('button', { name: 'Play sound' }).isVisible() && await p.locator('.opt', { hasText: 'Repeat until dismissed' }).isVisible());
await p.getByRole('button', { name: 'Play sound' }).click();
await p.screenshot({ path: 'shots/v-sound.png' });
await pickSound.selectOption('none');
ok('no sound hides them', !await p.getByRole('button', { name: 'Play sound' }).isVisible() && !await p.locator('.opt', { hasText: 'Reminder volume' }).isVisible());
ok('the choice is saved', (await state()).settings.remindSound === 'none');
await p.keyboard.press('Escape'); await p.reload(); await p.waitForSelector('.tile'); await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true)));
ok('and kept after reopening', await pickSound.inputValue() === 'none');

// disconnect keeps the list here and gives the name back
await p.getByRole('button', { name: 'Disconnect' }).click().catch(async () => { await p.click('#settings'); await p.evaluate(() => document.querySelectorAll('.side details').forEach((d) => (d.open = true))); await p.getByRole('button', { name: 'Disconnect' }).click(); });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
n = g.writes.length; await box.fill('Private again'); await box.press('Enter'); await p.waitForTimeout(2200);
ok('after disconnecting nothing is sent', g.writes.length === n && (await names()).includes('Old task'));
ok('the sync icon is gone', !await p.locator('.dock .syncnow').isVisible());
ok('the old name and pen return', await p.locator('.dock input.title').first().inputValue() === 'To-do' && await p.locator('.dock [aria-label="Rename To-do"]').isVisible());
ok('no page errors', !errs.length, errs.join());
await c.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
