// Reminder sounds, made on the spot with Web Audio, so there are no audio files.
export const REMINDER_SOUNDS = { chime: 'Chime', bell: 'Bell', marimba: 'Marimba', digital: 'Digital alarm', system: 'The computer’s own sound', none: 'No sound' };
export const isOwn = (sound) => !['system', 'none'].includes(sound);

/** Plays one round of a sound and returns how long it lasts, in seconds. */
export function chime(ctx, sound, volume) {
  const out = ctx.createGain(), t = ctx.currentTime + 0.05;
  out.gain.value = volume / 100;
  out.connect(ctx.destination);
  const note = (at, frequency, length, level, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = frequency;
    g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(level, t + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + at + length);
    o.connect(g).connect(out); o.start(t + at); o.stop(t + at + length + 0.05);
  };
  if (sound === 'bell') {
    for (const at of [0, 0.9]) for (const [ratio, level] of [[1, 0.5], [2.01, 0.25], [2.76, 0.15], [5.4, 0.08]]) note(at, 660 * ratio, 1.4 / Math.sqrt(ratio), level);
    return 2.4;
  }
  if (sound === 'marimba') {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => { note(i * 0.14, f, 0.35, 0.6, 'triangle'); note(i * 0.14, f * 4, 0.08, 0.12); });
    return 1.2;
  }
  if (sound === 'digital') {
    for (let group = 0; group < 3; group++) for (let i = 0; i < 4; i++) note(group * 0.7 + i * 0.11, 1760, 0.08, 0.22, 'square');
    return 2.1;
  }
  [880, 1318.5].forEach((f, i) => { note(i * 0.22, f, 1.2, 0.5); note(i * 0.22, f * 2, 0.6, 0.1); });
  return 1.5;
}
