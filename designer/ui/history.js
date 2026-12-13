// Revision history: save, list, compare, restore and delete revisions of a design.

import * as store from '../core/store.js';
import { FIELDS } from '../core/schema.js';
import { t } from '../i18n/i18n.js';
import { esc, getPath, $ } from '../core/util.js';
import { q } from '../help/help.js';
import { openDialog, confirmDialog, toast } from './dialog.js';
import { fieldValueText } from './fields.js';

const when = iso => { try { return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } };

export function revisionDialog(id) {
  openDialog({
    title: t('d.saveRev'), help: q('d.revision'),
    body: `<label class="field"><span>${t('rev.note')} ${q('rev.note')}</span><input class="input" id="revNote" placeholder="${t('rev.notePh')}" data-help="rev.note"></label><p class="muted small">${t('rev.explain')}</p>`,
    actions: [{ label: t('cancel') }, { label: t('d.saveRev'), main: true, submit: true, help: 'd.revision', onClick: async box => {
      const r = await store.saveRevision(id, box.querySelector('#revNote').value.trim());
      toast(t('rev.saved', { x: r.label }), { action: t('d.history'), onAction: () => showHistory(id) });
    } }],
    onOpen: box => box.querySelector('#revNote').focus()
  });
}

export async function showHistory(id) {
  const d = store.getDesign(id); if (!d) return;
  const revs = await store.revisions(id);
  const opts = [['current', t('rev.current')], ...revs.slice().reverse().map(r => [r.id, `${r.label} · ${when(r.at)}`])];
  const sel = (name, v) => `<select class="input" id="${name}" data-help="rev.compare">${opts.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  openDialog({
    title: t('d.history') + ' · ' + d.name, wide: true, help: q('d.history'),
    body: `<section><h3 class="sub">${t('rev.list')}</h3>
      ${revs.length ? `<ul class="revs">${revs.slice().reverse().map(r => `<li data-r="${r.id}"><div><b>${esc(r.label)}</b> <span class="muted small">${when(r.at)}</span>${r.note ? `<div>${esc(r.note)}</div>` : ''}</div>
        <div class="row"><button type="button" class="btn sm ghost" data-ra="cmp" data-help="rev.compare">${t('rev.compareNow')}</button><button type="button" class="btn sm" data-ra="restore" data-help="rev.restore">${t('restore')}</button><button type="button" class="btn sm ghost danger" data-ra="del" data-help="rev.delete">${t('delete')}</button></div></li>`).join('')}</ul>`
        : `<p class="muted">${t('rev.none')}</p>`}</section>
      ${revs.length ? `<section><h3 class="sub">${t('rev.compare')} ${q('rev.compare')}</h3><div class="two">${sel('cmpA', revs[revs.length - 1].id)}${sel('cmpB', 'current')}</div><div id="cmpOut"></div></section>` : ''}`,
    actions: [{ label: t('d.saveRev'), help: 'd.revision', onClick: () => { revisionDialog(id); return false; } }, { label: t('close'), main: true }],
    onOpen: box => {
      const snap = async k => (k === 'current' ? store.getDesign(id) : ((await store.revisions(id)).find(r => r.id === k) || {}).snapshot);
      const compare = async () => {
        const a = await snap($('#cmpA', box).value), b = await snap($('#cmpB', box).value), out = $('#cmpOut', box);
        if (!a || !b) return;
        const rows = FIELDS.filter(f => JSON.stringify(getPath(a, f.p)) !== JSON.stringify(getPath(b, f.p)));
        out.innerHTML = rows.length ? `<table class="tbl"><thead><tr><th>${t('rev.value')}</th><th>${esc($('#cmpA', box).selectedOptions[0].text.split(' · ')[0])}</th><th>${esc($('#cmpB', box).selectedOptions[0].text.split(' · ')[0])}</th></tr></thead>
          <tbody>${rows.map(f => `<tr><td>${t('f.' + f.p)}</td><td>${esc(fieldValueText(f, getPath(a, f.p)))}</td><td><b>${esc(fieldValueText(f, getPath(b, f.p)))}</b></td></tr>`).join('')}</tbody></table>`
          : `<p class="muted">${t('rev.same')}</p>`;
      };
      if ($('#cmpA', box)) { $('#cmpA', box).onchange = compare; $('#cmpB', box).onchange = compare; compare(); }
      box.querySelectorAll('[data-ra]').forEach(b => b.onclick = async () => {
        const rid = b.closest('[data-r]').dataset.r, r = revs.find(x => x.id === rid);
        if (b.dataset.ra === 'cmp') { $('#cmpA', box).value = rid; $('#cmpB', box).value = 'current'; compare(); $('#cmpOut', box).scrollIntoView({ block: 'nearest' }); }
        if (b.dataset.ra === 'restore') {
          if (await confirmDialog({ title: t('rev.restoreQ', { x: r.label }), message: t('rev.restoreMsg'), ok: t('restore') })) { await store.restoreRevision(rid); toast(t('rev.restored', { x: r.label }), { action: t('undo'), onAction: () => store.undo() }); }
        }
        if (b.dataset.ra === 'del') {
          if (await confirmDialog({ title: t('rev.deleteQ', { x: r.label }), message: t('rev.deleteMsg'), ok: t('delete'), danger: true })) { await store.deleteRevision(rid); toast(t('rev.deleted', { x: r.label })); showHistory(id); }
          else showHistory(id);
        }
      });
    }
  });
}
