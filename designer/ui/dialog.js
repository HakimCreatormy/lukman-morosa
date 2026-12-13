// Dialogs and short messages. No browser pop-ups: everything is drawn in the page.
import { esc } from '../core/util.js';
import { t } from '../i18n/i18n.js';

let dlg = null;
export function openDialog({ title, body, actions = [{ label: t('close'), main: true }], wide = false, onOpen, onClose, help }) {
  closeDialog();
  dlg = document.createElement('dialog');
  dlg.className = 'dlg' + (wide ? ' wide' : '');
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<form method="dialog" class="dlg-in"><header><h2>${esc(title)}</h2>${help || ''}<button type="button" class="iconbtn" data-x aria-label="${t('close')}">✕</button></header>
    <div class="dlg-body">${body}</div>
    <footer>${actions.map((a, i) => `<button type="${a.submit ? 'submit' : 'button'}" class="btn ${a.main ? 'main' : ''} ${a.danger ? 'danger' : ''}" data-i="${i}" ${a.id ? `id="${a.id}"` : ''} ${a.help ? `data-help="${a.help}"` : ''}>${esc(a.label)}</button>`).join('')}</footer></form>`;
  document.body.appendChild(dlg);
  const box = dlg;
  box.addEventListener('click', async e => {
    if (e.target === box) { closeDialog(); return; }
    if (e.target.closest('[data-x]')) { closeDialog(); return; }
    const b = e.target.closest('footer [data-i]'); if (!b) return;
    e.preventDefault();
    const a = actions[+b.dataset.i];
    if (a.onClick) { const r = await a.onClick(box); if (r === false) return; }
    if (!a.keepOpen) closeDialog();
  });
  box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const i = actions.findIndex(a => a.submit); if (i >= 0) box.querySelector(`[data-i="${i}"]`).click(); });
  box.addEventListener('close', () => { if (dlg === box) dlg = null; box.remove(); onClose && onClose(); });
  box.showModal();
  onOpen && onOpen(box);
  return box;
}
export function closeDialog() { if (dlg) { const d = dlg; dlg = null; if (d.open) d.close(); else d.remove(); } }
export const dialogOpen = () => !!dlg;

// Ask before something that cannot be undone. typed: a word the person must type to confirm.
export function confirmDialog({ title, message, ok, danger = false, typed = '' }) {
  return new Promise(res => {
    let done = false;
    openDialog({
      title,
      body: `<p>${message}</p>${typed ? `<label class="field"><span>${t('typeToConfirm', { w: esc(typed) })}</span><input class="input" id="typedConfirm" autocomplete="off" autocapitalize="characters"></label>` : ''}`,
      actions: [{ label: t('cancel') }, { label: ok, main: !danger, danger, id: 'confirmOk', onClick: box => { if (typed && box.querySelector('#typedConfirm').value.trim().toUpperCase() !== typed) { box.querySelector('#typedConfirm').classList.add('bad'); return false; } done = true; res(true); } }],
      onOpen: box => { const i = box.querySelector('#typedConfirm'); (i || box.querySelector('#confirmOk')).focus(); },
      onClose: () => { if (!done) res(false); }
    });
  });
}

let toastTimer = 0;
export function toast(msg, { action, onAction, ms = 4200 } = {}) {
  let el = document.getElementById('toast');
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" class="btn sm">${esc(action)}</button>` : ''}`;
  el.classList.add('show');
  if (action) el.querySelector('button').onclick = () => { el.classList.remove('show'); onAction && onAction(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
