// Design page: component list (left), live drawings (centre) and the Inspector (right).
// Stage 1b replaces the centre drawings with the 3D studio; the Inspector stays.

import * as store from '../core/store.js';
import { state } from '../core/store.js';
import { GROUPS, derived } from '../core/schema.js';
import { t, opt } from '../i18n/i18n.js';
import { esc, $, $$, readFile, shrinkImage } from '../core/util.js';
import { q } from '../help/help.js';
import { groupHTML, commitField, showLen } from './fields.js';
import { frontView, sideView, topView } from './drawing.js';
import { toast, openDialog } from './dialog.js';
import { showHistory, revisionDialog } from './history.js';

let root = null, cur = null, group = 'overall', showDims = true, view = 'all';
const GROUP_ICON = { general: '≡', overall: '▭', seat: '▬', back: '▮', arms: '◧', legs: '⊥' };

export function render(el, { id, group: g }) {
  root = el;
  const d = store.getDesign(id);
  if (!d || d.deleted) {
    el.innerHTML = `<div class="empty"><h2>${t('d.notFound')}</h2><p>${t('d.notFoundText')}</p><a class="btn" href="#/" data-help="d.library">${t('d.toLibrary')}</a></div>`;
    return;
  }
  cur = id; group = GROUPS.includes(g) ? g : 'overall';
  el.innerHTML = `<div class="studio">
    <div class="dhead">
      <a class="iconbtn" href="#/" data-help="d.library" aria-label="${t('d.toLibrary')}">←</a>
      <h1 id="dName">${esc(d.name)}</h1><span class="chip st-${d.status}" id="dStatus">${t('status.' + d.status)}</span>
      <span class="grow"></span>
      <button type="button" class="btn sm" id="revBtn" data-help="d.revision">${t('d.saveRev')}</button>
      <button type="button" class="btn sm ghost" id="histBtn" data-help="d.history">${t('d.history')}</button>
      <button type="button" class="btn sm ghost" id="dupBtn" data-help="d.dup">${t('duplicate')}</button>
      <button type="button" class="btn sm ghost" id="delBtn" data-help="d.delete">${t('delete')}</button>
    </div>
    <nav class="comps" aria-label="${t('d.parts')}">
      ${GROUPS.map((x, i) => `<a href="#/d/${id}/${x}" class="comp" data-g="${x}" data-help="g.${x}" ${x === group ? 'aria-current="true"' : ''}><span class="ic" aria-hidden="true">${GROUP_ICON[x]}</span><span>${t('g.' + x)}</span><kbd>${i + 1}</kbd></a>`).join('')}
    </nav>
    <section class="stage" aria-label="${t('d.views')}">
      <div class="stagebar">
        <div class="seg" role="group" aria-label="${t('d.views')}" data-help="d.views">${['all', 'front', 'side', 'top'].map(v => `<button type="button" data-v="${v}" data-help="d.views" aria-pressed="${view === v}">${t('view.' + v)}</button>`).join('')}</div>
        ${q('d.views')}<span class="grow"></span>
        <button type="button" class="btn sm ghost" id="dimBtn" data-help="d.dims" aria-pressed="${showDims}">${t('d.dims')}</button>
      </div>
      <div class="views ${view}" id="views"></div>
      <div class="info" id="info" data-help="d.info"></div>
    </section>
    <aside class="inspector" aria-label="${t('d.inspector')}">
      <div class="ihead"><h2>${t('g.' + group)}</h2>${q('g.' + group)}</div>
      <form id="insp" class="fields" autocomplete="off" onsubmit="return false">${groupHTML(d, group)}</form>
      ${group === 'general' ? `<div id="extras"></div>` : ''}
    </aside>
  </div>`;
  paintViews(); paintInfo();
  if (group === 'general') paintExtras();
  bind();
}

function paintViews() {
  const d = store.getDesign(cur); if (!d) return;
  const o = { dims: showDims, denom: state.settings.denom }, u = state.settings.unit;
  const v = $('#views'); if (!v) return;
  const parts = { front: frontView(d, u, { ...o, label: t('view.front') }), side: sideView(d, u, { ...o, label: t('view.side') }), top: topView(d, u, { ...o, label: t('view.top') }) };
  v.className = 'views ' + view;
  v.innerHTML = (view === 'all' ? ['front', 'side', 'top'] : [view]).map(k => `<figure class="vw vw-${k}">${parts[k]}<figcaption>${t('view.' + k)}</figcaption></figure>`).join('');
}
function paintInfo() {
  const d = store.getDesign(cur); if (!d) return;
  const g = derived(d);
  const items = [[t('info.seatWidth'), showLen(g.seatWidth)], [t('info.inner'), showLen(g.inner)], [t('info.armAbove'), g.armW ? showLen(g.armAboveSeat) : '—'], [t('info.backAbove'), showLen(g.backAboveSeat)], [t('info.backAngle'), d.back.angle + '°'], [t('info.pitch'), d.seat.pitch + '°']];
  $('#info').innerHTML = items.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('') + q('d.info');
}

async function paintExtras() {
  const d = store.getDesign(cur), box = $('#extras'); if (!box) return;
  const photos = [];
  for (const id of d.photos || []) { const a = await store.getAsset(id); if (a) photos.push(a); }
  const notes = state.notes.filter(n => (n.designs || []).includes(cur));
  box.innerHTML = `<div class="ihead"><h3>${t('d.photos')}</h3>${q('d.photos')}</div>
    <div class="photos">${photos.map(p => `<figure><img src="${p.data}" alt="${esc(p.name || t('d.photo'))}"><button type="button" class="iconbtn sm" data-delphoto="${p.id}" data-help="d.photos" aria-label="${t('d.removePhoto')}">✕</button></figure>`).join('')}
    <label class="addphoto" data-help="d.photos"><input type="file" accept="image/*" multiple id="addPhoto" hidden>+ ${t('d.addPhoto')}</label></div>
    ${notes.length ? `<div class="ihead"><h3>${t('d.linkedNotes')}</h3></div><ul class="plain">${notes.map(n => `<li><a href="#/notes/${n.id}" data-help="nav.notes">${esc(n.title)}</a></li>`).join('')}</ul>` : ''}`;
  $('#addPhoto').onchange = async e => {
    const files = [...e.target.files]; let n = 0;
    for (const f of files) {
      try { const url = await shrinkImage(await readFile(f, 'url'), 1400); const id = await store.addAsset(url, 'photo', f.name); store.edit(cur, 'photos', [...(store.getDesign(cur).photos || []), id]); n++; }
      catch (err) { toast(t('d.photoFail')); }
    }
    if (n) toast(t('d.photoAdded', { n }));
    paintExtras();
  };
  box.querySelectorAll('[data-delphoto]').forEach(b => b.onclick = () => {
    store.edit(cur, 'photos', (store.getDesign(cur).photos || []).filter(x => x !== b.dataset.delphoto));
    toast(t('d.photoRemoved'), { action: t('undo'), onAction: () => { store.undo(); paintExtras(); } });
    paintExtras();
  });
}

function bind() {
  const form = $('#insp');
  form.addEventListener('input', e => { if (e.target.dataset.f) e.target.dataset.dirty = '1'; });
  form.addEventListener('change', e => {
    const el = e.target; if (!el.dataset.f) return;
    el.dataset.dirty = '';
    const before = JSON.stringify(store.getDesign(cur));
    commitField(cur, el);
    if (JSON.stringify(store.getDesign(cur)) !== before) refreshAfterEdit(el);
  });
  form.addEventListener('keydown', e => {
    const el = e.target;
    if (e.key === 'Enter' && el.matches('input')) { el.dispatchEvent(new Event('change', { bubbles: true })); e.preventDefault(); }
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && el.dataset.f && el.closest('.unitbox') && !el.type.match(/number/)) {
      e.preventDefault();
      const step = { mm: 1, cm: 10, in: 25.4 / state.settings.denom }[state.settings.unit] * (e.shiftKey ? 10 : 1);
      const d = store.getDesign(cur), path = el.dataset.f;
      const v = path.split('.').reduce((a, k) => a[k], d) + (e.key === 'ArrowUp' ? step : -step);
      store.edit(cur, path, Math.round(v * 10) / 10, 'arrow:' + path);
      refreshAfterEdit(el, true);
    }
  });
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b) return;
    const inp = form.querySelector(`[data-f="${b.dataset.for}"]`);
    inp.value = (+inp.value || 0) + (+b.dataset.step);
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });
  $$('[data-v]').forEach(b => b.onclick = () => { view = b.dataset.v; $$('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); paintViews(); });
  $('#dimBtn').onclick = () => toggleDims();
  $('#revBtn').onclick = () => saveRevision();
  $('#histBtn').onclick = () => showHistory(cur);
  $('#dupBtn').onclick = () => { const c = store.duplicate(cur); toast(t('lib.duplicated', { x: c.name })); location.hash = `#/d/${c.id}/general`; };
  $('#delBtn').onclick = () => { const d = store.getDesign(cur); store.trash(cur); location.hash = '#/'; toast(t('lib.deleted', { x: d.name }), { action: t('undo'), onAction: () => { store.undo(); location.hash = `#/d/${d.id}/${group}`; } }); };
}

// After a change: redraw views and info; rebuild the Inspector only when the set of fields changes.
function refreshAfterEdit(el, keepFocus) {
  const d = store.getDesign(cur);
  paintViews(); paintInfo();
  $('#dName').textContent = d.name;
  const st = $('#dStatus'); st.className = 'chip st-' + d.status; st.textContent = t('status.' + d.status);
  const focusId = el && el.id;
  const fresh = groupHTML(d, group);
  const form = $('#insp');
  const sig = h => (h.match(/data-f="[^"]+"/g) || []).join();
  if (sig(fresh) !== sig(form.innerHTML)) { form.innerHTML = fresh; if (focusId && $('#' + focusId)) $('#' + focusId).focus(); }
  else syncInputs(form, d, keepFocus ? null : el);
}
// Show the stored (normalised) value in every input, except the one being typed in.
function syncInputs(form, d, skip) {
  const fresh = document.createElement('form'); fresh.innerHTML = groupHTML(d, group);
  for (const inp of form.querySelectorAll('[data-f]')) {
    if (inp === document.activeElement && inp.dataset.dirty === '1') continue;
    const n = fresh.querySelector(`[data-f="${inp.dataset.f}"]`); if (!n) continue;
    if (inp.tagName === 'SELECT') inp.value = n.querySelector('option[selected]')?.value ?? inp.value;
    else if (inp.tagName === 'TEXTAREA') { if (inp !== skip) inp.value = n.value; }
    else if (inp !== skip || inp.classList.contains('num')) { if (!inp.classList.contains('bad')) inp.value = n.getAttribute('value'); }
  }
}

export function saveRevision() { revisionDialog(cur); }
function toggleDims() { showDims = !showDims; $('#dimBtn').setAttribute('aria-pressed', showDims); paintViews(); }

export function key(e) {
  if (/^[1-6]$/.test(e.key)) { location.hash = `#/d/${cur}/${GROUPS[+e.key - 1]}`; return true; }
  if (e.key === 'd' || e.key === 'D') { toggleDims(); return true; }
  return false;
}
export function update(what) {
  if (!root || !cur) return;
  if (what === 'design' || what === 'standards') { paintViews(); paintInfo(); }
  if (what === 'history' || what === 'all') { const d = store.getDesign(cur); if (d && !d.deleted) render(root, { id: cur, group }); }
  if (what === 'notes' && group === 'general') paintExtras();
}
export function leave() { const a = document.activeElement; if (a && a.dataset && a.dataset.dirty === '1') a.dispatchEvent(new Event('change', { bubbles: true })); }
