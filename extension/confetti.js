// A short burst of paper from a point on the page. Skipped when the system asks for less motion.
const PAPER = ['#ffc27d', '#ff7a8a', '#6fd3c1', '#7db4ff', '#f4e27a', '#c79bff'];
export function celebrate(x, y, big) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight;
  (document.querySelector('dialog[open]') ?? document.body).append(c);
  const g = c.getContext('2d'), start = performance.now(), life = big ? 2600 : 1100;
  const bits = Array.from({ length: big ? 170 : 34 }, (_, i) => {
    const wide = big && i % 2, a = -Math.PI / 2 + (Math.random() - .5) * (big ? 2.4 : 2.8), v = (big ? 420 : 200) + Math.random() * (big ? 620 : 240);
    return { x: wide ? Math.random() * innerWidth : x, y: wide ? -20 - Math.random() * 200 : y, vx: wide ? (Math.random() - .5) * 120 : Math.cos(a) * v, vy: wide ? 120 : Math.sin(a) * v,
      w: 5 + Math.random() * 6, h: 8 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * 14, color: PAPER[i % PAPER.length] };
  });
  let last = start;
  const frame = (now) => {
    const dt = Math.min(.04, (now - last) / 1000), age = now - start; last = now;
    g.clearRect(0, 0, c.width, c.height);
    g.globalAlpha = Math.min(1, Math.max(0, (life - age) / 500));
    for (const b of bits) {
      b.vy += 900 * dt; b.vx *= .985; b.vy *= .985; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.r * 1.7)); g.fillStyle = b.color; g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); g.restore();
    }
    if (age < life) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}
