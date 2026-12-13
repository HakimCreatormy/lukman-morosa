// Language: English and Bahasa Malaysia. Technical sofa terms stay in English in both.
import { EN, BM } from './strings.js';

let lang = 'en';
const missing = new Set();
export const LANGS = ['en', 'bm'];
export function setLang(l) { lang = LANGS.includes(l) ? l : 'en'; document.documentElement.lang = lang === 'bm' ? 'ms' : 'en'; }
export const getLang = () => lang;

// t('key', { n: 3 }) → text with {n} filled in. Falls back to English, then to the key itself.
export function t(key, vars) {
  let s = (lang === 'bm' ? BM[key] : undefined) ?? EN[key];
  if (s === undefined) {
    if (!missing.has(key)) { missing.add(key); console.warn('Missing text:', key); }
    s = key;
  }
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}
// Label for a choice value (arm style, type, status...). Falls back to a tidy version of the value.
export function opt(v) {
  const k = 'o.' + v;
  const s = (lang === 'bm' ? BM[k] : undefined) ?? EN[k];
  return s ?? String(v).replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
}
// Pick the right language from a { en, bm } object.
export const pickLang = o => (o == null ? '' : typeof o === 'string' ? o : o[lang] ?? o.en);
export const missingKeys = () => [...missing];
export const has = key => key in EN;
