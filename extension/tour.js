// A short tour of the page for new users. It points at the real buttons, one at a time.
const STEPS = [
  { title: 'Welcome to Marsa New Tab', text: 'Here is a quick look around. It takes less than a minute.' },
  { at: '#search', title: 'Search anywhere', text: 'Click the icon on the left to change the search engine. Hold Ctrl and click to pick several and search them all at once.' },
  { at: '.page.current .tile .face', title: 'Your shortcuts', text: 'Drag an icon to move it, or drop it on another one to make a folder. Right-click an icon to edit or remove it.' },
  { at: '#add', title: 'Add a site', text: 'Choose from popular sites or paste any address.' },
  { at: '.sidebtn:not([hidden])', title: 'Tasks and notes', text: 'A button in the top corner opens your to-do list or notes on that side. Drag one by its title to move it to the other side.' },
  { at: '#settings', title: 'Make it yours', text: 'Change the wallpaper, clock, icons and weather. Turn on backup here too, so you never lose your setup.' },
];

export function startTour(h) {
  const target = (s) => { const r = s.at && document.querySelector(s.at)?.getBoundingClientRect(); return r?.width ? r : null; };
  const steps = STEPS.filter((s) => !s.at || target(s));
  let i = 0;
  const spot = h('div', { class: 'spot', 'aria-hidden': 'true' });
  const title = h('h2'), text = h('p'), count = h('span', { class: 'count' });
  const skip = h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Skip');
  const back = h('button', { type: 'button', class: 'btn', onclick: () => go(-1) }, 'Back');
  const next = h('button', { type: 'button', class: 'btn main', onclick: () => go(1) });
  const card = h('div', { class: 'tourcard' }, h('div', { 'aria-live': 'polite' }, title, text), h('div', { class: 'row' }, count, skip, back, next));
  const d = h('dialog', { class: 'tour', 'aria-label': 'Tour', onkeydown: (e) => {
    if (e.key === 'ArrowRight' && i < steps.length - 1) go(1); else if (e.key === 'ArrowLeft') go(-1);
  }, onclose: () => { removeEventListener('resize', draw); d.remove(); } }, spot, card);

  function go(by) {
    if (i + by >= steps.length) { d.close(); return; }
    i = Math.max(0, i + by); draw();
  }
  function draw() {
    const s = steps[i], r = target(s), last = i === steps.length - 1;
    title.textContent = s.title; text.textContent = s.text;
    count.textContent = `${i + 1} of ${steps.length}`;
    skip.hidden = last; back.hidden = i === 0; next.textContent = last ? 'Start using it' : 'Next';
    const pad = r ? 8 : 0, box = r ?? { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    Object.assign(spot.style, { left: box.left - pad + 'px', top: box.top - pad + 'px', width: box.width + pad * 2 + 'px', height: box.height + pad * 2 + 'px' });
    const w = card.offsetWidth, t = card.offsetHeight, gap = 18, clamp = (v, max) => Math.max(16, Math.min(v, max - 16));
    const below = box.top + box.height + pad + gap;
    const top = !r ? (innerHeight - t) / 2 : below + t < innerHeight - 16 ? below : box.top - pad - gap - t;
    card.style.left = clamp(box.left + box.width / 2 - w / 2, innerWidth - w) + 'px';
    card.style.top = clamp(top, innerHeight - t) + 'px';
    next.focus({ focusVisible: false });
  }
  document.body.append(d);
  d.showModal();
  addEventListener('resize', draw);
  draw();
  return d;
}
