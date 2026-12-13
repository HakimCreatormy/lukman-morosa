// Inspector fields: one row per design value, with a label, a ? button and an input that
// accepts any unit. Values are shown in the chosen unit and saved in mm.

import { FIELDS, GROUPS } from '../core/schema.js';
import { parseLength, formatLength } from '../core/units.js';
import { getPath, esc } from '../core/util.js';
import { t, opt } from '../i18n/i18n.js';
import { q } from '../help/help.js';
import { state, edit } from '../core/store.js';

export const STYLE_SUGGESTIONS = ['Chesterfield', 'Lawson', 'Bridgewater', 'Camelback', 'Tuxedo', 'English roll arm', 'Cabriole', 'Knole', 'Mid-century modern', 'Scandinavian', 'Japandi', 'Bauhaus', 'Art Deco', 'Italian modular low', 'Japanese low/floor', 'Majlis', 'Malay traditional', 'Chinese-influenced', 'Contemporary channel-tufted', 'Curved/organic', 'Cloud-style deep seat', 'Recliner', 'Sofa bed', 'Modern', 'Minimal', 'Industrial', 'Luxury'];

const fmt = (mm) => formatLength(mm, state.settings.unit, { denom: state.settings.denom, withUnit: false });
export const showLen = mm => formatLength(mm, state.settings.unit, { denom: state.settings.denom });
const unitWord = () => state.settings.unit;

export function fieldValueText(f, v) {
  if (v == null) return '';
  if (f.kind === 'len') return showLen(v);
  if (f.kind === 'deg') return v + '°';
  if (f.kind === 'enum') return opt(v);
  if (f.kind === 'tags') return (v || []).join(', ');
  return String(v);
}

function input(d, f) {
  const v = getPath(d, f.p), id = 'f_' + f.p.replace(/\./g, '_');
  const common = `id="${id}" data-f="${f.p}" data-help="f.${f.p}"`;
  switch (f.kind) {
    case 'len': return `<div class="unitbox"><input class="input num" ${common} inputmode="decimal" autocomplete="off" value="${esc(fmt(v))}" data-mm="${v}" aria-describedby="${id}_hint"><span class="u">${unitWord() === 'in' ? 'in' : unitWord()}</span></div>`;
    case 'deg': return `<div class="unitbox"><input class="input num" ${common} type="number" step="${f.step || 1}" min="${f.min}" max="${f.max}" value="${v}"><span class="u">°</span></div>`;
    case 'int': return `<div class="stepper"><button type="button" class="iconbtn" data-step="-1" data-for="${f.p}" data-help="f.${f.p}" aria-label="${t('less')}">−</button><input class="input num" ${common} type="number" step="1" min="${f.min}" max="${f.max}" value="${v}"><button type="button" class="iconbtn" data-step="1" data-for="${f.p}" data-help="f.${f.p}" aria-label="${t('more')}">+</button></div>`;
    case 'enum': return `<select class="input" ${common}>${f.opts.map(o => `<option value="${o}" ${o === v ? 'selected' : ''}>${esc(f.p === 'status' ? t('status.' + o) : opt(o))}</option>`).join('')}</select>`;
    case 'area': return `<textarea class="input" ${common} rows="4">${esc(v)}</textarea>`;
    case 'tags': return `<input class="input" ${common} value="${esc((v || []).join(', '))}" placeholder="${t('tagsHint')}">`;
    default: return `<input class="input" ${common} value="${esc(v)}" ${f.list ? `list="${f.list}"` : ''} autocomplete="off">`;
  }
}

export function groupHTML(d, g) {
  const rows = FIELDS.filter(f => f.g === g && (!f.when || f.when(d))).map(f => {
    const id = 'f_' + f.p.replace(/\./g, '_');
    const hint = f.kind === 'len' ? `<small class="hint" id="${id}_hint">${t('range', { a: showLen(f.min), b: showLen(f.max) })}</small>` : '';
    return `<div class="field ${f.kind === 'area' ? 'wide' : ''}"><div class="lbl"><label for="${id}">${t('f.' + f.p)}</label>${q('f.' + f.p, t('f.' + f.p))}</div>${input(d, f)}${hint}<small class="err" id="${id}_err" role="alert" hidden></small></div>`;
  }).join('');
  return rows + (g === 'general' ? `<datalist id="styleList">${STYLE_SUGGESTIONS.map(s => `<option value="${esc(s)}">`).join('')}</datalist>` : '');
}
export { GROUPS };

// Read what the person typed and save it. Returns false when the text could not be read.
export function commitField(designId, el) {
  const f = FIELDS.find(x => x.p === el.dataset.f); if (!f) return true;
  const err = document.getElementById(el.id + '_err');
  const fail = msg => { el.classList.add('bad'); el.setAttribute('aria-invalid', 'true'); if (err) { err.textContent = msg; err.hidden = false; } return false; };
  el.classList.remove('bad'); el.removeAttribute('aria-invalid'); if (err) err.hidden = true;
  let v;
  if (f.kind === 'len') {
    v = parseLength(el.value, state.settings.unit);
    if (isNaN(v)) return fail(t('err.unit'));
    if (v < f.min || v > f.max) { const c = Math.max(f.min, Math.min(f.max, v)); fail(t('err.range', { a: showLen(f.min), b: showLen(f.max), c: showLen(c) })); v = c; }
    v = Math.round(v * 10) / 10;
  } else if (f.kind === 'deg' || f.kind === 'int') {
    v = parseFloat(String(el.value).replace(',', '.'));
    if (isNaN(v)) return fail(t('err.number'));
    if (v < f.min || v > f.max) { const c = Math.max(f.min, Math.min(f.max, v)); fail(t('err.rangePlain', { a: f.min, b: f.max, c })); v = c; }
  } else if (f.kind === 'tags') v = el.value.split(',').map(s => s.trim()).filter(Boolean);
  else v = el.value;
  edit(designId, f.p, v, f.kind === 'text' || f.kind === 'area' || f.kind === 'tags' ? 'type:' + f.p : undefined);
  return true;
}
