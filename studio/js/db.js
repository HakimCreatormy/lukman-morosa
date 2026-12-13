/* =========================================================================
   Morosa Designer: db.js
   IndexedDB storage, data migrations, in-memory store, backup / restore,
   CSV export, and the one-way import from the Lukman Morosa catalog app.

   Object stores
     models  { id, code, name, category, status, dims{}, frame{}, ... }
     media   { id, owner (model or note id), kind 'photo'|'sketch', blob, strokes?, bgId?, caption, created }
     notes   { id, title, cat, tags, body, modelId, pinned, created, updated }
     calcs   { id, type, title, inputs{}, summary, modelId, created, updated }
     meta    { k, v }  e.g. schemaVersion, standards, snapshot_v<n>
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD;
  const DB_NAME = 'morosa-designer';
  const DB_VERSION = 1; // IndexedDB structure version (stores / indexes), separate from SCHEMA_VERSION
  const STORES = ['models', 'media', 'notes', 'calcs', 'meta'];

  /* ------------------------------------------------------------------
     DATA MIGRATIONS: how an upgrade never erases your data.
     Each entry upgrades stored records from schema (to - 1) to (to).
     A function receives ONE record and returns the upgraded record.
     Rules: only add, rename or convert fields. Never drop user data;
     move anything you no longer use into `legacy` instead.
     Before migrating, the app keeps a snapshot of all text data in meta.
     Example (for a future v2):
       { to: 2, note: 'cover.usage → cover.usageM',
         models: (m) => { if (m.cover && m.cover.usage != null) { m.cover.usageM = m.cover.usage; delete m.cover.usage; } return m; } },
     ------------------------------------------------------------------ */
  MD.migrations = [];

  MD.migrateRecord = (store, rec, from) => {
    let r = rec;
    for (const m of MD.migrations) {
      if (m.to > from && m.to <= MD.SCHEMA_VERSION && typeof m[store] === 'function') r = m[store](r) || r;
    }
    return r;
  };

  /* ---------- raw IndexedDB ---------- */
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = req.result;
        /* v1: initial structure. A future structure change adds `if (e.oldVersion < 2) { ... }`.
           Never delete a store that holds data. */
        if (e.oldVersion < 1) {
          db.createObjectStore('models', { keyPath: 'id' });
          db.createObjectStore('media', { keyPath: 'id' }).createIndex('owner', 'owner');
          db.createObjectStore('notes', { keyPath: 'id' });
          db.createObjectStore('calcs', { keyPath: 'id' });
          db.createObjectStore('meta', { keyPath: 'k' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => { db.close(); dbp = null; MD.toast(MD.t('db.reload')); };
        resolve(db);
      };
      req.onerror = () => { dbp = null; reject(req.error); };
      req.onblocked = () => MD.toast(MD.t('db.blocked'), 'err');
    });
    return dbp;
  }
  const rq = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const done = (tx) => new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error || new Error('Transaction aborted'));
  });
  const quota = (e) => (e && e.name === 'QuotaExceededError' ? new Error(MD.t('db.full')) : e);

  MD.db = {
    open,
    async get(store, id) { const db = await open(); return rq(db.transaction(store).objectStore(store).get(id)); },
    async all(store) { const db = await open(); return rq(db.transaction(store).objectStore(store).getAll()); },
    async count(store) { const db = await open(); return rq(db.transaction(store).objectStore(store).count()); },
    async byOwner(owner) { const db = await open(); return rq(db.transaction('media').objectStore('media').index('owner').getAll(owner)); },
    async put(store, obj) {
      const db = await open();
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(obj);
      try { await done(tx); } catch (e) { throw quota(e); }
      return obj;
    },
    async putMany(store, list) {
      const db = await open();
      const tx = db.transaction(store, 'readwrite');
      const os = tx.objectStore(store);
      list.forEach((o) => os.put(o));
      try { await done(tx); } catch (e) { throw quota(e); }
    },
    async del(store, id) { const db = await open(); const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).delete(id); await done(tx); },
    async meta(k, d) { const r = await this.get('meta', k); return r ? r.v : d; },
    async setMeta(k, v) { return this.put('meta', { k, v }); },

    /* Run data migrations on the stored data. Called once at start-up. */
    async migrate() {
      const v = await this.meta('schemaVersion', null);
      if (v == null) {
        await this.setMeta('schemaVersion', MD.SCHEMA_VERSION);
        await this.setMeta('createdAt', Date.now());
        return { fresh: true };
      }
      if (v > MD.SCHEMA_VERSION) return { newer: v };
      if (v === MD.SCHEMA_VERSION) return { ok: true };
      const snap = {};
      for (const s of ['models', 'notes', 'calcs']) snap[s] = await this.all(s);
      await this.setMeta('snapshot_v' + v, { at: Date.now(), from: v, data: snap });
      for (const s of ['models', 'notes', 'calcs', 'media']) {
        if (!MD.migrations.some((m) => m.to > v && typeof m[s] === 'function')) continue;
        const list = await this.all(s);
        await this.putMany(s, list.map((r) => MD.migrateRecord(s, r, v)));
      }
      await this.setMeta('schemaVersion', MD.SCHEMA_VERSION);
      return { migrated: { from: v, to: MD.SCHEMA_VERSION } };
    }
  };

  /* ---------- in-memory store (text data; photos stay in IndexedDB) ---------- */
  const deepMerge = (base, saved) => {
    if (saved == null) return MD.clone(base);
    if (Array.isArray(base) || typeof base !== 'object' || base === null) return saved;
    const out = {};
    for (const k of new Set([...Object.keys(base), ...Object.keys(saved)])) {
      out[k] = k in saved ? (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? deepMerge(base[k], saved[k]) : saved[k]) : MD.clone(base[k]);
    }
    return out;
  };
  MD.deepMerge = deepMerge;

  MD.store = {
    models: [], notes: [], calcs: [], standards: null,
    async load() {
      this.models = (await MD.db.all('models')).map(MD.engine.normalize);
      this.notes = await MD.db.all('notes');
      this.calcs = await MD.db.all('calcs');
      this.standards = deepMerge(G.MD_DATA.standards, await MD.db.meta('standards', null));
    },
    model(id) { return this.models.find((m) => m.id === id) || null; },
    note(id) { return this.notes.find((n) => n.id === id) || null; },
    calc(id) { return this.calcs.find((c) => c.id === id) || null; },
    _replace(list, obj) { const i = list.findIndex((x) => x.id === obj.id); if (i < 0) list.push(obj); else list[i] = obj; },
    async saveModel(m, keepTime) {
      if (!keepTime) m.updated = Date.now();
      MD.engine.normalize(m);
      await MD.db.put('models', MD.clone(m));
      this._replace(this.models, m);
      requestPersist();
      return m;
    },
    async deleteModel(id) {
      for (const md of await MD.db.byOwner(id)) { await MD.db.del('media', md.id); MD.mediaForget(md.id); }
      await MD.db.del('models', id);
      this.models = this.models.filter((m) => m.id !== id);
    },
    async saveNote(n) { n.updated = Date.now(); await MD.db.put('notes', MD.clone(n)); this._replace(this.notes, n); requestPersist(); return n; },
    async deleteNote(id) {
      for (const md of await MD.db.byOwner(id)) { await MD.db.del('media', md.id); MD.mediaForget(md.id); }
      await MD.db.del('notes', id);
      this.notes = this.notes.filter((n) => n.id !== id);
    },
    async saveCalc(c) { c.updated = Date.now(); await MD.db.put('calcs', MD.clone(c)); this._replace(this.calcs, c); return c; },
    async deleteCalc(id) { await MD.db.del('calcs', id); this.calcs = this.calcs.filter((c) => c.id !== id); },
    async saveStandards() { await MD.db.setMeta('standards', MD.clone(this.standards)); },
    async addMedia(rec) { rec.id = rec.id || MD.uid(); rec.created = rec.created || Date.now(); await MD.db.put('media', rec); requestPersist(); return rec; },
    async deleteMedia(id) { await MD.db.del('media', id); MD.mediaForget(id); }
  };

  /* Ask the browser to keep this data even when the device is low on space. */
  let persistAsked = false;
  function requestPersist() {
    if (persistAsked || !navigator.storage || !navigator.storage.persist) return;
    persistAsked = true;
    navigator.storage.persisted().then((p) => { if (!p) navigator.storage.persist(); }).catch(() => {});
  }
  MD.requestPersist = requestPersist;

  /* ---------- files ---------- */
  MD.saveFile = async (content, name, mime) => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.canShare) {
      const file = new File([blob], name, { type: mime });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  };
  MD.pickFile = (accept) => new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept || '';
    inp.onchange = () => resolve(inp.files && inp.files[0] ? inp.files[0] : null);
    inp.click();
  });
  const blobToDataURL = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  const dataURLToBlob = (u) => {
    const i = u.indexOf(',');
    const head = u.slice(0, i);
    const mime = (head.match(/data:([^;,]+)/) || [])[1] || 'application/octet-stream';
    const bin = atob(u.slice(i + 1));
    const arr = new Uint8Array(bin.length);
    for (let j = 0; j < bin.length; j++) arr[j] = bin.charCodeAt(j);
    return new Blob([arr], { type: mime });
  };
  MD.dataURLToBlob = dataURLToBlob;

  /* ---------- full backup ---------- */
  MD.backup = {
    async build() {
      const out = { app: 'morosa-designer', appVersion: MD.APP_VERSION, schemaVersion: MD.SCHEMA_VERSION, exportedAt: new Date().toISOString(), prefs: MD.prefs.dump(), stores: {} };
      for (const s of ['models', 'notes', 'calcs', 'meta']) out.stores[s] = await MD.db.all(s);
      out.stores.meta = out.stores.meta.filter((x) => !String(x.k).startsWith('snapshot_'));
      out.stores.media = [];
      for (const m of await MD.db.all('media')) out.stores.media.push(Object.assign({}, m, { blob: m.blob ? await blobToDataURL(m.blob) : null }));
      return out;
    },
    async download() {
      const data = await this.build();
      await MD.saveFile(JSON.stringify(data), `morosa-designer-backup-${MD.today()}.json`, 'application/json');
      MD.prefs.set('lastBackup', Date.now());
      return data;
    },
    /* Returns { backup } for a Designer backup or { catalog } for a Lukman Morosa catalog file. */
    parse(text) {
      let d;
      try { d = JSON.parse(text); } catch (e) { throw new Error(MD.t('backup.badFile')); }
      if (d && d.app === 'lukman-morosa' && Array.isArray(d.sofas)) return { catalog: d };
      if (!d || d.app !== 'morosa-designer' || !d.stores) throw new Error(MD.t('backup.badFile'));
      if ((d.schemaVersion || 0) > MD.SCHEMA_VERSION) throw new Error(MD.t('backup.newer'));
      return { backup: d };
    },
    /* Replace everything with the backup, in ONE transaction: if anything fails, nothing changes. */
    async restore(d) {
      const from = d.schemaVersion || 0;
      const prepared = {};
      for (const s of STORES) prepared[s] = (d.stores[s] || []).map((r) => MD.migrateRecord(s, r, from));
      prepared.media = prepared.media.map((m) => Object.assign({}, m, { blob: typeof m.blob === 'string' ? dataURLToBlob(m.blob) : null }));
      prepared.meta = prepared.meta.filter((x) => x.k !== 'schemaVersion').concat([{ k: 'schemaVersion', v: MD.SCHEMA_VERSION }]);
      const db = await open();
      const tx = db.transaction(STORES, 'readwrite');
      for (const s of STORES) {
        const os = tx.objectStore(s);
        if (s === 'meta') {
          /* keep local migration snapshots, replace the rest */
          const keys = await rq(os.getAllKeys());
          keys.filter((k) => !String(k).startsWith('snapshot_')).forEach((k) => os.delete(k));
        } else os.clear();
        prepared[s].forEach((r) => os.put(r));
      }
      try { await done(tx); } catch (e) { throw quota(e); }
      if (d.prefs) MD.prefs.load(d.prefs);
      await MD.store.load();
      return { models: prepared.models.length, notes: prepared.notes.length, media: prepared.media.length };
    }
  };

  /* ---------- CSV ---------- */
  MD.csv = (rows) => '﻿' + rows.map((r) => r.map((v) => {
    const s = v == null ? '' : String(v);
    return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\r\n');

  /* ---------- one-way import from the Lukman Morosa catalog app ---------- */
  MD.catalog = {
    /* Same web address = same storage, so the catalog's saved data can be read directly. */
    async readLocal() {
      let sofas = [], materials = [];
      try {
        let exists = true;
        if (indexedDB.databases) exists = (await indexedDB.databases()).some((d) => d.name === 'lukman-morosa');
        if (exists) {
          const db = await new Promise((res, rej) => {
            const r = indexedDB.open('lukman-morosa');
            /* if the catalog never ran here, create its store exactly like the catalog does, so it keeps working */
            r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
            r.onsuccess = () => res(r.result);
            r.onerror = () => rej(r.error);
          });
          if (db.objectStoreNames.contains('kv')) {
            const os = db.transaction('kv').objectStore('kv');
            sofas = (await rq(os.get('sofas'))) || [];
            materials = (await rq(os.get('materials'))) || [];
          }
          db.close();
        }
      } catch (e) { /* not available */ }
      if (!sofas.length) { try { sofas = JSON.parse(localStorage.getItem('lm-sofas') || '[]'); } catch (e) { /* none */ } }
      return { sofas, materials };
    },
    async readSeed() {
      try { const r = await fetch('../migrate.json', { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) { /* offline or missing */ }
      return null;
    },
    statusOf(s) { const v = String(s || '').toLowerCase(); if (v === 'active') return 'approved'; if (v.startsWith('proto')) return 'prototype'; if (v.startsWith('disc')) return 'discontinued'; return 'concept'; },
    async importData(data) {
      const sofas = (data && data.sofas) || [];
      const mats = (data && data.materials) || [];
      const have = new Set(MD.store.models.filter((m) => m.source).map((m) => m.source.app + ':' + m.source.id));
      const matName = (id) => { const x = mats.find((m) => m.id === id); return x ? x.name : ''; };
      let n = 0;
      for (const s of sofas) {
        if (!s || !s.name || have.has('lukman-morosa:' + s.id)) continue;
        const now = Date.now();
        const m = MD.engine.normalize({
          id: MD.uid(), created: s.created || now, updated: now,
          name: s.name, code: s.code || '', category: s.category || '', status: this.statusOf(s.status), brief: s.desc || '',
          source: { app: 'lukman-morosa', id: s.id },
          dims: { overallW: MD.num(s.w), overallD: MD.num(s.d), overallH: MD.num(s.h), seatH: MD.num(s.seatH) },
          frame: { primary: s.frame || '' },
          foamNotes: s.foam ? 'Foam: ' + s.foam : '',
          cover: { type: s.material || '', ref: (s.mats || []).map(matName).filter(Boolean).join(', ') },
          hardware: s.legs ? [{ id: MD.uid(), item: 'Legs', spec: '', finish: s.legs, qty: null }] : [],
          cost: { lines: [], price: MD.num(s.price) },
          notes: [s.colours ? 'Colours: ' + s.colours : '', s.lead ? 'Lead time: ' + s.lead : ''].filter(Boolean).join('\n')
        });
        m.revisions = [{ no: 0, at: now, kind: 'import', why: MD.t('rev.importedCatalog'), changes: [] }];
        if (s.img && /^data:image\//.test(s.img)) {
          try {
            const rec = await MD.store.addMedia({ owner: m.id, kind: 'photo', blob: dataURLToBlob(s.img), caption: '' });
            m.coverId = rec.id;
            m.mediaOrder = [rec.id];
          } catch (e) { /* photo skipped */ }
        }
        await MD.store.saveModel(m, true);
        n++;
      }
      let k = 0;
      const std = MD.store.standards;
      for (const x of mats) {
        if (!x || !x.name || std.materials.some((y) => y.name === x.name)) continue;
        std.materials.push({ id: MD.uid(), name: x.name, group: /leather/i.test(x.type || '') ? 'leather' : 'fabric', unit: 'm', unitCost: MD.num(x.price), supplier: x.supplier || '', notes: [x.type, x.desc].filter(Boolean).join(' · ') });
        k++;
      }
      if (k) await MD.store.saveStandards();
      return { models: n, materials: k };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
