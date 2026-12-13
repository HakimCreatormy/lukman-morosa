// App state: designs, notes, settings and My Standards, with undo/redo, autosave and revisions.
// Every change goes through this file so it can be undone and is saved to the device.

import * as db from './db.js';
import { clone, uid, setPath, getPath, debounce } from './util.js';
import { newDesign, normalize, migrate } from './schema.js';
import { defaultStandards, defaultSettings } from './defaults.js';

export const state = { designs: new Map(), notes: [], settings: defaultSettings(), standards: defaultStandards(), saving: false, lastSaved: null, error: '' };

const listeners = new Set();
export const on = fn => (listeners.add(fn), () => listeners.delete(fn));
const emit = what => listeners.forEach(fn => { try { fn(what); } catch (e) { console.error(e); } });

/* ---------- loading ---------- */
export async function load() {
  const [designs, notes, settings, standards] = await Promise.all([db.all('designs'), db.all('notes'), db.kvGet('settings'), db.kvGet('standards')]);
  state.designs = new Map();
  const upgraded = [];
  for (const d of designs) {
    const m = migrate(d);
    state.designs.set(m.id, m);
    if ((d.schema || 1) !== m.schema) upgraded.push(m);
  }
  if (upgraded.length) await db.putMany('designs', upgraded);
  state.notes = notes.sort((a, b) => (b.updated || '').localeCompare(a.updated || ''));
  if (settings) state.settings = Object.assign(defaultSettings(), settings);
  if (standards) state.standards = mergeStandards(standards);
  await db.kvSet('meta', Object.assign((await db.kvGet('meta')) || {}, { dbVersion: db.DB_VERSION, opened: new Date().toISOString() }));
  db.persist();
}
function mergeStandards(s) {
  const d = defaultStandards();
  for (const k of Object.keys(d)) if (s[k] && typeof d[k] === 'object') d[k] = Object.assign(d[k], s[k]);
  d.verified = Object.assign({}, s.verified || {});
  return d;
}

/* ---------- saving ---------- */
const dirty = new Set();
const flushSave = debounce(async () => {
  const ids = [...dirty]; dirty.clear();
  if (!ids.length) return;
  state.saving = true; emit('saving');
  try {
    await db.putMany('designs', ids.map(id => state.designs.get(id)).filter(Boolean));
    state.lastSaved = new Date(); state.error = '';
  } catch (e) {
    ids.forEach(id => dirty.add(id));
    state.error = e && e.name === 'QuotaExceededError' ? 'quota' : 'write';
    console.error(e);
  }
  state.saving = false; emit('saved');
}, 150);
function queueSave(id) { dirty.add(id); state.saving = true; emit('saving'); flushSave(); }
export function saveNow() { flushSave.flush(); }
addEventListener('pagehide', () => saveNow());
addEventListener('beforeunload', () => saveNow());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });

/* ---------- undo / redo ---------- */
// Each entry holds the whole design before and after, so any kind of change can be undone.
const undoStack = [], redoStack = [];
const MAX_UNDO = 200;
let lastKey = '', lastTime = 0;
function record(id, before, after, label, key) {
  const now = Date.now();
  const top = undoStack[undoStack.length - 1];
  // Typing in the same field within 1.5 s counts as one step.
  if (key && key === lastKey && top && top.id === id && now - lastTime < 1500) top.after = clone(after);
  else { undoStack.push({ id, before: clone(before), after: clone(after), label }); if (undoStack.length > MAX_UNDO) undoStack.shift(); }
  lastKey = key || ''; lastTime = now;
  redoStack.length = 0;
}
function applySnap(id, snap) {
  if (snap == null) state.designs.delete(id); else state.designs.set(id, clone(snap));
  if (snap == null) db.del('designs', id).catch(console.error); else queueSave(id);
}
export const canUndo = () => undoStack.length > 0;
export const canRedo = () => redoStack.length > 0;
export const undoLabel = () => (undoStack.length ? undoStack[undoStack.length - 1].label : '');
export const redoLabel = () => (redoStack.length ? redoStack[redoStack.length - 1].label : '');
export function undo() {
  const e = undoStack.pop(); if (!e) return null;
  applySnap(e.id, e.before); redoStack.push(e); lastKey = '';
  emit('history'); return e;
}
export function redo() {
  const e = redoStack.pop(); if (!e) return null;
  applySnap(e.id, e.after); undoStack.push(e); lastKey = '';
  emit('history'); return e;
}

/* ---------- designs ---------- */
export const designs = () => [...state.designs.values()];
export const getDesign = id => state.designs.get(id);

export function createDesign(opts = {}) {
  const d = newDesign({ ...opts, std: state.standards });
  if (opts.from) Object.assign(d, clone(opts.from), { id: d.id, name: opts.name || d.name, created: d.created, updated: d.updated, status: 'idea' });
  state.designs.set(d.id, d);
  record(d.id, null, d, 'create');
  queueSave(d.id); emit('designs');
  return d;
}
export function duplicate(id) {
  const src = getDesign(id); if (!src) return null;
  return createDesign({ from: src, name: src.name + ' copy' });
}

// Change one field. key groups quick repeated edits (typing) into one undo step.
export function edit(id, path, value, key) {
  const d = getDesign(id); if (!d) return;
  if (JSON.stringify(getPath(d, path)) === JSON.stringify(value)) return;
  const before = clone(d);
  setPath(d, path, value);
  const n = normalize(d); n.updated = new Date().toISOString();
  state.designs.set(id, n);
  record(id, before, n, path, key || path);
  queueSave(id); emit('design');
}
// Replace a whole design (restore a revision, import a scan).
export function replace(id, next, label = 'replace') {
  const before = clone(getDesign(id) || null);
  const n = normalize(clone(next)); n.id = id; n.updated = new Date().toISOString();
  state.designs.set(id, n);
  record(id, before, n, label);
  queueSave(id); emit('design');
}
// Deleting moves a design to Recently deleted; it can be restored or removed for good.
export function trash(id) { const d = getDesign(id); if (!d) return; const before = clone(d); d.deleted = new Date().toISOString(); record(id, before, d, 'delete'); queueSave(id); emit('designs'); }
export function untrash(id) { const d = getDesign(id); if (!d) return; const before = clone(d); delete d.deleted; record(id, before, d, 'restore'); queueSave(id); emit('designs'); }
export async function destroy(id) {
  state.designs.delete(id);
  for (let i = undoStack.length - 1; i >= 0; i--) if (undoStack[i].id === id) undoStack.splice(i, 1);
  for (let i = redoStack.length - 1; i >= 0; i--) if (redoStack[i].id === id) redoStack.splice(i, 1);
  await db.del('designs', id);
  for (const r of await db.byIndex('revisions', 'design', id)) await db.del('revisions', r.id);
  emit('designs');
}

/* ---------- revisions ---------- */
export async function revisions(designId) {
  return (await db.byIndex('revisions', 'design', designId)).sort((a, b) => a.at.localeCompare(b.at));
}
export async function saveRevision(designId, note = '', auto = false) {
  const d = getDesign(designId); if (!d) return null;
  const list = await revisions(designId);
  const nums = list.filter(r => !r.auto).length;
  const r = { id: uid('r'), designId, at: new Date().toISOString(), label: auto ? 'Auto' : 'R' + (nums + 1), note, auto, snapshot: clone(d) };
  await db.put('revisions', r);
  emit('revisions'); return r;
}
export async function restoreRevision(revId) {
  const r = await db.get('revisions', revId); if (!r) return;
  await saveRevision(r.designId, 'Before restoring ' + r.label, true);
  const snap = migrate(r.snapshot);
  const cur = getDesign(r.designId);
  replace(r.designId, Object.assign(snap, { name: cur ? cur.name : snap.name, created: cur ? cur.created : snap.created }), 'restore ' + r.label);
}
export async function deleteRevision(revId) { await db.del('revisions', revId); emit('revisions'); }

/* ---------- photos and other files ---------- */
export async function addAsset(dataUrl, kind = 'photo', name = '') {
  const a = { id: uid('a'), kind, name, data: dataUrl, created: new Date().toISOString() };
  await db.put('assets', a); return a.id;
}
export const getAsset = id => db.get('assets', id);
export async function removeAsset(id) { await db.del('assets', id); }

/* ---------- notes (knowledge) ---------- */
export async function saveNote(n) {
  n = Object.assign({ id: uid('n'), topic: '', title: '', body: '', designs: [] }, n, { updated: new Date().toISOString() });
  await db.put('notes', n);
  const i = state.notes.findIndex(x => x.id === n.id);
  if (i < 0) state.notes.unshift(n); else state.notes[i] = n;
  emit('notes'); return n;
}
export async function deleteNote(id) { await db.del('notes', id); state.notes = state.notes.filter(n => n.id !== id); emit('notes'); }

/* ---------- settings and My Standards ---------- */
export async function setSetting(k, v) { state.settings[k] = v; await db.kvSet('settings', state.settings); emit('settings'); }
export async function setStandard(path, v) {
  setPath(state.standards, path, v);
  await db.kvSet('standards', state.standards); emit('standards');
}
export async function setVerified(path, yes) {
  state.standards.verified = state.standards.verified || {};
  if (yes) state.standards.verified[path] = true; else delete state.standards.verified[path];
  await db.kvSet('standards', state.standards); emit('standards');
}
export async function resetStandards() { state.standards = defaultStandards(); await db.kvSet('standards', state.standards); emit('standards'); }

// After an import or reset, reload everything from the device.
export async function reload() { undoStack.length = 0; redoStack.length = 0; await load(); emit('all'); }
