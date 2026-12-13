// Units: everything is stored in millimetres. This file turns mm into text for the screen,
// and turns whatever the person types ("18in", "17 1/2\"", "45.7cm", "2' 3\"", "457") back into mm.

export const UNITS = ['mm', 'cm', 'in'];
const PER = { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8 };
const FRAC = { '¼': .25, '½': .5, '¾': .75, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875, '⅙': 1 / 6, '⅓': 1 / 3, '⅔': 2 / 3, '⅕': .2 };
const GLYPH = { 1: '⅛', 2: '¼', 3: '⅜', 4: '½', 5: '⅝', 6: '¾', 7: '⅞' };

const ALIAS = {
  mm: 'mm', millimetre: 'mm', millimetres: 'mm', millimeter: 'mm', millimeters: 'mm',
  cm: 'cm', centimetre: 'cm', centimetres: 'cm', centimeter: 'cm', centimeters: 'cm',
  m: 'm', metre: 'm', metres: 'm', meter: 'm', meters: 'm',
  in: 'in', inch: 'in', inches: 'in', '"': 'in', '”': 'in', "''": 'in',
  ft: 'ft', foot: 'ft', feet: 'ft', "'": 'ft', '’': 'ft'
};

// Read one number that may be "17", "17.5", "17 1/2", "17½", "1/2" or "17-1/2".
function readNumber(s) {
  s = s.trim();
  if (!s) return NaN;
  let total = 0, found = false;
  for (const [g, v] of Object.entries(FRAC)) if (s.includes(g)) { total += v; s = s.replace(g, ' '); found = true; }
  s = s.trim().replace(/(\d)-(\d+\/\d+)/, '$1 $2');
  const parts = s.split(/\s+/).filter(Boolean);
  if (!parts.length) return found ? total : NaN;
  for (const p of parts) {
    if (/^\d+\/\d+$/.test(p)) { const [a, b] = p.split('/').map(Number); if (!b) return NaN; total += a / b; }
    else if (/^-?\d*\.?\d+$/.test(p)) total += +p;
    else return NaN;
  }
  return total;
}

// Parse typed text into mm. `unit` is the unit to assume when none is typed.
// Returns NaN when the text cannot be read.
export function parseLength(text, unit = 'mm') {
  if (typeof text === 'number') return text * PER[unit];
  let s = String(text || '').trim().toLowerCase().replace(/,/g, '.').replace(/[″]/g, '"').replace(/[′]/g, "'");
  if (!s) return NaN;
  // feet and inches: 2' 3", 2ft 3in, 2' 3 1/2"
  const fi = s.match(/^(\d+(?:\.\d+)?)\s*(?:'|’|ft|feet|foot)\s*(.*)$/);
  if (fi) {
    const rest = fi[2].replace(/(?:"|”|in|inch|inches|'')\s*$/, '').trim();
    const inch = rest ? readNumber(rest) : 0;
    return isNaN(inch) ? NaN : (+fi[1]) * PER.ft + inch * PER.in;
  }
  const m = s.match(/^(.*?)\s*(mm|millimet(?:re|er)s?|cm|centimet(?:re|er)s?|m|met(?:re|er)s?|inch(?:es)?|in|"|”|''|ft|feet|foot|'|’)?\s*$/);
  if (!m) return NaN;
  const num = readNumber(m[1]);
  if (isNaN(num)) return NaN;
  const u = m[2] ? ALIAS[m[2]] || (m[2].startsWith('millimet') ? 'mm' : m[2].startsWith('centimet') ? 'cm' : m[2].startsWith('met') ? 'm' : m[2].startsWith('inch') ? 'in' : unit) : unit;
  return num * PER[u];
}

// Format mm for display in the chosen unit. denom = smallest inch fraction (8 or 16).
export function formatLength(mm, unit = 'mm', { denom = 8, withUnit = true } = {}) {
  if (mm == null || isNaN(mm)) return '';
  if (unit === 'mm') return Math.round(mm) + (withUnit ? ' mm' : '');
  if (unit === 'cm') { const v = Math.round(mm / 10 * 10) / 10; return (Number.isInteger(v) ? v : v.toFixed(1)) + (withUnit ? ' cm' : ''); }
  // inches with fractions: 17 ½"
  const neg = mm < 0; let inch = Math.abs(mm) / PER.in;
  let whole = Math.floor(inch), n = Math.round((inch - whole) * denom);
  if (n === denom) { whole += 1; n = 0; }
  let frac = '';
  if (n) {
    let a = n, b = denom; while (a % 2 === 0 && b % 2 === 0) { a /= 2; b /= 2; }
    frac = b === 8 && GLYPH[a] ? GLYPH[a] : b === 4 ? GLYPH[a * 2] : b === 2 ? '½' : `${a}/${b}`;
  }
  const txt = whole && frac ? `${whole} ${frac}` : frac || String(whole);
  return (neg ? '-' : '') + txt + (withUnit ? '"' : '');
}

// The unit word to show next to an input.
export const unitLabel = u => (u === 'in' ? 'in' : u);

// Area/volume helpers used later by spec pages.
export const mm2ToM2 = v => v / 1e6;
export const mm3ToM3 = v => v / 1e9;
