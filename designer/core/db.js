// IndexedDB storage for Morosa Designer v3.
// One database, one store per kind of data. The database version only goes up; every upgrade
// step below runs in order, so a device that skipped versions still ends up with every store.

export const DB_NAME = 'morosa-studio';
export const DB_VERSION = 1;
export const STORES = ['designs', 'revisions', 'assets', 'notes', 'library', 'kv'];

const UPGRADES = {
  1(db) {
    db.createObjectStore('designs', { keyPath: 'id' });
    const r = db.createObjectStore('revisions', { keyPath: 'id' });
    r.createIndex('design', 'designId');
    db.createObjectStore('assets', { keyPath: 'id' });
    db.createObjectStore('notes', { keyPath: 'id' });
    db.createObjectStore('library', { keyPath: 'id' });
    db.createObjectStore('kv');
  }
  // 2(db, tx) { ... }  future steps go here, never edit an old one.
};

let dbp = null;
export function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((ok, no) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      for (let v = e.oldVersion + 1; v <= DB_VERSION; v++) UPGRADES[v] && UPGRADES[v](req.result, req.transaction);
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); location.reload(); };
      ok(db);
    };
    req.onerror = () => no(req.error);
    req.onblocked = () => no(new Error('Close other Morosa Designer tabs, then reload.'));
  });
  return dbp;
}

function done(t) { return new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error('Storage write stopped')); }); }
const asP = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function get(store, key) { const db = await openDB(); return asP(db.transaction(store).objectStore(store).get(key)); }
export async function all(store) { const db = await openDB(); return asP(db.transaction(store).objectStore(store).getAll()); }
export async function byIndex(store, index, key) { const db = await openDB(); return asP(db.transaction(store).objectStore(store).index(index).getAll(key)); }
export async function put(store, value, key) {
  const db = await openDB(); const t = db.transaction(store, 'readwrite');
  key === undefined ? t.objectStore(store).put(value) : t.objectStore(store).put(value, key);
  return done(t);
}
export async function putMany(store, values) {
  const db = await openDB(); const t = db.transaction(store, 'readwrite'), s = t.objectStore(store);
  for (const v of values) s.put(v);
  return done(t);
}
export async function del(store, key) { const db = await openDB(); const t = db.transaction(store, 'readwrite'); t.objectStore(store).delete(key); return done(t); }
export async function clear(store) { const db = await openDB(); const t = db.transaction(store, 'readwrite'); t.objectStore(store).clear(); return done(t); }

// kv helpers (settings, standards, meta)
export const kvGet = k => get('kv', k);
export const kvSet = (k, v) => put('kv', v, k);

// Ask the browser to keep this data even when the device runs low on space.
export async function persist() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) {}
  return false;
}
export async function usage() {
  try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) {}
  return null;
}
