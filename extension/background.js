import { sync, link } from './tasksync.js';
import { backup, backupSoon } from './drivesync.js';
import { remind, hush, snooze, stillRinging } from './remind.js';

// Clicking the toolbar button opens a new tab.
chrome.action.onClicked.addListener(() => { hush(); chrome.tabs.create({}); });

// After the extension restarts itself to update (see update.js), its open tabs are put back.
chrome.runtime.onInstalled.addListener(async () => {
  const { restart } = await chrome.storage.local.get('restart');
  if (!restart?.tabs) return;
  await chrome.storage.local.set({ restart: { version: restart.version, at: restart.at } });
  if (Date.now() - restart.at < 60e3) for (const id of restart.tabs) chrome.tabs.update(id, { url: 'chrome://newtab/' }).catch(() => {});
});

/* ---------- Google Tasks sync and reminders ---------- */
/** Keeps a slow check running while Google Tasks is connected. */
async function schedule() {
  if ((await link())?.on) { if (!await chrome.alarms.get('tasks')) await chrome.alarms.create('tasks', { periodInMinutes: 5 }); }
  else await chrome.alarms.clear('tasks');
}
let timer;
const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 1500); };
chrome.storage.onChanged.addListener((c, area) => {
  if (area !== 'local') return;
  if (c.state || c.wallpaper) backupSoon();
  if (c.gtasks && !c.gtasks.oldValue?.on !== !c.gtasks.newValue?.on) schedule();
  if (!c.state) return;
  const { oldValue, newValue } = c.state;
  if (JSON.stringify(oldValue?.todo) !== JSON.stringify(newValue?.todo)) { if (newValue?._w !== 'sync') soon(); remind(); }
  else if (oldValue?.settings?.notifyDue !== newValue?.settings?.notifyDue || oldValue?.settings?.remindTime !== newValue?.settings?.remindTime) remind();
});
chrome.alarms.onAlarm.addListener((a) => (a.name === 'tasks' ? sync() : a.name === 'drive' ? backup() : remind()));
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (message?.type === 'sound-still') { stillRinging(message.ids).then(reply, () => reply(false)); return true; }
  if (message?.type === 'drive-backup') { backup(message.force).then(reply); return true; }
  if (message?.type !== 'tasks-sync') return false;
  sync().then(() => reply(true));
  return true;
});

/** The notifications permission is only asked for when a reminder is first set, so listen once it exists. */
let listening = false;
function onClicks() {
  if (listening || !chrome.notifications) return;
  listening = true;
  chrome.notifications.onClosed.addListener(() => hush());
  chrome.notifications.onButtonClicked.addListener((id, button) => {
    const task = /^task:(.*):\d+$/.exec(id)?.[1];
    hush(); chrome.notifications.clear(id);
    if (task) snooze(task, button);
  });
  chrome.notifications.onClicked.addListener((id) => { hush(); chrome.notifications.clear(id); chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html#tasks') }); });
}
onClicks();
chrome.permissions.onAdded.addListener(() => { onClicks(); remind(); });
chrome.runtime.onStartup.addListener(() => { schedule(); remind(); sync(); backup(); });
chrome.runtime.onInstalled.addListener(() => { schedule(); remind(); });
