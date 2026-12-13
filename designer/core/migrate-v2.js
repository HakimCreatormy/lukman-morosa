// Bring designs, notes and cost rates from Morosa Designer v2 into v3.
// v2 saved everything in cm in an IndexedDB database called "morosa-designer" (store "kv").
// This file only reads v2's data; it never changes or deletes it.

import * as db from './db.js';
import { normalize, newDesign } from './schema.js';
import { clone } from './util.js';
import { state, reload } from './store.js';

const V2_DB = 'morosa-designer';

const TYPE = { '1-seater': ['armchair', 1], '2-seater': ['loveseat', 2], '3-seater': ['sofa', 3], '4-seater': ['sofa', 4], 'L-shape': ['l-shape', null], 'Chaise sofa': ['chaise', null], 'Modular': ['modular', null], 'Sofa bed': ['sofa-bed', null] };
const ARM = { Track: 'track', Rounded: 'rounded', Rolled: 'rolled', Armless: 'armless' };
const BACK = { 'Loose cushions': 'loose-cushion', 'Tight back': 'tight', 'Tufted tight back': 'tufted-diamond' };
const SEAT = { 'Loose cushions': 'split', 'Bench cushion': 'bench', 'Tight seat': 'tight' };
const LEG = { 'Tapered wood': ['tapered', 'wood'], 'Metal block': ['block', 'metal'], 'Metal hairpin': ['hairpin', 'metal'], 'Bun feet': ['bun', 'wood'], 'Hidden plinth': ['hidden', 'wood'] };
const STATUS = { Idea: 'idea', Concept: 'concept', Developed: 'developed', Prototype: 'prototype', Final: 'final' };

const num = v => (v === '' || v == null || isNaN(+v) ? null : +v);
const mm = v => (num(v) == null ? undefined : Math.round(num(v) * 10));

// Convert v2 params + spec (cm) into the v3 design parts (mm). `guesses` collects what had to be assumed.
export function convertParams(p = {}, spec = {}, guesses = []) {
  const [type, seatsFromType] = TYPE[p.type] || ['sofa', 3];
  if (!TYPE[p.type]) guesses.push('type');
  const seats = num(p.seats) || seatsFromType || 3;
  const layout = SEAT[p.seatStyle] || 'split';
  const leg = LEG[p.legType] || ['tapered', 'wood'];
  const out = {
    config: { type, seats, chaise: { length: mm(p.chaiseL), side: p.chaiseSide === 'Left' ? 'left' : 'right' }, return: { length: mm(p.chaiseL), side: p.chaiseSide === 'Left' ? 'left' : 'right' } },
    overall: { width: mm(p.W), depth: mm(p.D), height: mm(p.H) },
    seat: { height: mm(p.seatH), depth: mm(p.seatD), cushions: { layout: seats === 1 && layout === 'split' ? 'bench' : layout, count: layout === 'bench' ? 1 : seats, thickness: mm(p.seatCushT) } },
    back: { style: BACK[p.backStyle] || 'loose-cushion', angle: num(p.backPitch) ?? undefined, cushions: { count: seats, thickness: mm(p.backCushT) } },
    arms: { style: ARM[p.armStyle] || 'track', width: mm(p.armW), height: mm(p.armH) },
    base: { type: p.legType === 'Hidden plinth' ? 'plinth' : 'legs', plinth_height: p.legType === 'Hidden plinth' ? mm(p.legH) : undefined },
    legs: { type: leg[0], material: leg[1], height: mm(p.legH), finish: spec.legFinish || '' }
  };
  // Keep the v2 build spec word for word, and map what has an obvious home.
  out.engineering = {
    frame: { material: spec.timber || '', section: spec.section || '', sheet: spec.ply || '', joinery: spec.joinery || '' },
    suspension: { type: spec.suspension || '' },
    foam: { seat: spec.seatFoam ? [{ grade: spec.seatFoam }] : [], back: spec.backFoam ? [{ grade: spec.backFoam }] : [], arm: spec.armFoam ? [{ grade: spec.armFoam }] : [] },
    wrap: spec.wrap || '', topper: spec.topper || '', backFill: spec.backFill || '', lining: spec.lining || '',
    v2spec: clone(spec)
  };
  out.cover = { colourways: [{ name: spec.fabricColour || 'Main', parts: { body: { material: spec.fabricMat || '', hex: /^#[0-9a-f]{6}$/i.test(spec.fabricHex || '') ? spec.fabricHex : '#b9a48f', price: spec.fabricPrice || '', rollWidth: mm(spec.rollW), repeat: mm(spec.repeat), railroad: !!spec.railroad, waste: num(spec.fabricWaste) } } }], active: 0 };
  if (spec.stitching) out.details = { topstitch_note: spec.stitching };
  return out;
}

function strip(o) { // remove undefined values so defaults fill the gaps
  if (Array.isArray(o)) return o.map(strip);
  if (o && typeof o === 'object') { const r = {}; for (const [k, v] of Object.entries(o)) if (v !== undefined) r[k] = strip(v); return r; }
  return o;
}

export function convertDesign(v2) {
  const guesses = [];
  const base = newDesign({ std: state.standards });
  const parts = strip(convertParams(v2.params || {}, v2.spec || {}, guesses));
  const d = normalize(Object.assign(base, parts, {
    id: 'v2_' + v2.id, name: v2.name || 'Untitled design', code: v2.code || '', status: STATUS[v2.status] || 'idea', style: v2.style || '',
    brief: { market: v2.market || '', target: v2.target || '' }, notes: v2.brief || '',
    created: v2.created ? new Date(v2.created).toISOString() : base.created, updated: v2.updated ? new Date(v2.updated).toISOString() : base.updated,
    source: { app: 'morosa-designer-v2', id: v2.id }
  }, { config: Object.assign(base.config, parts.config), seat: Object.assign(base.seat, parts.seat, { cushions: Object.assign(base.seat.cushions, parts.seat.cushions) }), back: Object.assign(base.back, parts.back, { cushions: Object.assign(base.back.cushions, parts.back.cushions) }) }));
  return { design: d, guesses };
}

// Read v2's saved data on this device. Returns null when there is none.
export async function readV2Local() {
  try {
    if (indexedDB.databases) {
      const list = await indexedDB.databases();
      if (!list.some(x => x.name === V2_DB)) return null;
    }
    const conn = await new Promise((ok, no) => { const r = indexedDB.open(V2_DB); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onupgradeneeded = () => { r.transaction.abort(); }; });
    if (!conn.objectStoreNames.contains('kv')) { conn.close(); return null; }
    const get = k => new Promise(ok => { const q = conn.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); });
    const data = { designs: (await get('designs')) || [], notes: (await get('notes')) || [], rates: (await get('rates')) || null };
    conn.close();
    return data.designs.length || data.notes.length || data.rates ? data : null;
  } catch (e) { return null; }
}

// Bring v2 data in. Designs already brought in before are skipped, so this is safe to run again.
export async function importV2(data) {
  const report = { designs: 0, skipped: 0, revisions: 0, photos: 0, notes: 0, rates: false, guesses: [] };
  for (const v2 of data.designs || []) {
    if (!v2 || !v2.id) continue;
    if (state.designs.has('v2_' + v2.id) || await db.get('designs', 'v2_' + v2.id)) { report.skipped++; continue; }
    const { design, guesses } = convertDesign(v2);
    if (guesses.length) report.guesses.push(design.name);
    // Photos move into the photo store.
    for (const [i, url] of (v2.photos || []).entries()) {
      if (typeof url !== 'string' || !url.startsWith('data:image')) continue;
      const id = 'a_v2_' + v2.id + '_' + i;
      await db.put('assets', { id, kind: 'photo', name: 'v2 photo ' + (i + 1), data: url, created: design.created });
      design.photos.push(id); report.photos++;
    }
    await db.put('designs', design);
    // Revisions keep their labels, notes and dates.
    for (const r of v2.revisions || []) {
      const snap = convertDesign({ ...v2, params: r.params, spec: r.spec }).design;
      snap.photos = design.photos;
      await db.put('revisions', { id: 'r_v2_' + r.id, designId: design.id, at: new Date(r.at || Date.now()).toISOString(), label: r.label || 'R', note: r.note || '', auto: false, snapshot: snap });
      report.revisions++;
    }
    report.designs++;
  }
  for (const n of data.notes || []) {
    if (!n || !n.id) continue;
    const id = 'v2_' + n.id;
    if (await db.get('notes', id)) continue;
    await db.put('notes', { id, topic: n.topic || '', title: n.title || 'Note', body: n.body || '', designs: [], updated: new Date(n.updated || Date.now()).toISOString(), source: 'v2' });
    report.notes++;
  }
  if (data.rates && typeof data.rates === 'object') {
    const r = data.rates, c = state.standards.costs;
    const meta = (await db.kvGet('meta')) || {};
    if (!meta.v2RatesImported) {
      if (r.currency) c.currency = r.currency;
      if (r.labourHr !== '' && r.labourHr != null) c.labourHour = r.labourHr;
      if (num(r.overhead) != null) c.overhead = num(r.overhead);
      if (num(r.margin) != null) c.margin = num(r.margin);
      if (r.mins) Object.assign(c.minutes, r.mins);
      c.prices = Object.assign({}, c.prices, { v2: clone(r) });
      // Values you entered in the old Designer are yours, so they count as confirmed.
      const v = state.standards.verified = state.standards.verified || {};
      if (r.currency) v['costs.currency'] = true;
      if (r.labourHr !== '' && r.labourHr != null) v['costs.labourHour'] = true;
      if (r.mins) for (const k of Object.keys(r.mins)) v['costs.minutes.' + k] = true;
      await db.kvSet('standards', state.standards);
      await db.kvSet('meta', Object.assign(meta, { v2RatesImported: true }));
      report.rates = true;
    }
  }
  const meta = (await db.kvGet('meta')) || {};
  await db.kvSet('meta', Object.assign(meta, { v2Checked: new Date().toISOString() }));
  await reload();
  return report;
}

// v2 backup files look like { app: 'morosa-designer', version: 1, designs, notes, rates }.
export const isV2Backup = j => j && j.app === 'morosa-designer' && Array.isArray(j.designs) && (j.version === 1 || j.designs.some(d => d && d.params));
