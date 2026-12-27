// Celebration sounds, made on the spot with Web Audio, so there are no audio files.
let audio = null;

/** Plays a party popper; the big one adds more poppers, a rain of crackles and a rising fanfare. */
export function playSound(big, volume) {
  if (!volume) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    compose(audio, audio.destination, audio.currentTime + 0.02, big, volume / 100);
  } catch { /* no sound device */ }
}

export function compose(ctx, destination, t, big, volume) {
  const out = ctx.createGain(), limit = ctx.createDynamicsCompressor();
  out.gain.value = volume * (big ? 0.55 : 1.1);
  limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = 0.002;
  limit.connect(out).connect(destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const fade = (at, level, attack, length) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(level, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    g.connect(limit); return g;
  };
  const hiss = (at, level, length, type, frequency, q = 1) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noise; f.type = type; f.frequency.value = frequency; f.Q.value = q;
    s.connect(f).connect(fade(at, level, 0.002, length)); s.start(at, Math.random() * 0.5, length + 0.02);
  };
  const tone = (at, level, length, type, from, to = from) => {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
    o.connect(fade(at, level, 0.005, length)); o.start(at); o.stop(at + length + 0.02);
  };
  const popper = (at, level) => { tone(at, level, 0.14, 'sine', 420, 90); hiss(at, level * 0.9, 0.09, 'bandpass', 1500, 0.7); hiss(at + 0.02, level * 0.3, 0.35, 'highpass', 4500); };
  const crackles = (at, length, count, level) => { for (let i = 0; i < count; i++) hiss(at + Math.random() ** 1.5 * length, level * (0.4 + Math.random() * 0.6), 0.03, 'bandpass', 3000 + Math.random() * 5000, 4); };

  popper(t, 0.8);
  if (!big) {
    crackles(t + 0.06, 0.4, 12, 0.35);
    [1318.5, 1760].forEach((f, i) => tone(t + 0.07 + i * 0.08, 0.16, 0.35, 'sine', f));
    return;
  }
  popper(t + 0.16, 0.9); popper(t + 0.3, 1); popper(t + 0.95, 0.9);
  crackles(t + 0.1, 2, 70, 0.4);
  [523.25, 659.25, 783.99].forEach((f, i) => { tone(t + 0.3 + i * 0.13, 0.28, 0.4, 'triangle', f); tone(t + 0.3 + i * 0.13, 0.08, 0.3, 'sine', f * 2); });
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => { tone(t + 0.72, 0.26, 1.7, 'triangle', f); tone(t + 0.72, 0.05, 1.2, 'sine', f * 2.003); });
}
