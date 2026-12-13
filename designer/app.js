// Morosa Designer v3: app start-up, header, page switching and keyboard shortcuts.

import * as store from './core/store.js';
import { state } from './core/store.js';
import { setLang, t, getLang, has } from './i18n/i18n.js';
import { $, $$, esc } from './core/util.js';
import { initHelp, setHelpMode, showHelpCentre, startTour, hideHelp } from './help/help.js';
import { toast, dialogOpen, closeDialog, openDialog } from './ui/dialog.js';
import { VERSION, CHANGELOG } from './version.js';
import { readV2Local, importV2 } from './core/migrate-v2.js';
import { kvGet } from './core/db.js';
import * as library from './ui/library.js';
import * as design from './ui/design.js';
import * as notes from './ui/notes.js';
import * as standards from './ui/standards.js';
import * as settings from './ui/settings.js';
import { pickLang } from './i18n/i18n.js';

const PAGES = { library, design, notes, standards, settings };
let page = null, pageName = '';

/* ---------- header ---------- */
function paintHeader() {
  $('#verBtn').textContent = 'v' + VERSION;
  $('#verBtn').setAttribute('aria-label', t('whatsnew') + ' v' + VERSION);
  for (const a of $$('[data-nav]')) a.textContent = t('nav.' + a.dataset.nav);
  $('#undoBtn').setAttribute('aria-label', t('undo')); $('#redoBtn').setAttribute('aria-label', t('redo'));
  $('#unitSel').value = state.settings.unit; $('#unitSel').setAttribute('aria-label', t('units'));
  $('#langBtn').textContent = getLang() === 'en' ? 'BM' : 'EN';
  $('#langBtn').setAttribute('aria-label', getLang() === 'en' ? 'Tukar ke Bahasa Malaysia' : 'Switch to English');
  const th = state.settings.theme;
  $('#themeBtn').innerHTML = th === 'dark' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>' : th === 'light' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/></svg>';
  $('#themeBtn').setAttribute('aria-label', t('theme.' + th));
  $('#themeBtn').title = t('theme.' + th);
  $('#helpModeBtn').setAttribute('aria-label', t('helpmode')); $('#helpModeBtn').title = t('helpmode');
  $('#helpModeBtn').setAttribute('aria-pressed', state.settings.helpMode ? 'true' : 'false');
  $('#helpBtn').textContent = t('help');
  const hm = { centre: 'help.centre', shortcuts: 'help.tab.shortcuts', glossary: 'help.tab.glossary', tour: 'help.tour', whatsnew: 'whatsnew' };
  for (const b of $$('[data-hm]')) b.textContent = t(hm[b.dataset.hm]);
  $('#toCatalog').textContent = t('catalog'); $('#toCatalog').title = t('catalogTitle');
  $('.skip').textContent = t('skip');
  paintHistory(); paintSave();
}
function paintHistory() {
  const u = $('#undoBtn'), r = $('#redoBtn');
  u.disabled = !store.canUndo(); r.disabled = !store.canRedo();
  u.title = t('undo') + ' (Ctrl+Z)'; r.title = t('redo') + ' (Ctrl+Y)';
}
function paintSave() {
  const el = $('#saveState');
  if (state.error) { el.textContent = state.error === 'quota' ? t('save.full') : t('save.error'); el.className = 'savestate bad'; return; }
  el.textContent = state.saving ? t('save.saving') : state.lastSaved ? t('save.saved') : t('save.device');
  el.className = 'savestate' + (state.saving ? ' busy' : '');
}
function applyTheme() {
  document.documentElement.dataset.theme = state.settings.theme;
  try { localStorage.setItem('md3-theme', state.settings.theme); } catch (e) {}
}

/* ---------- pages ---------- */
function parse() {
  const h = (location.hash || '#/').slice(2).split('/');
  if (h[0] === 'd' && h[1]) return ['design', { id: h[1], group: h[2] || 'overall' }];
  if (h[0] === 'notes') return ['notes', { id: h[1] }];
  if (h[0] === 'standards') return ['standards', {}];
  if (h[0] === 'settings') return ['settings', {}];
  return ['library', {}];
}
function route() {
  hideHelp();
  const [name, params] = parse();
  if (page && page.leave) page.leave();
  page = PAGES[name]; pageName = name;
  for (const a of $$('[data-nav]')) a.toggleAttribute('aria-current', a.dataset.nav === (name === 'design' ? 'library' : name));
  if (a11yFocus) $('#app').focus({ preventScroll: true });
  page.render($('#app'), params);
}
let a11yFocus = false;
function rerender() { const [, params] = parse(); page && page.render($('#app'), params); }

/* ---------- what's new ---------- */
export function showWhatsNew() {
  openDialog({
    title: t('whatsnew'),
    body: CHANGELOG.map(c => `<section class="log"><h3>${esc(c.version)} · ${esc(pickLang(c.title))}</h3><p class="muted small">${esc(c.date)}</p><ul>${pickLang(c.items).map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')
  });
}

/* ---------- keyboard ---------- */
function typing(e) { const el = e.target; return el.matches && el.matches('input, textarea, select, [contenteditable]'); }
function onKey(e) {
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'z' && !e.shiftKey) { if (typing(e) && e.target.dataset.dirty === '1') return; e.preventDefault(); doUndo(); return; }
  if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { if (typing(e) && e.target.dataset.dirty === '1') return; e.preventDefault(); doRedo(); return; }
  if (mod && k === 's') { e.preventDefault(); if (pageName === 'design' && page.saveRevision) page.saveRevision(); else toast(t('save.auto')); return; }
  if (e.key === 'F1') { e.preventDefault(); showHelpCentre(); return; }
  if (e.key === 'Escape') { hideHelp(); const m = $('#helpMenu'); if (!m.hidden) toggleMenu(false); return; }
  if (mod || e.altKey || typing(e) || dialogOpen()) return;
  if (e.key === '?') { e.preventDefault(); showHelpCentre('shortcuts'); return; }
  if (k === 'h') { e.preventDefault(); setHelpMode(!state.settings.helpMode); paintHeader(); toast(state.settings.helpMode ? t('helpmode.on') : t('helpmode.off')); return; }
  if (page && page.key && page.key(e)) e.preventDefault();
}
function doUndo() {
  const e = store.undo();
  if (!e) { toast(t('undo.none')); return; }
  toast(t('undone', { x: label(e.label) }));
  afterHistory(e);
}
function doRedo() {
  const e = store.redo();
  if (!e) { toast(t('redo.none')); return; }
  toast(t('redone', { x: label(e.label) }));
  afterHistory(e);
}
function label(l) { const k = 'f.' + l, c = 'change.' + String(l).split(' ')[0]; return has(k) ? t(k) : has(c) ? t(c) : t('change.edit'); }
function afterHistory(e) {
  // If the design we are looking at was removed or created by the undo, move to a sensible page.
  if (pageName === 'design' && !store.getDesign(e.id)) location.hash = '#/';
  else rerender();
}

/* ---------- help menu ---------- */
function toggleMenu(open) {
  const m = $('#helpMenu'), b = $('#helpBtn');
  m.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) m.querySelector('button').focus();
}

/* ---------- start ---------- */
async function firstRunImport() {
  const meta = (await kvGet('meta')) || {};
  if (meta.v2Checked) return;
  const data = await readV2Local();
  if (!data) { const { kvSet } = await import('./core/db.js'); await kvSet('meta', Object.assign(meta, { v2Checked: new Date().toISOString() })); return; }
  const r = await importV2(data);
  settings.showImportReport(r, () => startTour());
}

async function boot() {
  try { await store.load(); }
  catch (e) {
    $('#app').innerHTML = `<div class="empty"><h2>Storage could not open</h2><p>${esc(e.message || e)}</p><p>Close other Morosa Designer tabs and reload. If you are in a private window, open a normal window.</p></div>`;
    return;
  }
  setLang(state.settings.lang); applyTheme();
  initHelp();
  paintHeader();
  store.on(what => {
    if (what === 'saving' || what === 'saved') { paintSave(); return; }
    paintHistory();
    if (what === 'settings') { setLang(state.settings.lang); applyTheme(); paintHeader(); }
    if (what === 'all') rerender();
    if (page && page.update) page.update(what);
  });
  // header actions
  $('#undoBtn').onclick = doUndo; $('#redoBtn').onclick = doRedo;
  $('#unitSel').onchange = e => store.setSetting('unit', e.target.value).then(rerender);
  $('#langBtn').onclick = () => store.setSetting('lang', getLang() === 'en' ? 'bm' : 'en').then(rerender);
  $('#themeBtn').onclick = () => { const order = ['auto', 'light', 'dark']; store.setSetting('theme', order[(order.indexOf(state.settings.theme) + 1) % 3]); };
  $('#helpModeBtn').onclick = () => { setHelpMode(!state.settings.helpMode); paintHeader(); toast(state.settings.helpMode ? t('helpmode.on') : t('helpmode.off')); };
  $('#verBtn').onclick = showWhatsNew;
  $('#helpBtn').onclick = e => { e.stopPropagation(); toggleMenu($('#helpMenu').hidden); };
  $('#helpMenu').addEventListener('click', e => {
    const b = e.target.closest('[data-hm]'); if (!b) return;
    toggleMenu(false);
    ({ centre: () => showHelpCentre(), shortcuts: () => showHelpCentre('shortcuts'), glossary: () => showHelpCentre('glossary'), tour: () => startTour(true), whatsnew: showWhatsNew })[b.dataset.hm]();
  });
  document.addEventListener('click', e => { if (!e.target.closest('.menuwrap')) toggleMenu(false); });
  addEventListener('keydown', onKey);
  addEventListener('hashchange', () => { a11yFocus = true; route(); });
  route();
  await firstRunImport();
  if (!state.settings.tourDone && !dialogOpen()) startTour();
  else if (state.settings.seenVersion && state.settings.seenVersion !== VERSION) toast(t('updated', { v: VERSION }), { action: t('whatsnew'), onAction: showWhatsNew, ms: 8000 });
  if (state.settings.seenVersion !== VERSION) store.setSetting('seenVersion', VERSION);
  // Offline use after the first visit.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
