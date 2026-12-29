// The background worker can't play sound, so this hidden page does it.
import { chime } from './chime.js';

let audio = null, timer = null;
const stop = () => { clearTimeout(timer); timer = null; audio?.close(); audio = null; };

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (message?.type === 'sound-stop') { stop(); reply(true); }
  if (message?.type !== 'sound-play') return false;
  stop();
  audio = new AudioContext();
  const until = Date.now() + (message.repeat ? 5 * 60e3 : 0); // a repeating sound gives up after five minutes
  const round = () => { const length = chime(audio, message.sound, message.volume); if (Date.now() + 4000 < until) timer = setTimeout(round, (length + 3) * 1000); };
  audio.resume().then(round);
  reply(true);
  return false;
});
