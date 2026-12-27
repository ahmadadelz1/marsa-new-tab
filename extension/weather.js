// Current weather from Open-Meteo (https://open-meteo.com), which needs no account or key.
// Used only when the weather is turned on. It sends the chosen city's position, rounded to about 1 km, and no cookies.
const FRESH = 30 * 60e3, STALE = 3 * 3600e3, RETRY = 5 * 60e3;
let reading = null, loaded = false, busy = false, tried = { at: 0, key: '' }, broken = '';

async function get(url) {
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('Weather service answered ' + r.status);
  return r.json();
}
const keyOf = (place) => `${place.lat},${place.lon}`;

/** Cities matching what was typed. */
export async function findCity(text) {
  const language = /[\u0600-\u06ff]/.test(text) ? 'ar' : 'en';
  const { results } = await get('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name: text, count: 6, language }));
  return (Array.isArray(results) ? results : []).filter((r) => typeof r.name === 'string' && Number.isFinite(r.latitude) && Number.isFinite(r.longitude))
    .map((r) => ({ name: r.name, area: [r.admin1, r.country].filter((x) => typeof x === 'string' && x !== r.name).join(', '), lat: +r.latitude.toFixed(2), lon: +r.longitude.toFixed(2) }));
}

/** The latest reading for a place, or null. Fetches a new one in the background when it is over 30 minutes old. */
export function current(place, redraw) {
  const key = keyOf(place);
  refresh(place, key).then((changed) => changed && redraw());
  return reading?.key === key && Date.now() - reading.at < STALE ? reading : null;
}
export const failed = (place) => broken === keyOf(place);
async function refresh(place, key) {
  if (busy) return false;
  busy = true;
  let changed = false;
  try {
    if (!loaded || (reading?.key === key && Date.now() - reading.at >= FRESH)) { // another tab may have a newer one
      const stored = (await chrome.storage.local.get('weather')).weather;
      loaded = true;
      if (stored && Number.isFinite(stored.temp) && stored.at <= Date.now() && stored.at !== reading?.at) { reading = stored; changed = true; }
    }
    if (reading?.key === key && Date.now() - reading.at < FRESH) return changed;
    if (tried.key === key && Date.now() - tried.at < RETRY) return changed;
    tried = { at: Date.now(), key };
    const { current: c } = await get('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: place.lat, longitude: place.lon, current: 'temperature_2m,weather_code,is_day', temperature_unit: 'celsius' }));
    if (!Number.isFinite(c?.temperature_2m)) throw new Error('No temperature');
    reading = { key, at: Date.now(), temp: c.temperature_2m, code: c.weather_code, day: c.is_day !== 0 };
    tried = { at: 0, key: '' }; broken = '';
    await chrome.storage.local.set({ weather: reading });
    return true;
  } catch { broken = key; return true; } finally { busy = false; }
}

const KINDS = [[[0], 'Clear', 'clear'], [[1], 'Mostly clear', 'part'], [[2], 'Partly cloudy', 'part'], [[3], 'Cloudy', 'cloud'], [[45, 48], 'Fog', 'fog'],
  [[51, 53, 55], 'Drizzle', 'rain'], [[56, 57, 66, 67], 'Freezing rain', 'rain'], [[61, 63], 'Rain', 'rain'], [[65], 'Heavy rain', 'rain'],
  [[71, 73, 75, 77], 'Snow', 'snow'], [[80, 81, 82], 'Showers', 'rain'], [[85, 86], 'Snow showers', 'snow'], [[95, 96, 97, 99], 'Thunderstorm', 'storm']];
export const describe = (code) => KINDS.find(([codes]) => codes.includes(code))?.[1] ?? '';

/** A small colour drawing of the weather. */
export function weatherIcon(code, day) {
  const NS = 'http://www.w3.org/2000/svg', el = document.createElementNS(NS, 'svg');
  const add = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); el.append(n); };
  const kind = KINDS.find(([codes]) => codes.includes(code))?.[2] ?? 'cloud', low = ['rain', 'snow', 'storm', 'fog'].includes(kind);
  el.setAttribute('viewBox', '0 0 48 48'); el.setAttribute('aria-hidden', 'true');
  const sky = (x, y, r) => {
    if (!day) return add('path', { d: `M${x + r * 0.35} ${y - r}a${r} ${r} 0 1 0 ${r * 0.75} ${r * 1.45}a${r * 0.95} ${r * 0.95} 0 0 1 ${-r * 0.75} ${-r * 1.45}Z`, fill: '#f4e3b2' });
    add('circle', { cx: x, cy: y, r: r * 0.72, fill: '#ffc94d' });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); add('path', { d: `M${x + c * r} ${y + s * r}L${x + c * r * 1.35} ${y + s * r * 1.35}`, stroke: '#ffc94d', 'stroke-width': 2.6, 'stroke-linecap': 'round' }); }
  };
  if (kind === 'clear') sky(24, 24, 14);
  if (kind === 'part') sky(31, 17, 10);
  if (kind !== 'clear') add('path', { d: 'M14 38a8.500 8.500 0 0 1-.6-17A11.500 11.500 0 0 1 35.500 23 7.600 7.600 0 0 1 35 38Z', fill: low ? '#cfd8e3' : '#f2f5f9', transform: low ? 'translate(0 -9)' : '' });
  if (kind === 'rain') for (const x of [16, 24.5, 33]) add('path', { d: `M${x} 34l-3 8`, stroke: '#6db8ff', 'stroke-width': 3, 'stroke-linecap': 'round' });
  if (kind === 'snow') for (const [x, y] of [[15, 36], [24.5, 41], [34, 36]]) add('circle', { cx: x, cy: y, r: 2.4, fill: '#fff' });
  if (kind === 'storm') add('path', { d: 'M26 30l-7 9h5l-2 8 8-11h-5l3-6Z', fill: '#ffc94d' });
  if (kind === 'fog') for (const y of [35, 41]) add('path', { d: `M12 ${y}h24`, stroke: '#cfd8e3', 'stroke-width': 3, 'stroke-linecap': 'round' });
  return el;
}
