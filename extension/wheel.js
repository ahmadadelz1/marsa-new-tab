// A color wheel: the angle is the hue, the distance from the middle is the strength, and a slider sets the brightness.
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
function rgb(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return 255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))); };
  return [f(5), f(3), f(1)];
}
function hsv(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, max ? d / max : 0, max];
}

/** `h` builds elements. `preview` is called while you move, `keep` when you let go. */
export function colorWheel(h, start, preview, keep) {
  const N = 440; // drawn at twice its shown size so it stays sharp
  let [hue, sat, val] = hsv(start), color = start.toLowerCase();
  const canvas = h('canvas', { width: N, height: N }), dot = h('span', { class: 'dot' });
  const disc = h('div', { class: 'disc', tabindex: 0, role: 'application', 'aria-label': 'Color wheel. Left and right change the color, up and down its strength.' }, canvas, dot);
  const bright = h('input', { type: 'range', min: 10, max: 100, 'aria-label': 'Brightness', oninput: () => { val = bright.value / 100; draw(); update(); }, onchange: () => keep(color) });
  const text = h('input', { type: 'text', class: 'hex', maxlength: 7, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Color code',
    oninput: () => { const m = /^#?([0-9a-f]{6})$/i.exec(text.value.trim()); if (!m) return; color = '#' + m[1].toLowerCase(); [hue, sat, val] = hsv(color); draw(); show(false); preview(color); },
    onchange: () => { text.value = color; keep(color); },
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); text.value = color; keep(color); } } });
  const swatch = h('span', { class: 'now' });

  function draw() {
    const x = canvas.getContext('2d'), img = x.createImageData(N, N), R = N / 2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = i + .5 - R, dy = j + .5 - R, d = Math.hypot(dx, dy), p = (j * N + i) * 4;
      if (d > R) continue;
      [img.data[p], img.data[p + 1], img.data[p + 2]] = rgb((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, d / R, val);
      img.data[p + 3] = 255 * Math.min(1, R - d);
    }
    x.putImageData(img, 0, 0);
  }
  function show(write = true) {
    const a = hue * Math.PI / 180;
    dot.style.left = `${50 + Math.cos(a) * sat * 50}%`; dot.style.top = `${50 + Math.sin(a) * sat * 50}%`;
    dot.style.background = swatch.style.background = color;
    bright.value = Math.round(val * 100);
    if (write) text.value = color;
  }
  const update = () => { color = hex(...rgb(hue, sat, val)); show(); preview(color); };
  const point = (e) => {
    const r = canvas.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    hue = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360; sat = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
    update();
  };
  disc.onpointerdown = (e) => { if (e.button) return; e.preventDefault(); disc.focus(); disc.setPointerCapture(e.pointerId); point(e); };
  disc.onpointermove = (e) => { if (disc.hasPointerCapture(e.pointerId)) point(e); };
  disc.onpointerup = () => keep(color);
  disc.onkeydown = (e) => {
    const turn = { ArrowLeft: -4, ArrowRight: 4 }[e.key], grow = { ArrowUp: .04, ArrowDown: -.04 }[e.key];
    if (!turn && !grow) return;
    e.preventDefault();
    if (turn) hue = (hue + turn + 360) % 360; else sat = Math.max(0, Math.min(1, sat + grow));
    update(); keep(color);
  };
  draw(); show();
  return h('div', { class: 'wheel' }, disc, h('label', { class: 'field' }, h('span', {}, 'Brightness'), bright), h('div', { class: 'row' }, swatch, text));
}
