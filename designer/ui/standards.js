// My Standards: your own starting values. Each value shows "typical — verify" until you confirm it.

import * as store from '../core/store.js';
import { state } from '../core/store.js';
import { STANDARD_FIELDS } from '../core/defaults.js';
import { TYPES, BUILTIN_TYPES } from '../core/schema.js';
import { parseLength, formatLength } from '../core/units.js';
import { t, opt } from '../i18n/i18n.js';
import { esc, getPath, $ } from '../core/util.js';
import { q } from '../help/help.js';
import { STD_LINK } from '../help/topics.js';
import { confirmDialog, toast } from './dialog.js';

let root = null;
const u = () => state.settings.unit;
const fmt = mm => (mm === '' || mm == null ? '' : formatLength(+mm, u(), { denom: state.settings.denom, withUnit: false }));

function valueInput(path, kind) {
  const v = getPath(state.standards, path), id = 's_' + path.replace(/\./g, '_');
  const help = STD_LINK[path] || 'std.' + path.split('.')[0];
  if (kind === 'len') return `<div class="unitbox"><input class="input num" id="${id}" data-s="${path}" data-k="len" data-help="${help}" inputmode="decimal" value="${esc(fmt(v))}"><span class="u">${u()}</span></div>`;
  if (kind === 'deg') return `<div class="unitbox"><input class="input num" id="${id}" data-s="${path}" data-k="num" data-help="${help}" type="number" step="0.5" value="${esc(v)}"><span class="u">°</span></div>`;
  if (kind === 'pct') return `<div class="unitbox"><input class="input num" id="${id}" data-s="${path}" data-k="num" data-help="${help}" type="number" step="0.5" min="0" value="${esc(v)}"><span class="u">%</span></div>`;
  if (kind === 'num') return `<input class="input num" id="${id}" data-s="${path}" data-k="num" data-help="${help}" type="number" step="any" min="0" value="${esc(v)}" placeholder="${t('std.blank')}">`;
  return `<input class="input" id="${id}" data-s="${path}" data-k="text" data-help="${help}" value="${esc(v)}">`;
}
function verifyBadge(path) {
  const ok = state.standards.verified && state.standards.verified[path];
  return ok ? `<button type="button" class="chip ok" data-unverify="${path}" data-help="std.verify">✓ ${t('std.confirmed')}</button>`
    : `<span class="chip warn" data-help="std.verify">${t('std.typical')}</span><button type="button" class="btn sm ghost" data-verify="${path}" data-help="std.verify">${t('std.confirm')}</button>`;
}

export function render(el) {
  root = el;
  const groups = STANDARD_FIELDS.map(g => `<section class="std"><div class="ihead"><h2>${t('std.' + g.g)}</h2>${q('std.' + g.g)}</div>
    <div class="stdrows">${g.items.map(([p, k]) => `<div class="stdrow"><label for="s_${p.replace(/\./g, '_')}">${t('s.' + p)}</label>${q(STD_LINK[p] || 'std.' + g.g, t('s.' + p))}${valueInput(p, k)}<div class="vb">${verifyBadge(p)}</div></div>`).join('')}</div></section>`).join('');
  const types = `<section class="std"><div class="ihead"><h2>${t('std.types')}</h2>${q('std.types')}</div>
    <div class="tblwrap"><table class="tbl"><thead><tr><th>${t('f.config.type')}</th><th>${t('f.overall.width')}</th><th>${t('f.overall.depth')}</th><th>${t('f.overall.height')}</th></tr></thead><tbody>
    ${TYPES.map(ty => `<tr><td>${opt(ty)}</td>${['width', 'depth', 'height'].map(k => { const v = getPath(state.standards, `types.${ty}.${k}`); return `<td><input class="input num" data-s="types.${ty}.${k}" data-k="len" data-help="std.types" inputmode="decimal" aria-label="${opt(ty)} ${t('f.overall.' + k)}" value="${esc(v != null && v !== '' ? fmt(v) : '')}" placeholder="${esc(fmt(BUILTIN_TYPES[ty][k]))}"></td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div><p class="muted small">${t('std.typesNote', { u: u() })}</p></section>`;
  const n = STANDARD_FIELDS.reduce((a, g) => a + g.items.length, 0), done = Object.keys(state.standards.verified || {}).length;
  el.innerHTML = `<div class="page narrow">
    <div class="pagehead"><h1>${t('nav.standards')}</h1>${q('nav.standards')}<span class="grow"></span><button type="button" class="btn ghost" id="stdReset" data-help="std.reset">${t('std.reset')}</button></div>
    <p class="lead">${t('std.lead')}</p>
    <p class="progress" data-help="std.verify">${t('std.progress', { a: done, b: n })}</p>
    <form id="stdForm" onsubmit="return false">${groups}${types}</form></div>`;
  const form = $('#stdForm');
  form.addEventListener('change', async e => {
    const el = e.target; if (!el.dataset.s) return;
    let v = el.value.trim();
    if (el.dataset.k === 'len') {
      if (v === '' && el.dataset.s.startsWith('types.')) { await store.setStandard(el.dataset.s, ''); return; }
      v = parseLength(v, u());
      if (isNaN(v) || v < 0) { el.classList.add('bad'); toast(t('err.unit')); return; }
      v = Math.round(v * 10) / 10;
    } else if (el.dataset.k === 'num') {
      if (v === '') v = '';
      else { v = +v.replace(',', '.'); if (isNaN(v)) { el.classList.add('bad'); toast(t('err.number')); return; } }
    }
    el.classList.remove('bad');
    await store.setStandard(el.dataset.s, v);
    if (el.dataset.k === 'len') el.value = v === '' ? '' : fmt(v);
    toast(t('std.savedOne'));
  });
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.s) e.target.dispatchEvent(new Event('change', { bubbles: true })); });
  form.addEventListener('click', async e => {
    const v = e.target.closest('[data-verify]'), uv = e.target.closest('[data-unverify]');
    if (v) { await store.setVerified(v.dataset.verify, true); render(el); $(`[data-unverify="${v.dataset.verify}"]`)?.focus(); }
    if (uv) { await store.setVerified(uv.dataset.unverify, false); render(el); $(`[data-verify="${uv.dataset.unverify}"]`)?.focus(); }
  });
  $('#stdReset').onclick = async () => {
    if (await confirmDialog({ title: t('std.reset'), message: t('std.resetMsg'), ok: t('std.reset'), danger: true })) { await store.resetStandards(); toast(t('std.resetDone')); render(el); }
  };
}
export function update(what) { if (what === 'all' && root) render(root); }
