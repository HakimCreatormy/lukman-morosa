// Notes: your own knowledge, linked to designs. Notes from the old Designer arrive here too.

import * as store from '../core/store.js';
import { state } from '../core/store.js';
import { t } from '../i18n/i18n.js';
import { esc, $, debounce } from '../core/util.js';
import { q } from '../help/help.js';
import { confirmDialog, toast } from './dialog.js';

let root = null, nq = '', topicF = '';

export function render(el, { id }) {
  root = el;
  if (id) return editor(el, id);
  const topics = [...new Set(state.notes.map(n => n.topic).filter(Boolean))].sort();
  const s = nq.trim().toLowerCase();
  const list = state.notes.filter(n => (!topicF || n.topic === topicF) && (!s || (n.title + ' ' + n.topic + ' ' + n.body).toLowerCase().includes(s)));
  el.innerHTML = `<div class="page narrow">
    <div class="pagehead"><h1>${t('nav.notes')}</h1>${q('nav.notes')}<span class="grow"></span><a class="btn main" href="#/notes/new" data-help="notes.new">+ ${t('notes.new')}</a></div>
    <div class="filters"><label class="search" data-help="notes.search"><span class="sr">${t('notes.search')}</span><input class="input" type="search" id="nQ" placeholder="${t('notes.search')}" value="${esc(nq)}"></label>
      <label class="sel" data-help="note.topic"><span>${t('note.topic')}</span><select class="input" id="nTopic"><option value="">${t('all')}</option>${topics.map(x => `<option ${x === topicF ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>${q('notes.search')}</div>
    ${list.length ? `<div class="notes">${list.map(n => `<a class="note" href="#/notes/${n.id}" data-help="nav.notes"><span class="chip">${esc(n.topic || t('notes.noTopic'))}</span><h3>${esc(n.title)}</h3><p>${esc(n.body.slice(0, 220))}${n.body.length > 220 ? '…' : ''}</p></a>`).join('')}</div>`
      : `<div class="empty"><p>${state.notes.length ? t('lib.noMatch') : t('notes.empty')}</p></div>`}</div>`;
  $('#nQ').oninput = e => { nq = e.target.value; const pos = e.target.selectionStart; render(el, {}); const i = $('#nQ'); i.focus(); i.setSelectionRange(pos, pos); };
  $('#nTopic').onchange = e => { topicF = e.target.value; render(el, {}); };
}

function editor(el, id) {
  const isNew = id === 'new';
  const n = isNew ? { title: '', topic: '', body: '', designs: [] } : state.notes.find(x => x.id === id);
  if (!n) { el.innerHTML = `<div class="empty"><h2>${t('notes.notFound')}</h2><a class="btn" href="#/notes" data-help="nav.notes">${t('nav.notes')}</a></div>`; return; }
  const designs = store.designs().filter(d => !d.deleted).sort((a, b) => a.name.localeCompare(b.name));
  const topics = [...new Set(state.notes.map(x => x.topic).filter(Boolean))].sort();
  el.innerHTML = `<div class="page narrow"><div class="pagehead"><a class="iconbtn" href="#/notes" data-help="nav.notes" aria-label="${t('nav.notes')}">←</a><h1>${isNew ? t('notes.new') : esc(n.title)}</h1></div>
    <form class="fields single" id="noteForm" onsubmit="return false">
      <div class="field"><div class="lbl"><label for="nTitle">${t('note.title')}</label>${q('note.title')}</div><input class="input" id="nTitle" value="${esc(n.title)}" data-help="note.title" required></div>
      <div class="field"><div class="lbl"><label for="nTopicIn">${t('note.topic')}</label>${q('note.topic')}</div><input class="input" id="nTopicIn" list="topicList" value="${esc(n.topic)}" data-help="note.topic"><datalist id="topicList">${['Ergonomics', 'Frame', 'Suspension', 'Foam', 'Fabric', 'Leather', 'Sewing', 'Costing', 'Packing', 'Suppliers', ...topics].filter((x, i, a) => a.indexOf(x) === i).map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
      <div class="field wide"><div class="lbl"><label for="nBody">${t('note.body')}</label>${q('note.body')}</div><textarea class="input" id="nBody" rows="10" data-help="note.body">${esc(n.body)}</textarea></div>
      <fieldset class="field wide" data-help="note.designs"><legend class="lbl"><span>${t('note.designs')}</span>${q('note.designs')}</legend>
        ${designs.length ? `<div class="checks">${designs.map(d => `<label><input type="checkbox" value="${d.id}" ${(n.designs || []).includes(d.id) ? 'checked' : ''}> ${esc(d.name)}</label>`).join('')}</div>` : `<p class="muted small">${t('notes.noDesigns')}</p>`}</fieldset>
      <div class="row"><button type="button" class="btn main" id="nSave" data-help="notes.new">${t('save')}</button>${isNew ? '' : `<button type="button" class="btn ghost danger" id="nDel" data-help="note.delete">${t('delete')}</button>`}</div>
    </form></div>`;
  // Notes save themselves as you type (once they have a title); Save also returns to the list.
  let noteId = isNew ? null : n.id;
  const collect = () => ({ ...(noteId ? state.notes.find(x => x.id === noteId) || n : {}), ...(noteId ? { id: noteId } : {}), title: $('#nTitle').value.trim(), topic: $('#nTopicIn').value.trim(), body: $('#nBody').value, designs: [...el.querySelectorAll('.checks input:checked')].map(c => c.value) });
  let chain = Promise.resolve();
  const doSave = () => (chain = chain.then(async () => {
    if (!$('#nTitle') || !$('#nTitle').value.trim()) return;
    const saved = await store.saveNote(collect());
    if (!noteId) { noteId = saved.id; if (location.hash === '#/notes/new') history.replaceState(null, '', '#/notes/' + noteId); }
  }));
  const auto = debounce(doSave, 600);
  $('#noteForm').addEventListener('input', auto);
  $('#noteForm').addEventListener('change', auto);
  $('#nSave').onclick = async () => {
    const title = $('#nTitle').value.trim();
    if (!title) { $('#nTitle').classList.add('bad'); $('#nTitle').focus(); toast(t('notes.needTitle')); return; }
    await doSave();
    toast(t('notes.saved'));
    location.hash = '#/notes';
  };
  const del = $('#nDel');
  if (del) del.onclick = async () => {
    if (await confirmDialog({ title: t('note.deleteQ'), message: t('note.deleteMsg', { x: esc(n.title) }), ok: t('delete'), danger: true })) { await doSave(); await store.deleteNote(noteId || n.id); toast(t('notes.deleted')); location.hash = '#/notes'; }
  };
}
export function update(what) { if (what === 'all' && root) render(root, {}); }
