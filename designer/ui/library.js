// Design library: cards, search, filters, new design, duplicate, delete and Recently deleted.

import * as store from '../core/store.js';
import { state } from '../core/store.js';
import { TYPES, STATUS } from '../core/schema.js';
import { t, opt } from '../i18n/i18n.js';
import { esc, $ } from '../core/util.js';
import { q } from '../help/help.js';
import { thumb } from './drawing.js';
import { openDialog, confirmDialog, toast } from './dialog.js';
import { showLen } from './fields.js';

const view = { q: '', status: '', type: '', style: '', sort: 'updated', trash: false };
let root = null;

const fmtDate = iso => { try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };

export function render(el) {
  root = el;
  const all = store.designs();
  const live = all.filter(d => !d.deleted), dead = all.filter(d => d.deleted);
  const styles = [...new Set(live.map(d => d.style).filter(Boolean))].sort();
  el.innerHTML = `<div class="page">
    <div class="pagehead"><h1>${t('lib.title')}</h1>${q('nav.library')}<span class="grow"></span>
      <button type="button" class="btn main" id="newBtn" data-help="lib.new">+ ${t('lib.new')}</button></div>
    <div class="filters">
      <label class="search" data-help="lib.search"><span class="sr">${t('lib.search')}</span><input class="input" type="search" id="libQ" placeholder="${t('lib.searchPh')}" value="${esc(view.q)}"></label>
      <label class="sel" data-help="lib.status"><span>${t('f.status')}</span><select class="input" id="libStatus"><option value="">${t('all')}</option>${STATUS.map(s => `<option value="${s}" ${view.status === s ? 'selected' : ''}>${t('status.' + s)}</option>`).join('')}</select></label>
      <label class="sel" data-help="lib.type"><span>${t('f.config.type')}</span><select class="input" id="libType"><option value="">${t('all')}</option>${TYPES.map(s => `<option value="${s}" ${view.type === s ? 'selected' : ''}>${opt(s)}</option>`).join('')}</select></label>
      <label class="sel" data-help="lib.style"><span>${t('f.style')}</span><select class="input" id="libStyle"><option value="">${t('all')}</option>${styles.map(s => `<option ${view.style === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      <label class="sel" data-help="lib.sort"><span>${t('lib.sort')}</span><select class="input" id="libSort">${['updated', 'created', 'name', 'code'].map(s => `<option value="${s}" ${view.sort === s ? 'selected' : ''}>${t('sort.' + s)}</option>`).join('')}</select></label>
      ${q('lib.search')}
      <button type="button" class="btn sm ${view.trash ? 'main' : 'ghost'}" id="trashBtn" data-help="lib.trash" aria-pressed="${view.trash}">${t('lib.trash')} (${dead.length})</button>
    </div>
    <div id="cards"></div></div>`;
  paintCards();
  $('#newBtn').onclick = () => newDesignDialog();
  $('#libQ').oninput = e => { view.q = e.target.value; paintCards(); };
  $('#libStatus').onchange = e => { view.status = e.target.value; paintCards(); };
  $('#libType').onchange = e => { view.type = e.target.value; paintCards(); };
  $('#libStyle').onchange = e => { view.style = e.target.value; paintCards(); };
  $('#libSort').onchange = e => { view.sort = e.target.value; paintCards(); };
  $('#trashBtn').onclick = () => { view.trash = !view.trash; render(el); };
  $('#cards').addEventListener('click', onCard);
}

function filtered() {
  const s = view.q.trim().toLowerCase();
  let list = store.designs().filter(d => !!d.deleted === view.trash);
  if (!view.trash) list = list.filter(d => (!view.status || d.status === view.status) && (!view.type || d.config.type === view.type) && (!view.style || d.style === view.style));
  if (s) list = list.filter(d => [d.name, d.code, d.style, opt(d.config.type), d.config.type, (d.tags || []).join(' '), d.notes, d.brief.market, d.brief.target].join(' ').toLowerCase().includes(s));
  const by = view.trash ? 'deleted' : view.sort;
  return list.sort((a, b) => by === 'name' || by === 'code' ? String(a[by] || '~').localeCompare(String(b[by] || '~')) : String(b[by] || '').localeCompare(String(a[by] || '')));
}

function paintCards() {
  const box = $('#cards'); if (!box) return;
  const list = filtered(), any = store.designs().some(d => !d.deleted);
  if (!list.length) {
    box.innerHTML = view.trash ? `<div class="empty"><p>${t('lib.trashEmpty')}</p></div>`
      : any ? `<div class="empty"><p>${t('lib.noMatch')}</p><button type="button" class="btn" data-a="clear" data-help="lib.search">${t('lib.clear')}</button></div>`
        : `<div class="empty"><h2>${t('lib.emptyTitle')}</h2><p>${t('lib.emptyText')}</p><div class="row center"><button type="button" class="btn main" data-a="new" data-help="lib.new">+ ${t('lib.new')}</button><a class="btn" href="#/settings" data-help="set.restore">${t('lib.restoreLink')}</a></div></div>`;
    return;
  }
  box.innerHTML = `<p class="muted small">${t('lib.count', { n: list.length })}</p><div class="grid">${list.map(d => `
    <article class="card" data-id="${d.id}">
      ${view.trash ? `<div class="thumb">${thumb(d)}</div>` : `<a class="thumb" href="#/d/${d.id}/overall" aria-label="${t('open')} ${esc(d.name)}">${thumb(d)}</a>`}
      <div class="cbody">
        <h3>${view.trash ? esc(d.name) : `<a href="#/d/${d.id}/overall">${esc(d.name)}</a>`}</h3>
        <p class="muted small">${esc(d.code ? d.code + ' · ' : '')}${esc(opt(d.config.type))} · ${d.config.seats} ${t('seatsWord')} · ${showLen(d.overall.width)}</p>
        <div class="row"><span class="chip st-${d.status}">${t('status.' + d.status)}</span>${d.style ? `<span class="chip">${esc(d.style)}</span>` : ''}<span class="grow"></span><span class="muted small">${view.trash ? t('lib.deletedOn', { d: fmtDate(d.deleted) }) : fmtDate(d.updated)}</span></div>
        <div class="row cact">${view.trash
          ? `<button type="button" class="btn sm" data-a="restore" data-help="card.restore">${t('restore')}</button><button type="button" class="btn sm danger ghost" data-a="destroy" data-help="card.destroy">${t('lib.destroy')}</button>`
          : `<button type="button" class="btn sm ghost" data-a="dup" data-help="card.dup">${t('duplicate')}</button><button type="button" class="btn sm ghost" data-a="del" data-help="card.del">${t('delete')}</button>`}</div>
      </div></article>`).join('')}</div>`;
}

async function onCard(e) {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'new') return newDesignDialog();
  if (a === 'clear') { Object.assign(view, { q: '', status: '', type: '', style: '' }); return render(root); }
  const id = b.closest('[data-id]').dataset.id, d = store.getDesign(id);
  if (a === 'dup') { const c = store.duplicate(id); toast(t('lib.duplicated', { x: c.name }), { action: t('open'), onAction: () => (location.hash = `#/d/${c.id}/general`) }); render(root); }
  if (a === 'del') { store.trash(id); toast(t('lib.deleted', { x: d.name }), { action: t('undo'), onAction: () => { store.undo(); render(root); } }); render(root); }
  if (a === 'restore') { store.untrash(id); toast(t('lib.restored', { x: d.name })); render(root); }
  if (a === 'destroy') {
    if (await confirmDialog({ title: t('lib.destroy'), message: t('lib.destroyMsg', { x: esc(d.name) }), ok: t('lib.destroy'), danger: true })) { await store.destroy(id); toast(t('lib.destroyed')); render(root); }
  }
}

export function newDesignDialog() {
  const live = store.designs().filter(d => !d.deleted).sort((a, b) => a.name.localeCompare(b.name));
  openDialog({
    title: t('lib.new'), help: q('lib.new'),
    body: `<label class="field"><span>${t('f.name')}</span><input class="input" id="ndName" value="" placeholder="${t('nd.namePh')}" data-help="f.name"></label>
      <label class="field"><span>${t('nd.start')}</span><select class="input" id="ndFrom" data-help="lib.new"><option value="">${t('nd.blank')}</option>${live.map(d => `<option value="${d.id}">${t('nd.copy')} ${esc(d.name)}</option>`).join('')}</select></label>
      <div class="two" id="ndBlank"><label class="field"><span>${t('f.config.type')}</span><select class="input" id="ndType" data-help="f.config.type">${TYPES.map(x => `<option value="${x}" ${x === 'sofa' ? 'selected' : ''}>${opt(x)}</option>`).join('')}</select></label>
      <label class="field"><span>${t('f.config.seats')}</span><input class="input" type="number" min="1" max="8" id="ndSeats" value="3" data-help="f.config.seats"></label></div>
      <p class="muted small">${t('nd.note')}</p>`,
    actions: [{ label: t('cancel') }, { label: t('create'), main: true, submit: true, id: 'ndCreate', help: 'lib.new', onClick: box => {
      const from = box.querySelector('#ndFrom').value, name = box.querySelector('#ndName').value.trim();
      let d;
      if (from) { d = store.duplicate(from); if (name) store.edit(d.id, 'name', name); }
      else {
        const type = box.querySelector('#ndType').value, seats = Math.max(1, Math.min(8, +box.querySelector('#ndSeats').value || 3));
        d = store.createDesign({ name: name || t('nd.untitled'), type, seats });
      }
      location.hash = `#/d/${d.id}/general`;
    } }],
    onOpen: box => {
      box.querySelector('#ndName').focus();
      box.querySelector('#ndFrom').onchange = e => (box.querySelector('#ndBlank').hidden = !!e.target.value);
      box.querySelector('#ndType').onchange = e => { const s = { armchair: 1, loveseat: 2, sofa: 3, chaise: 3, corner: 4, 'l-shape': 4, 'u-shape': 6, sectional: 4, 'sofa-bed': 3, recliner: 3, daybed: 2, bench: 2, ottoman: 1, floor: 3, modular: 3 }[e.target.value]; box.querySelector('#ndSeats').value = s || 3; };
    }
  });
}

export function key(e) {
  if (e.key === 'n' || e.key === 'N') { newDesignDialog(); return true; }
  if (e.key === '/') { $('#libQ') && $('#libQ').focus(); return true; }
  return false;
}
export function update(what) { if (what === 'designs' || what === 'all' || what === 'history') render(root); }
