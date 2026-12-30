// The background worker can't play sound, so this hidden page does it.
import { chime } from './chime.js';

let audio = null, timer = null, turn = 0;
const stop = () => { turn++; clearTimeout(timer); timer = null; audio?.close(); audio = null; };

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (message?.type === 'sound-stop') { stop(); reply(true); }
  if (message?.type === 'sound-state') reply(!!audio);
  if (message?.type !== 'sound-play') return false;
  stop();
  audio = new AudioContext();
  const mine = turn, until = Date.now() + (message.repeat ? 5 * 60e3 : 0); // a repeating sound gives up after five minutes
  const round = () => {
    const length = chime(audio, message.sound, message.volume);
    timer = setTimeout(async () => {
      // Closing a notification isn't always reported by the computer, so ask before every repeat.
      const again = Date.now() < until && await chrome.runtime.sendMessage({ type: 'sound-still', ids: message.ids }).catch(() => false);
      if (mine !== turn) return;
      if (again) round(); else stop();
    }, (length + (Date.now() + 4000 < until ? 3 : 0.5)) * 1000);
  };
  audio.resume().then(round);
  reply(true);
  return false;
});
