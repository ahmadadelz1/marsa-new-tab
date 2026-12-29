// Two-way sync between the to-do list and one Google Tasks list. Runs only in the background worker,
// so there is never more than one sync at a time. Requests go straight from this browser to Google.
import { token } from './auth.js';
import { cleanTasks, orderTasks, sanitize, uid } from './model.js';

export const LIST_NAME = '⚓New Tab Tasks';
export const SCOPES = ['https://www.googleapis.com/auth/tasks', 'https://www.googleapis.com/auth/userinfo.email'];
const API = 'https://tasks.googleapis.com/tasks/v1';
const FIELDS = ['text', 'done', 'notes', 'due', 'parent'];

export const link = async () => (await chrome.storage.local.get('gtasks')).gtasks ?? null; // { on, email, listId, base, order, lastSync, error }
const keep = async (patch, epoch) => { const now = await link(); if (now?.on && (epoch === undefined || now.epoch === epoch)) await chrome.storage.local.set({ gtasks: { ...now, ...patch } }); };
/** Forgets what was synced, so the next sync merges both lists and deletes nothing. Call before replacing the list wholesale. */
export const reset = () => keep({ base: {}, order: [], epoch: Date.now() });
const access = (interactive, email) => token({ key: 'ttoken', scopes: SCOPES, interactive, email });

async function call(path, { method = 'GET', body } = {}, retry = true) {
  const res = await fetch(API + path, { method, headers: { Authorization: 'Bearer ' + await access(false, (await link())?.email), ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
  if (res.status === 401 && retry) { await chrome.storage.session.remove('ttoken'); return call(path, { method, body }, false); }
  if (!res.ok) throw Object.assign(new Error('tasks ' + res.status), { status: res.status });
  return res.status === 204 ? null : res.json();
}
async function all(path) {
  const items = [];
  let page = '';
  do {
    const r = await call(`${path}${path.includes('?') ? '&' : '?'}maxResults=100${page && `&pageToken=${encodeURIComponent(page)}`}`);
    items.push(...r.items ?? []); page = r.nextPageToken ?? '';
  } while (page);
  return items;
}

/** Signs in and turns the sync on. Call it from a click, because Google opens a window. */
export async function connect(knownEmail) {
  const value = await access(true, knownEmail);
  const me = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + value } }).then((r) => (r.ok ? r.json() : {}));
  await chrome.storage.local.set({ gtasks: { on: true, email: me.email ?? knownEmail ?? null, listId: null, base: {}, order: [], epoch: Date.now(), lastSync: 0, error: null } });
}
export async function disconnect() {
  await chrome.storage.session.remove('ttoken');
  await chrome.storage.local.remove('gtasks');
}

const listPath = (id) => `/lists/${encodeURIComponent(id)}/tasks`;
async function findList(stored) {
  const lists = await all('/users/@me/lists');
  return lists.find((l) => l.id === stored) ?? lists.find((l) => l.title === LIST_NAME) ?? call('/users/@me/lists', { method: 'POST', body: { title: LIST_NAME } });
}
const same = (a, b) => FIELDS.every((f) => (a[f] ?? '') === (b[f] ?? ''));
const toGoogle = (t) => ({ title: t.text, notes: t.notes || '', status: t.done ? 'completed' : 'needsAction', due: t.due ? `${t.due}T00:00:00.000Z` : null, ...(!t.done && { completed: null }) });

/**
 * Works out what each side needs, comparing both with how they stood after the last sync.
 * A change on one side is copied to the other. If both changed the same thing, the browser wins.
 */
export function plan(local, remote, base, lastOrder) {
  const first = !Object.keys(base).length, L = new Map(local.map((t) => [t.id, t])), ids = new Map(), R = new Map();
  for (const [id, b] of Object.entries(base)) ids.set(b.gid, id);
  for (const g of remote) {
    if (ids.has(g.id)) continue;
    // The first time, a task that is already on both sides is matched by its text instead of being copied.
    const twin = first && local.find((t) => t.text === (g.title ?? '') && t.done === (g.status === 'completed') && ![...ids.values()].includes(t.id));
    ids.set(g.id, twin ? twin.id : uid());
  }
  const sorted = [...remote].sort((a, b) => String(a.position).localeCompare(String(b.position)));
  for (const g of sorted) {
    const id = ids.get(g.id);
    R.set(id, { id, gid: g.id, text: g.title ?? '', done: g.status === 'completed', notes: g.notes ?? '', due: g.due?.slice(0, 10) ?? null, parent: g.parent ? ids.get(g.parent) ?? null : null });
  }
  const result = new Map(), add = [], change = [], remove = [];
  for (const id of new Set([...L.keys(), ...R.keys(), ...Object.keys(base)])) {
    const l = L.get(id), r = R.get(id), b = base[id];
    if (l && r) {
      const t = { ...l, gid: r.gid };
      for (const f of FIELDS) t[f] = b ? ((l[f] ?? '') !== (b[f] ?? '') ? l[f] : r[f]) : (r[f] || l[f]);
      result.set(id, t);
      if (!same(t, r)) change.push(id);
    } else if (l && !b) { result.set(id, { ...l }); add.push(id); }
    else if (r && !b) result.set(id, { ...r, remind: null });
    else if (r) remove.push(r.gid);
  }
  // Order: if it was changed here since the last sync, keep the order here, otherwise take Google's.
  const before = lastOrder.filter((id) => L.has(id)), now = local.map((t) => t.id).filter((id) => before.includes(id));
  const mine = !first && before.join() !== now.join();
  const lead = mine ? local.map((t) => t.id) : [...R.keys()], rest = mine ? [...R.keys()] : local.map((t) => t.id);
  const order = [...lead, ...rest.filter((id) => !lead.includes(id))].filter((id) => result.has(id));
  return { tasks: orderTasks(order.map((id) => result.get(id))), remote: R, add, change, remove };
}

const shared = (list) => list.filter((t) => !t.local); // the tasks that go to Google

/** Applies what the sync found to the list as it is now, without undoing anything typed meanwhile. */
function apply(now, seen, synced) {
  const S = new Map(seen.map((t) => [t.id, t])), N = new Map(now.map((t) => [t.id, t])), Y = new Map(synced.map((t) => [t.id, t]));
  const out = now.filter((t) => Y.has(t.id) || !S.has(t.id) || !same(t, S.get(t.id))).map((t) => {
    const y = Y.get(t.id), s = S.get(t.id), next = { ...t };
    if (y && s) for (const f of FIELDS) if ((t[f] ?? '') === (s[f] ?? '')) next[f] = y[f];
    return next;
  });
  for (const y of synced) if (!N.has(y.id) && !S.has(y.id)) { const { gid, ...task } = y; out.push(task); }
  // Take Google's order unless the list was rearranged meanwhile. Tasks kept only here stay where they are.
  if (shared(now).map((t) => t.id).join() === seen.map((t) => t.id).join()) {
    const at = new Map(synced.map((t, i) => [t.id, i]));
    const sorted = shared(out).sort((a, b) => (at.get(a.id) ?? 1e9) - (at.get(b.id) ?? 1e9));
    let n = 0;
    out.forEach((t, i) => { if (!t.local) out[i] = sorted[n++]; });
  }
  return cleanTasks(out);
}

async function once() {
  let acc = await link();
  if (!acc?.on) return false;
  const list = await findList(acc.listId);
  if (list.id !== acc.listId) { await keep({ listId: list.id, base: {}, order: [] }); acc = await link(); }
  const path = listPath(list.id), remote = (await all(`${path}?showCompleted=true&showHidden=true`)).filter((g) => !g.deleted);
  const stored = (await chrome.storage.local.get('state')).state;
  if (!stored || (await link())?.epoch !== acc.epoch) return !!stored; // replaced meanwhile: start over
  const seen = shared(sanitize(stored).todo), p = plan(seen, remote, acc.base, acc.order);
  const base = { ...acc.base }, byId = new Map(p.tasks.map((t) => [t.id, t]));
  const note = (t) => { base[t.id] = { gid: t.gid, ...Object.fromEntries(FIELDS.map((f) => [f, t[f]])) }; };

  for (const gid of p.remove) await call(`${path}/${encodeURIComponent(gid)}`, { method: 'DELETE' }).catch((e) => { if (e.status !== 404) throw e; });
  const gidOf = (id) => byId.get(id)?.gid;
  // Where each task sits in Google now, by parent, so only the ones out of place are moved.
  const groups = new Map();
  const group = (parent) => groups.get(parent ?? '') ?? groups.set(parent ?? '', []).get(parent ?? '');
  for (const r of p.remote.values()) if (byId.has(r.id)) group(r.parent).push(r.id);
  for (const t of p.tasks) { // parents come before their subtasks
    const siblings = p.tasks.filter((x) => (x.parent ?? '') === (t.parent ?? '')), index = siblings.indexOf(t), previous = index ? gidOf(siblings[index - 1].id) : null;
    const query = new URLSearchParams({ ...(t.parent && { parent: gidOf(t.parent) }), ...(previous && { previous }) });
    const here = group(t.parent);
    if (p.add.includes(t.id)) {
      const body = toGoogle(t); delete body.completed; if (!body.due) delete body.due;
      t.gid = (await call(`${path}?${query}`, { method: 'POST', body })).id;
      here.splice(index, 0, t.id);
      note(t); await keep({ base }, acc.epoch); // remembered at once, so a failure later never adds it twice
      continue;
    }
    if (p.change.includes(t.id)) await call(`${path}/${encodeURIComponent(t.gid)}`, { method: 'PATCH', body: toGoogle(t) });
    if (here[index] !== t.id) {
      await call(`${path}/${encodeURIComponent(t.gid)}/move?${query}`, { method: 'POST' });
      for (const g of groups.values()) if (g.includes(t.id)) g.splice(g.indexOf(t.id), 1);
      here.splice(index, 0, t.id);
    }
  }

  const fresh = (await chrome.storage.local.get('state')).state, latest = sanitize(fresh).todo;
  if ((await link())?.epoch !== acc.epoch) return true;
  const merged = apply(latest, seen, p.tasks);
  if (JSON.stringify(merged) !== JSON.stringify(latest)) await chrome.storage.local.set({ state: { ...fresh, todo: merged, _w: 'sync' }, changedAt: Date.now() });
  for (const id of Object.keys(base)) if (!byId.has(id)) delete base[id];
  p.tasks.forEach(note);
  await keep({ base, order: p.tasks.map((t) => t.id), lastSync: Date.now(), error: null }, acc.epoch);
  return JSON.stringify(latest) !== JSON.stringify(seen); // typed while syncing: go again
}

let running = null, again = false;
/** Syncs now. Calls made while it runs lead to one more round. Never throws: problems are kept in link().error. */
export function sync() {
  if (running) { again = true; return running; }
  running = (async () => {
    try {
      for (let round = 0; round < 4; round++) { again = false; if (!await once() && !again) break; }
    } catch (e) {
      await keep({ error: !e.status ? (navigator.onLine ? 'signin' : 'offline') : e.status === 403 ? 'refused' : e.status === 401 ? 'signin' : 'offline' });
    } finally { running = null; }
  })();
  return running;
}
