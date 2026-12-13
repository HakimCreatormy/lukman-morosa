// Settings: language, theme, units, backup and restore, bringing in old designs, storage, reset, version.

import * as store from '../core/store.js';
import { state } from '../core/store.js';
import { t } from '../i18n/i18n.js';
import { esc, $, readFile } from '../core/util.js';
import { q, startTour } from '../help/help.js';
import { openDialog, confirmDialog, toast } from './dialog.js';
import { exportAll, inspect, importAll, resetAll } from '../core/backup.js';
import { readV2Local, importV2 } from '../core/migrate-v2.js';
import { usage } from '../core/db.js';
import { VERSION } from '../version.js';

let root = null;
const when = iso => { try { return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };

export function render(el) {
  root = el;
  const s = state.settings;
  const radio = (name, vals, cur, help, lab) => `<div class="seg" role="radiogroup" aria-label="${lab}" data-help="${help}">${vals.map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === cur}" data-set="${name}" data-val="${v}" data-help="${help}">${l}</button>`).join('')}</div>`;
  el.innerHTML = `<div class="page narrow">
    <div class="pagehead"><h1>${t('nav.settings')}</h1>${q('nav.settings')}</div>
    <section class="card pad"><h2>${t('set.display')}</h2>
      <div class="setrow"><span>${t('lang')}</span>${q('lang')}${radio('lang', [['en', 'English'], ['bm', 'Bahasa Malaysia']], s.lang, 'lang', t('lang'))}</div>
      <div class="setrow"><span>${t('theme')}</span>${q('theme')}${radio('theme', [['auto', t('theme.auto')], ['light', t('theme.light')], ['dark', t('theme.dark')]], s.theme, 'theme', t('theme'))}</div>
      <div class="setrow"><span>${t('units')}</span>${q('units')}${radio('unit', [['mm', 'mm'], ['cm', 'cm'], ['in', t('inches')]], s.unit, 'units', t('units'))}</div>
      <div class="setrow"><span>${t('set.denom')}</span>${q('set.denom')}${radio('denom', [['8', '1/8"'], ['16', '1/16"']], String(s.denom), 'set.denom', t('set.denom'))}</div>
    </section>
    <section class="card pad"><h2>${t('set.data')}</h2>
      <p class="muted small">${s.backupAt ? t('set.lastBackup', { d: when(s.backupAt) }) : t('set.noBackup')}</p>
      <div class="row wrap">
        <button type="button" class="btn main" id="bkBtn" data-help="set.backup">${t('set.backup')}</button>${q('set.backup')}
        <label class="btn" data-help="set.restore"><input type="file" accept=".json,application/json" id="rsFile" hidden>${t('set.restore')}</label>${q('set.restore')}
      </div>
      <div class="row wrap">
        <button type="button" class="btn" id="v2Btn" data-help="set.v2import">${t('set.v2import')}</button>${q('set.v2import')}
        <a class="btn ghost" href="v2/" data-help="set.v2open">${t('set.v2open')}</a>${q('set.v2open')}
      </div>
      <p class="muted small" id="usage" data-help="set.storage"></p>
    </section>
    <section class="card pad"><h2>${t('set.about')}</h2>
      <p>Morosa Designer <b>v${VERSION}</b></p>
      <div class="row wrap"><button type="button" class="btn" id="wnBtn" data-help="set.whatsnew">${t('whatsnew')}</button><button type="button" class="btn" id="tourBtn" data-help="set.tour">${t('help.tour')}</button></div>
    </section>
    <section class="card pad danger-zone"><h2>${t('set.danger')}</h2><p class="muted small">${t('set.resetText')}</p>
      <button type="button" class="btn danger" id="resetBtn" data-help="set.reset">${t('set.reset')}</button>${q('set.reset')}</section>
  </div>`;
  el.querySelectorAll('[data-set]').forEach(b => b.onclick = async () => {
    const k = b.dataset.set; let v = b.dataset.val; if (k === 'denom') v = +v;
    await store.setSetting(k, v); render(el); el.querySelector(`[data-set="${k}"][data-val="${b.dataset.val}"]`)?.focus();
  });
  $('#bkBtn').onclick = async () => { const r = await exportAll(); toast(t('set.backupDone', { n: r.designs })); render(el); };
  $('#rsFile').onchange = e => restoreFile(e.target.files[0]);
  $('#v2Btn').onclick = async () => {
    const data = await readV2Local();
    if (!data) { toast(t('set.v2none')); return; }
    showImportReport(await importV2(data));
  };
  $('#wnBtn').onclick = () => import('../app.js').then(m => m.showWhatsNew());
  $('#tourBtn').onclick = () => startTour(true);
  $('#resetBtn').onclick = async () => {
    if (await confirmDialog({ title: t('set.reset'), message: t('set.resetMsg'), ok: t('set.reset'), danger: true, typed: 'DELETE' })) { await resetAll(); toast(t('set.resetDone')); location.hash = '#/'; }
  };
  usage().then(u => { const el2 = $('#usage'); if (el2 && u && u.usage != null) el2.textContent = t('set.usage', { a: (u.usage / 1048576).toFixed(1), b: u.quota ? Math.round(u.quota / 1048576) : '?' }); });
}

async function restoreFile(file) {
  if (!file) return;
  let json;
  try { json = JSON.parse(await readFile(file)); } catch (e) { toast(t('set.badFile')); return; }
  const info = inspect(json);
  if (!info) { toast(t('set.badFile')); return; }
  const ok = await confirmDialog({ title: t('set.restore'), message: t('set.restoreMsg', { kind: info.kind === 'v2' ? t('set.kindV2') : t('set.kindV3'), d: info.designs, n: info.notes, r: info.revisions, p: info.photos, when: info.exported ? when(info.exported) : '?' }), ok: t('set.restoreGo') });
  if (!ok) return;
  try {
    const res = await importAll(json);
    if (res.kind === 'v2') showImportReport(res.report);
    else toast(t('set.restoreDone', { n: info.designs }));
  } catch (e) { console.error(e); toast(t('set.restoreFail')); }
  if (root && location.hash.startsWith('#/settings')) render(root);
}

// Shown after old-Designer data is brought in.
export function showImportReport(r, onClose) {
  openDialog({
    title: t('imp.title'), help: q('set.v2import'),
    body: `<p>${t('imp.lead')}</p><ul><li>${t('imp.designs', { n: r.designs })}</li><li>${t('imp.revisions', { n: r.revisions })}</li><li>${t('imp.photos', { n: r.photos })}</li><li>${t('imp.notes', { n: r.notes })}</li>${r.rates ? `<li>${t('imp.rates')}</li>` : ''}${r.skipped ? `<li>${t('imp.skipped', { n: r.skipped })}</li>` : ''}</ul>
      ${r.guesses.length ? `<p class="warnbox">${t('imp.guesses', { x: esc(r.guesses.join(', ')) })}</p>` : ''}<p class="muted small">${t('imp.safe')}</p>`,
    actions: [{ label: t('imp.ok'), main: true }],
    onClose
  });
}
export function update(what) { if ((what === 'all' || what === 'settings') && root && location.hash.startsWith('#/settings')) render(root); }
