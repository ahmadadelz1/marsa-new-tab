// Notifications for tasks with a due date or a reminder. Runs in the background worker, so they
// arrive while the browser is running even with no new tab open.
import { reminderAt, sanitize } from './model.js';
import { isOwn } from './chime.js';

const LATE = 24 * 3600e3; // something missed by longer than this is not worth a notification any more

let opening = null; // the hidden page that plays sound, while it is being made
async function ring({ remindSound, remindVolume, remindRepeat }, ids) {
  if (!isOwn(remindSound) || !remindVolume || !chrome.offscreen) return;
  if (!await chrome.offscreen.hasDocument()) {
    opening ??= chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Plays the sound of a task reminder.' }).finally(() => { opening = null; });
    await opening;
  }
  await chrome.runtime.sendMessage({ type: 'sound-play', sound: remindSound, volume: remindVolume, repeat: remindRepeat, ids });
}
/** Whether a reminder that rang is still waiting: its notification is there and the task isn't finished. */
export async function stillRinging(ids = []) {
  const [shown, { state }] = await Promise.all([chrome.notifications.getAll(), chrome.storage.local.get('state')]);
  return ids.some((id) => shown[id] && state?.todo.some((t) => !t.done && id.startsWith(`task:${t.id}:`)));
}
/** Stops a reminder sound that is still playing. */
export const hush = () => chrome.runtime.sendMessage({ type: 'sound-stop' }).catch(() => {});

export async function remind() {
  const { state, reminded = {} } = await chrome.storage.local.get(['state', 'reminded']);
  if (!state) return;
  const s = sanitize(state), now = Date.now(), done = {};
  let next = Infinity, fresh = [];
  for (const t of s.todo) {
    const at = reminderAt(t, s.settings);
    if (at === null) continue;
    if (at > now + 500) { next = Math.min(next, at); continue; }
    if (reminded[t.id] === at || now - at > LATE) { done[t.id] = at; continue; }
    if (!chrome.notifications) continue; // not allowed yet: try again once it is
    fresh.push(await chrome.notifications.create(`task:${t.id}:${at}`, { type: 'basic', iconUrl: 'icons/128.png', requireInteraction: true, buttons: [{ title: `Snooze ${s.settings.snooze} min` }, { title: 'Snooze 1 hour' }], silent: s.settings.remindSound !== 'system', title: t.text || 'Task', message: t.notes.slice(0, 200) || (t.due ? `Due ${new Date(t.due + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Reminder') }));
    done[t.id] = at;
  }
  if (fresh.length) await ring(s.settings, fresh).catch(() => {}); // the notification is there even if the sound fails
  if (JSON.stringify(done) !== JSON.stringify(reminded)) await chrome.storage.local.set({ reminded: done });
  if (next < Infinity) await chrome.alarms.create('remind', { when: next }); else await chrome.alarms.clear('remind');
}

/** Moves a task's reminder to a later time, from the buttons on its notification. It stays in this browser. */
export async function snooze(id, button) {
  const { state } = await chrome.storage.local.get('state');
  const task = state?.todo.find((t) => t.id === id);
  if (!task || task.done) return;
  const minutes = button === 1 ? 60 : +sanitize(state).settings.snooze;
  const at = new Date(Math.ceil((Date.now() + minutes * 60e3) / 60e3) * 60e3); // a whole minute, never early
  const two = (n) => String(n).padStart(2, '0');
  task.remind = `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}T${two(at.getHours())}:${two(at.getMinutes())}`;
  await chrome.storage.local.set({ state: { ...state, _w: 'snooze' }, changedAt: Date.now() });
}
