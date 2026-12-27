// The opening animation: brings the page in piece by piece when a new tab opens.
// Everything can be clicked from the first moment, and nothing plays when the system asks for less motion.
const EASE = 'cubic-bezier(.2, .8, .25, 1)';
const START = { // where an icon starts, from its position between the middle of the page (0) and its edges (-1 and 1)
  rise: () => 'translateY(46px) scale(.92)',
  drop: () => 'translateY(-18px) scale(.82)',
  pop: () => 'scale(.35)',
  gather: (x, y) => `translate(${x * 150}px, ${y * 90}px) scale(.8)`,
  fade: () => 'none',
};

export function playIntro(style, step = 26) {
  if (!Object.hasOwn(START, style) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const show = (el, from, delay, duration = 420, easing = EASE) => el && !el.hidden && el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration, delay, easing, fill: 'backwards' });
  const still = style === 'fade', all = (q) => [...document.querySelectorAll(q)];
  document.getElementById('wall').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
  show(document.getElementById('now'), still ? 'none' : 'translateY(-18px)', 0);
  show(document.getElementById('date'), still ? 'none' : 'translateY(-10px)', 50);
  show(document.getElementById('search'), still ? 'none' : 'scaleX(.82)', 80);
  const spring = style === 'pop' ? 'cubic-bezier(.3, 1.5, .5, 1)' : EASE;
  for (const tile of all('.page.current .tile')) {
    const r = tile.getBoundingClientRect(); if (r.top > innerHeight) continue;
    const x = (r.left + r.width / 2) / innerWidth * 2 - 1, y = (r.top + r.height / 2) / innerHeight * 2 - 1;
    // Icons near the top middle come first and the rest follow outwards like a wave.
    show(tile, START[style](x, y), 110 + Math.min(320, Math.hypot(x * 5, (y + .4) * 5) * step), 440, spring);
  }
  show(document.getElementById('dock-left'), still ? 'none' : 'translateX(-60px)', 60);
  show(document.getElementById('dock-right'), still ? 'none' : 'translateX(60px)', 60);
  for (const button of all('#tools button, .sidebtn, #dots')) show(button, still ? 'none' : 'scale(.6)', 300, 300);
}
