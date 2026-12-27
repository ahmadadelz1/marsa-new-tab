// Reads a site's own name and icon. Runs only for an address you enter (or when you press
// "Find missing icons"), talks only to that site and the icon address it lists, and sends no cookies.
const ORIGINS = { origins: ['https://*/*', 'http://*/*'] };
export const canDetect = () => chrome.permissions.contains(ORIGINS);
export const allowDetect = () => chrome.permissions.request(ORIGINS);
export const stopDetect = () => chrome.permissions.remove(ORIGINS);

async function get(url, max, signal) {
  const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal });
  if (!res.ok || !res.body) throw new Error('status ' + res.status);
  const reader = res.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); size += value.length;
    if (size > max) { reader.cancel(); break; }
  }
  return { url: res.url, type: res.headers.get('content-type') ?? '', blob: new Blob(parts), cut: size > max };
}

async function readHtml({ blob, type }) {
  const bytes = await blob.arrayBuffer();
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 2048));
  const charset = /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1] ?? 'utf-8';
  let dec; try { dec = new TextDecoder(charset); } catch { dec = new TextDecoder(); }
  return new DOMParser().parseFromString(dec.decode(bytes), 'text/html'); // inert: runs no scripts, loads nothing
}

function siteName(doc) {
  const meta = (k) => doc.querySelector(`meta[property="${k}"],meta[name="${k}"]`)?.getAttribute('content')?.trim();
  const title = (doc.querySelector('title')?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const parts = title.split(/\s+[|–—·•-]\s+|:\s+/).filter(Boolean);
  const first = /^(home|homepage|welcome|login|log in|sign in|الرئيسية)$/i.test(parts[0] ?? '') ? parts.at(-1) : parts[0];
  return (meta('og:site_name') || meta('application-name') || meta('apple-mobile-web-app-title') || first || '').slice(0, 80);
}

function iconList(doc, base) {
  const abs = (u) => { try { const x = new URL(u, base); return /^(https?|data):$/.test(x.protocol) ? x.href : null; } catch { return null; } };
  const root = doc.querySelector('base[href]')?.getAttribute('href');
  if (root) base = abs(root) ?? base;
  const list = [];
  for (const l of doc.querySelectorAll('link[rel][href]')) {
    const rel = l.getAttribute('rel').toLowerCase().split(/\s+/), href = abs(l.getAttribute('href'));
    if (!href || rel.includes('mask-icon')) continue;
    const size = Math.max(0, ...(l.getAttribute('sizes') ?? '').split(/\s+/).map((s) => parseInt(s) || 0));
    if (rel.some((r) => r.startsWith('apple-touch-icon'))) list.push([href, (size || 180) + 1000]);
    else if (rel.includes('icon')) list.push([href, /svg/.test(l.getAttribute('type') ?? '') || /\.svg($|\?)/.test(href) ? 900 : size || 32]);
  }
  list.push([abs('/apple-touch-icon.png'), 60], [abs('/favicon.ico'), 20]);
  return [...new Set(list.filter((x) => x[0]).sort((a, b) => b[1] - a[1]).map((x) => x[0]))].slice(0, 6);
}

/** Draws any icon as a clean 192px tile, adding a backing color when it is small or see-through. */
async function tilePicture(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const w = img.naturalWidth || 192, h = img.naturalHeight || 192, N = 192, big = Math.max(w, h);
    if (big < 8) throw new Error('blank');
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
    const draw = (size) => { const k = size / big; x.drawImage(img, (N - w * k) / 2, (N - h * k) / 2, w * k, h * k); };
    draw(N);
    const px = x.getImageData(0, 0, N, N).data;
    let clear = 0, solid = 0, light = 0;
    for (let i = 0; i < px.length; i += 16) { if (px[i + 3] < 128) clear++; else { solid++; light += (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / 255; } }
    if (!solid) throw new Error('empty');
    const small = big < 96;
    if (clear / (clear + solid) > .04 || small) {
      x.clearRect(0, 0, N, N);
      x.fillStyle = light / solid > .86 && clear ? '#1f2937' : '#ffffff'; x.fillRect(0, 0, N, N);
      draw(small ? Math.min(118, Math.max(72, big * 2)) : 138);
    }
    return c.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}

/** Resolves to { name, icon }, either of which may be null. Never throws. */
export async function detect(pageUrl, wantIcon = true) {
  const out = { name: null, icon: null }, signal = AbortSignal.timeout(12000);
  let doc = document.implementation.createHTMLDocument(''), base = pageUrl;
  try {
    const page = await get(pageUrl, 2e6, signal);
    base = page.url || pageUrl;
    if (/html|^$/.test(page.type)) { doc = await readHtml(page); out.name = siteName(doc) || null; }
  } catch { out.failed = true; }
  if (!wantIcon) return out;
  for (const href of iconList(doc, base)) {
    try {
      const r = await get(href, 3e6, signal);
      if (r.cut || /text\/html/.test(r.type)) continue;
      out.icon = await tilePicture(/svg/.test(r.type) || /\.svg($|\?)|^data:image\/svg/.test(href) ? new Blob([r.blob], { type: 'image/svg+xml' }) : r.blob);
      break;
    } catch { if (signal.aborted) break; }
  }
  return out;
}

/** Downloads a picture from a link you give and returns it as an icon. Throws if it isn't a picture. */
export async function pictureFrom(link) {
  const r = await get(link, 8e6, AbortSignal.timeout(15000));
  if (r.cut || /text\/html/.test(r.type)) throw new Error('not a picture');
  return tilePicture(/svg/.test(r.type) || /\.svg($|\?)/.test(link) ? new Blob([r.blob], { type: 'image/svg+xml' }) : r.blob);
}
