// Help system: "?" buttons, Help mode, Help centre (search, shortcuts, glossary) and the guided tour.

import { TOPICS, GLOSSARY, SHORTCUTS } from './topics.js';
import { t, getLang } from '../i18n/i18n.js';
import { esc, $ } from '../core/util.js';
import { state, setSetting } from '../core/store.js';
import { openDialog, closeDialog } from '../ui/dialog.js';

export function topic(key) {
  const tp = TOPICS[key];
  if (!tp) return null;
  return tp[getLang()] || tp.en;
}
// The small ? button placed next to tools, panels and fields.
export const q = (key, label = '') => TOPICS[key] ? `<button type="button" class="q" data-q="${key}" aria-label="${esc(t('help.about', { x: label || topic(key).title }))}">?</button>` : '';

function topicHTML(key) {
  const tp = topic(key); if (!tp) return '';
  return `<h3>${esc(tp.title)}</h3><p>${esc(tp.what)}</p>${tp.when && tp.when !== '—' ? `<p><b>${t('help.when')}</b> ${esc(tp.when)}</p>` : ''}${tp.eg && tp.eg !== '—' ? `<p class="eg"><b>${t('help.example')}</b> ${esc(tp.eg)}</p>` : ''}`;
}

/* ---------- popover ---------- */
let pop = null, popFor = null;
export function showHelp(key, anchor) {
  if (!TOPICS[key]) return;
  hideHelp();
  pop = document.createElement('div');
  pop.className = 'helppop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', topic(key).title);
  pop.innerHTML = topicHTML(key) + `<div class="row end"><button type="button" class="btn sm ghost" data-a="help-close">${t('close')}</button></div>`;
  (document.querySelector('dialog[open]') || document.body).appendChild(pop);
  popFor = anchor;
  place(pop, anchor);
  pop.querySelector('button').focus({ preventScroll: true });
}
export function hideHelp() { if (pop) { pop.remove(); pop = null; if (popFor && popFor.focus && document.contains(popFor)) popFor.focus({ preventScroll: true }); popFor = null; } }
function place(el, anchor) {
  const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 3, bottom: innerHeight / 3 };
  const w = Math.min(340, innerWidth - 24);
  el.style.width = w + 'px';
  let x = Math.min(Math.max(12, r.left + (r.right - r.left) / 2 - w / 2), innerWidth - w - 12);
  let y = r.bottom + 10;
  const h = el.offsetHeight;
  if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 10);
  el.style.left = x + 'px'; el.style.top = y + 'px';
}

/* ---------- help mode ---------- */
export function setHelpMode(on) {
  document.body.classList.toggle('helpmode', !!on);
  setSetting('helpMode', !!on);
  const b = $('#helpModeBtn'); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (!on) { hideHelp(); hideTip(); }
}
const keyOf = el => { const h = el.closest('[data-help],[data-q]'); return h ? h.dataset.help || h.dataset.q : null; };
let tip = null, tipTimer = 0;
function hideTip() { clearTimeout(tipTimer); if (tip) { tip.remove(); tip = null; } }

export function initHelp() {
  // ? buttons
  document.addEventListener('click', e => {
    const qb = e.target.closest('[data-q]');
    if (qb && !document.body.classList.contains('helpmode')) { e.preventDefault(); e.stopPropagation(); pop && popFor === qb ? hideHelp() : showHelp(qb.dataset.q, qb); return; }
    if (e.target.closest('[data-a="help-close"]')) { hideHelp(); return; }
    if (pop && !e.target.closest('.helppop')) hideHelp();
  }, true);
  // Help mode: tapping anything explains it instead of doing it.
  const intercept = e => {
    if (!document.body.classList.contains('helpmode')) return;
    if (e.target.closest('#helpModeBtn, .helppop, .tour, dialog')) return;
    const key = keyOf(e.target);
    e.preventDefault(); e.stopPropagation();
    if (e.type !== 'click') return;
    if (key) showHelp(key, e.target.closest('[data-help],[data-q]'));
    else showHelpCentre();
  };
  document.addEventListener('click', intercept, true);
  document.addEventListener('pointerdown', e => { if (document.body.classList.contains('helpmode') && !e.target.closest('#helpModeBtn, .helppop, .tour, dialog') && e.target.closest('input,select,textarea')) e.preventDefault(); }, true);
  document.addEventListener('focusin', e => { if (document.body.classList.contains('helpmode') && !e.target.closest('#helpModeBtn, .helppop, .tour, dialog') && e.target.matches('input,select,textarea')) { e.target.blur(); const k = keyOf(e.target); if (k) showHelp(k, e.target); } }, true);
  // Hover tips in help mode (mouse and pen).
  document.addEventListener('pointerover', e => {
    if (!document.body.classList.contains('helpmode') || e.pointerType === 'touch') return;
    const el = e.target.closest('[data-help],[data-q]'); hideTip();
    if (!el || pop) return;
    const tp = topic(el.dataset.help || el.dataset.q); if (!tp) return;
    tipTimer = setTimeout(() => { tip = document.createElement('div'); tip.className = 'helptip'; tip.innerHTML = `<b>${esc(tp.title)}</b><br>${esc(tp.what)}`; document.body.appendChild(tip); place(tip, el); }, 350);
  });
  document.addEventListener('pointerout', e => { if (tip && !e.relatedTarget?.closest?.('[data-help],[data-q]')) hideTip(); });
  addEventListener('scroll', () => { hideTip(); }, true);
  if (state.settings.helpMode) document.body.classList.add('helpmode');
}

/* ---------- Help centre ---------- */
export function showHelpCentre(tab = 'topics', query = '') {
  const L = getLang() === 'bm' ? 2 : 1;
  const tabs = ['topics', 'shortcuts', 'glossary'];
  openDialog({
    title: t('help.centre'), wide: true,
    body: `<div class="tabs" role="tablist">${tabs.map(x => `<button type="button" role="tab" class="tab" data-tab="${x}" aria-selected="${x === tab}">${t('help.tab.' + x)}</button>`).join('')}</div>
      <div data-pane="topics" ${tab !== 'topics' ? 'hidden' : ''}><input class="input" type="search" id="helpSearch" placeholder="${t('help.search')}" value="${esc(query)}" aria-label="${t('help.search')}"><div id="helpResults" class="helplist"></div></div>
      <div data-pane="shortcuts" ${tab !== 'shortcuts' ? 'hidden' : ''}><table class="tbl"><tbody>${SHORTCUTS.map(s => `<tr><td><kbd>${esc(s[0])}</kbd></td><td>${esc(s[L])}</td></tr>`).join('')}</tbody></table></div>
      <div data-pane="glossary" ${tab !== 'glossary' ? 'hidden' : ''}><input class="input" type="search" id="glossSearch" placeholder="${t('help.searchGloss')}" aria-label="${t('help.searchGloss')}"><dl id="glossList" class="gloss"></dl></div>`,
    actions: [{ label: t('help.tour'), onClick: () => { closeDialog(); startTour(true); } }, { label: t('close'), main: true }],
    onOpen(box) {
      const renderTopics = () => {
        const s = $('#helpSearch', box).value.trim().toLowerCase();
        const keys = Object.keys(TOPICS).filter(k => { const tp = topic(k); return !s || (tp.title + ' ' + tp.what + ' ' + tp.eg + ' ' + tp.when).toLowerCase().includes(s); });
        $('#helpResults', box).innerHTML = keys.length ? keys.map(k => `<details><summary>${esc(topic(k).title)}</summary>${topicHTML(k).replace(/<h3>.*?<\/h3>/, '')}</details>`).join('') : `<p class="muted">${t('help.none')}</p>`;
      };
      const renderGloss = () => {
        const s = $('#glossSearch', box).value.trim().toLowerCase();
        $('#glossList', box).innerHTML = GLOSSARY.filter(g => !s || (g[0] + g[L]).toLowerCase().includes(s)).map(g => `<dt>${esc(g[0])}</dt><dd>${esc(g[L])}</dd>`).join('') || `<p class="muted">${t('help.none')}</p>`;
      };
      $('#helpSearch', box).addEventListener('input', renderTopics);
      $('#glossSearch', box).addEventListener('input', renderGloss);
      box.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
        box.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b));
        box.querySelectorAll('[data-pane]').forEach(p => (p.hidden = p.dataset.pane !== b.dataset.tab));
      }));
      renderTopics(); renderGloss();
      setTimeout(() => (tab === 'glossary' ? $('#glossSearch', box) : tab === 'topics' ? $('#helpSearch', box) : box.querySelector('[data-tab]')).focus(), 30);
    }
  });
}

/* ---------- guided tour ---------- */
const TOUR = [
  { sel: '.brand', key: 'tour.welcome' },
  { sel: '[data-nav="library"]', key: 'tour.library' },
  { sel: '#newBtn', key: 'tour.new' },
  { sel: '#unitSel', key: 'tour.units' },
  { sel: '#undoBtn', key: 'tour.undo' },
  { sel: '#helpModeBtn', key: 'tour.helpmode' },
  { sel: '#helpBtn', key: 'tour.help' },
  { sel: '[data-nav="standards"]', key: 'tour.standards' },
  { sel: '[data-nav="settings"]', key: 'tour.settings' }
];
let tourBox = null;
export function startTour(force = false) {
  if (!force && state.settings.tourDone) return;
  if (location.hash && location.hash !== '#/' ) location.hash = '#/';
  let i = 0;
  const end = () => { tourBox && tourBox.remove(); tourBox = null; document.querySelectorAll('.tour-target').forEach(e => e.classList.remove('tour-target')); setSetting('tourDone', true); removeEventListener('keydown', onKey, true); };
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); end(); } if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); };
  addEventListener('keydown', onKey, true);
  const show = n => {
    if (n < 0) return; if (n >= TOUR.length) return end();
    i = n;
    document.querySelectorAll('.tour-target').forEach(e => e.classList.remove('tour-target'));
    let el = $(TOUR[i].sel);
    if (el && el.offsetParent === null) { const m = document.querySelector('.menuwrap'); el = m && m.offsetParent ? m : null; }
    if (el) { el.classList.add('tour-target'); el.scrollIntoView({ block: 'nearest' }); }
    if (!tourBox) { tourBox = document.createElement('div'); tourBox.className = 'tour'; tourBox.setAttribute('role', 'dialog'); tourBox.setAttribute('aria-live', 'polite'); document.body.appendChild(tourBox); }
    tourBox.innerHTML = `<p class="muted small">${t('tour.step', { n: i + 1, of: TOUR.length })}</p><p>${esc(t(TOUR[i].key))}</p>
      <div class="row"><button type="button" class="btn sm ghost" data-t="skip">${t('tour.skip')}</button><span class="grow"></span>
      ${i ? `<button type="button" class="btn sm" data-t="back">${t('back')}</button>` : ''}
      <button type="button" class="btn sm main" data-t="next">${i === TOUR.length - 1 ? t('tour.done') : t('next')}</button></div>`;
    tourBox.querySelector('[data-t="skip"]').onclick = end;
    tourBox.querySelector('[data-t="next"]').onclick = () => show(i + 1);
    const b = tourBox.querySelector('[data-t="back"]'); if (b) b.onclick = () => show(i - 1);
    place(tourBox, el);
    tourBox.querySelector('[data-t="next"]').focus({ preventScroll: true });
  };
  show(0);
}
