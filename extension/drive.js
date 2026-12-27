// Automatic backup into a folder you choose, such as one inside Google Drive for desktop.
// The extension only ever touches files named marsa-backup-<date>.json (or its earlier name, safe-infinity-backup) in that folder.
const NAME = /^(marsa|safe-infinity)-backup-(\d{4}-\d\d-\d\d)\.json$/, KEEP = 30;

function db(mode, fn) {
  return new Promise((ok, no) => {
    const o = indexedDB.open('backup', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('kv');
    o.onerror = () => no(o.error);
    o.onsuccess = () => { const t = o.result.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => { o.result.close(); ok(r.result); }; t.onerror = () => no(t.error); };
  });
}
export const getFolder = () => db('readonly', (s) => s.get('folder'));
export const setFolder = (h) => db('readwrite', (s) => (h ? s.put(h, 'folder') : s.delete('folder')));
export const pickFolder = () => showDirectoryPicker({ id: 'backup', mode: 'readwrite' });
export const allowed = async (dir, ask) => (await dir[ask ? 'requestPermission' : 'queryPermission']({ mode: 'readwrite' })) === 'granted';

async function names(dir) {
  const list = [];
  for await (const [n, f] of dir.entries()) if (f.kind === 'file' && NAME.test(n)) list.push(n);
  const key = (n) => NAME.exec(n)[2] + (n.startsWith('marsa') ? 1 : 0);
  return list.sort((a, b) => (key(a) < key(b) ? -1 : 1));
}
/** Newest backup in the folder as a File, or null. */
export async function newest(dir) { const n = (await names(dir)).at(-1); return n ? (await dir.getFileHandle(n)).getFile() : null; }

/** Writes today's backup, then removes backups beyond the newest 30 days. */
export async function writeBackup(dir, text) {
  const file = await dir.getFileHandle(`marsa-backup-${new Date().toLocaleDateString('en-CA')}.json`, { create: true });
  const w = await file.createWritable();
  await w.write(text); await w.close();
  if ((await file.getFile()).size !== new Blob([text]).size) throw new Error('incomplete');
  for (const n of (await names(dir)).slice(0, -KEEP)) await dir.removeEntry(n).catch(() => {});
}
