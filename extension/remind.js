// Notifications for tasks with a due date or a reminder. Runs in the background worker, so they
// arrive while the browser is running even with no new tab open.
import { reminderAt, sanitize } from './model.js';
import { isOwn } from './chime.js';

const LATE = 24 * 3600e3; // something missed by longer than this is not worth a notification any more

let opening = null; // the hidden page that plays sound, while it is being made
async function ring({ remindSound, remindVolume, remindRepeat }) {
  if (!isOwn(remindSound) || !remindVolume || !chrome.offscreen) return;
  if (!await chrome.offscreen.hasDocument()) {
    opening ??= chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Plays the sound of a task reminder.' }).finally(() => { opening = null; });
    await opening;
  }
  await chrome.runtime.sendMessage({ type: 'sound-play', sound: remindSound, volume: remindVolume, repeat: remindRepeat });
}
/** Stops a reminder sound that is still playing. */
export const hush = () => chrome.runtime.sendMessage({ type: 'sound-stop' }).catch(() => {});

export async function remind() {
  const { state, reminded = {} } = await chrome.storage.local.get(['state', 'reminded']);
  if (!state) return;
  const s = sanitize(state), now = Date.now(), done = {};
  let next = Infinity, fresh = false;
  for (const t of s.todo) {
    const at = reminderAt(t, s.settings);
    if (at === null) continue;
    if (at > now + 500) { next = Math.min(next, at); continue; }
    if (reminded[t.id] === at || now - at > LATE) { done[t.id] = at; continue; }
    if (!chrome.notifications) continue; // not allowed yet: try again once it is
    await chrome.notifications.create(`task:${t.id}:${at}`, { type: 'basic', iconUrl: 'icons/128.png', requireInteraction: true, silent: s.settings.remindSound !== 'system', title: t.text || 'Task', message: t.notes.slice(0, 200) || (t.due ? `Due ${new Date(t.due + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}` : 'Reminder') });
    done[t.id] = at; fresh = true;
  }
  if (fresh) await ring(s.settings).catch(() => {}); // the notification is there even if the sound fails
  if (JSON.stringify(done) !== JSON.stringify(reminded)) await chrome.storage.local.set({ reminded: done });
  if (next < Infinity) await chrome.alarms.create('remind', { when: next }); else await chrome.alarms.clear('remind');
}
