// Small shared helpers.

export const uid = (prefix = 'x') => prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

// Merge b into a copy of a. Objects merge deeply; arrays and plain values from b replace a's.
export function deepMerge(a, b) {
  const o = clone(a) || {};
  for (const [k, v] of Object.entries(b || {})) {
    if (v === undefined) continue;
    o[k] = isObj(v) && isObj(o[k]) ? deepMerge(o[k], v) : clone(v);
  }
  return o;
}
export function getPath(o, p) { return p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
export function setPath(o, p, v) {
  const ks = p.split('.'); let a = o;
  for (const k of ks.slice(0, -1)) { if (!isObj(a[k])) a[k] = {}; a = a[k]; }
  a[ks[ks.length - 1]] = v;
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function debounce(fn, ms) { let t; const f = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; f.flush = (...a) => { clearTimeout(t); fn(...a); }; return f; }
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export function download(name, data, type = 'application/json') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export const today = () => new Date().toISOString().slice(0, 10);
export function readFile(file, as = 'text') {
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); as === 'text' ? r.readAsText(file) : r.readAsDataURL(file); });
}
// Shrink a picture so it does not fill the device. Returns a data URL.
export function shrinkImage(src, max = 1200) {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => {
      const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
      c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      let u = c.toDataURL('image/webp', .8); if (!u.startsWith('data:image/webp')) u = c.toDataURL('image/jpeg', .82);
      ok(u);
    };
    i.onerror = no; i.src = src;
  });
}
// Flatten a design into { 'seat.height': 440, ... } for comparing.
export function flatten(o, pre = '', out = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    const p = pre ? pre + '.' + k : k;
    if (isObj(v)) flatten(v, p, out); else out[p] = v;
  }
  return out;
}
