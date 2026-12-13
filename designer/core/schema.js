// The design data schema. One design = one JSON record. All lengths in mm, angles in degrees.
// The 3D model, drawings and spec are always generated from this record, never stored apart from it.

import { uid, deepMerge, clone, getPath, setPath } from './util.js';

export const DESIGN_SCHEMA = 1;

export const TYPES = ['armchair', 'loveseat', 'sofa', 'chaise', 'corner', 'l-shape', 'u-shape', 'sectional', 'sofa-bed', 'recliner', 'daybed', 'bench', 'ottoman', 'floor', 'modular'];
export const STATUS = ['idea', 'concept', 'developed', 'prototype', 'final', 'archived'];
export const ARMS = ['track', 'slope', 'english-roll', 'lawson', 'rolled', 'flared', 'shelter', 'panel', 'pillow-top', 'rounded', 'wedge', 'sock', 'pleated', 'cylinder', 'armless'];
export const BACKS = ['tight', 'loose-cushion', 'pillow', 'scatter', 'channel-vertical', 'channel-horizontal', 'tufted-diamond', 'tufted-biscuit', 'camelback', 'tuxedo', 'wing', 'reclining'];
export const SEAT_LAYOUTS = ['bench', 'split', 't-cushion', 'tight'];
export const SEAT_EDGES = ['box', 'bullnose', 'knife', 'waterfall'];
export const CORNERS = ['square', 'rounded', 'knife'];
export const ZIPS = ['back', 'side', 'none'];
export const LEGS = ['tapered', 'turned', 'bun', 'block', 'sled', 'hairpin', 'cone', 'cabriole', 'castor', 'hidden'];
export const LEG_MATERIALS = ['wood', 'metal', 'acrylic', 'plastic'];
export const BASES = ['legs', 'plinth', 'skirt', 'floating', 'swivel', 'recessed'];
export const SKIRTS = ['straight', 'kick-pleat', 'box-pleat', 'waterfall'];
export const FRONT_PROFILES = ['flat', 'scroll', 'rounded', 'recessed-panel'];
export const SIDES = ['right', 'left'];

// Types whose shape has a chaise or a return on one side.
export const HAS_CHAISE = t => t === 'chaise';
export const HAS_RETURN = t => t === 'corner' || t === 'l-shape' || t === 'u-shape';

// Every editable field: where it lives, what kind of value it is, and its safe range.
// kind: len (mm, shown in the chosen unit), deg, int, pct, enum, text, area, tags
// The design page builds its Inspector from this list, and Compare uses it for labels.
export const FIELDS = [
  // General
  { g: 'general', p: 'name', kind: 'text' },
  { g: 'general', p: 'code', kind: 'text' },
  { g: 'general', p: 'status', kind: 'enum', opts: STATUS },
  { g: 'general', p: 'style', kind: 'text', list: 'styleList' },
  { g: 'general', p: 'tags', kind: 'tags' },
  { g: 'general', p: 'brief.market', kind: 'text' },
  { g: 'general', p: 'brief.target', kind: 'text' },
  { g: 'general', p: 'notes', kind: 'area' },
  // Overall
  { g: 'overall', p: 'config.type', kind: 'enum', opts: TYPES },
  { g: 'overall', p: 'config.seats', kind: 'int', min: 1, max: 8 },
  { g: 'overall', p: 'overall.width', kind: 'len', min: 300, max: 6000 },
  { g: 'overall', p: 'overall.depth', kind: 'len', min: 300, max: 2500 },
  { g: 'overall', p: 'overall.height', kind: 'len', min: 250, max: 1600 },
  { g: 'overall', p: 'config.chaise.length', kind: 'len', min: 900, max: 2400, when: d => HAS_CHAISE(d.config.type) },
  { g: 'overall', p: 'config.chaise.side', kind: 'enum', opts: SIDES, when: d => HAS_CHAISE(d.config.type) },
  { g: 'overall', p: 'config.return.length', kind: 'len', min: 900, max: 4000, when: d => HAS_RETURN(d.config.type) },
  { g: 'overall', p: 'config.return.side', kind: 'enum', opts: SIDES, when: d => HAS_RETURN(d.config.type) && d.config.type !== 'u-shape' },
  // Seat
  { g: 'seat', p: 'seat.height', kind: 'len', min: 150, max: 700 },
  { g: 'seat', p: 'seat.depth', kind: 'len', min: 300, max: 1200 },
  { g: 'seat', p: 'seat.pitch', kind: 'deg', min: 0, max: 15, step: .5 },
  { g: 'seat', p: 'seat.crown', kind: 'len', min: 0, max: 60 },
  { g: 'seat', p: 'seat.front_edge', kind: 'enum', opts: SEAT_EDGES },
  { g: 'seat', p: 'seat.cushions.layout', kind: 'enum', opts: SEAT_LAYOUTS },
  { g: 'seat', p: 'seat.cushions.count', kind: 'int', min: 1, max: 8, when: d => d.seat.cushions.layout !== 'bench' && d.seat.cushions.layout !== 'tight' },
  { g: 'seat', p: 'seat.cushions.thickness', kind: 'len', min: 30, max: 300 },
  { g: 'seat', p: 'seat.cushions.boxing', kind: 'len', min: 0, max: 300, when: d => d.seat.cushions.layout !== 'tight' },
  { g: 'seat', p: 'seat.cushions.corners', kind: 'enum', opts: CORNERS, when: d => d.seat.cushions.layout !== 'tight' },
  { g: 'seat', p: 'seat.cushions.zip', kind: 'enum', opts: ZIPS, when: d => d.seat.cushions.layout !== 'tight' },
  // Back
  { g: 'back', p: 'back.style', kind: 'enum', opts: BACKS },
  { g: 'back', p: 'back.angle', kind: 'deg', min: 90, max: 135, step: .5 },
  { g: 'back', p: 'back.thickness', kind: 'len', min: 40, max: 400 },
  { g: 'back', p: 'back.curve', kind: 'len', min: 0, max: 400 },
  { g: 'back', p: 'back.cushions.count', kind: 'int', min: 1, max: 8, when: d => ['loose-cushion', 'pillow', 'scatter'].includes(d.back.style) },
  { g: 'back', p: 'back.cushions.thickness', kind: 'len', min: 30, max: 300, when: d => ['loose-cushion', 'pillow', 'scatter'].includes(d.back.style) },
  { g: 'back', p: 'back.tufting.spacing', kind: 'len', min: 60, max: 400, when: d => d.back.style.startsWith('tufted') },
  { g: 'back', p: 'back.channels.count', kind: 'int', min: 2, max: 30, when: d => d.back.style.startsWith('channel') },
  // Arms
  { g: 'arms', p: 'arms.style', kind: 'enum', opts: ARMS },
  { g: 'arms', p: 'arms.width', kind: 'len', min: 0, max: 600, when: d => d.arms.style !== 'armless' },
  { g: 'arms', p: 'arms.height', kind: 'len', min: 150, max: 1200, when: d => d.arms.style !== 'armless' },
  { g: 'arms', p: 'arms.setback', kind: 'len', min: 0, max: 400, when: d => d.arms.style !== 'armless' },
  { g: 'arms', p: 'arms.slope_in', kind: 'deg', min: -30, max: 30, step: .5, when: d => d.arms.style !== 'armless' },
  { g: 'arms', p: 'arms.slope_out', kind: 'deg', min: -30, max: 30, step: .5, when: d => d.arms.style !== 'armless' },
  { g: 'arms', p: 'arms.top_radius', kind: 'len', min: 0, max: 300, when: d => d.arms.style !== 'armless' },
  { g: 'arms', p: 'arms.front_profile', kind: 'enum', opts: FRONT_PROFILES, when: d => d.arms.style !== 'armless' },
  // Legs and base
  { g: 'legs', p: 'base.type', kind: 'enum', opts: BASES },
  { g: 'legs', p: 'base.plinth_height', kind: 'len', min: 0, max: 400, when: d => ['plinth', 'recessed', 'floating', 'swivel'].includes(d.base.type) },
  { g: 'legs', p: 'base.skirt', kind: 'enum', opts: SKIRTS, when: d => d.base.type === 'skirt' },
  { g: 'legs', p: 'legs.type', kind: 'enum', opts: LEGS, when: d => d.base.type === 'legs' },
  { g: 'legs', p: 'legs.height', kind: 'len', min: 0, max: 400, when: d => d.base.type === 'legs' },
  { g: 'legs', p: 'legs.material', kind: 'enum', opts: LEG_MATERIALS, when: d => d.base.type === 'legs' && d.legs.type !== 'hidden' },
  { g: 'legs', p: 'legs.finish', kind: 'text', when: d => d.base.type === 'legs' && d.legs.type !== 'hidden' },
  { g: 'legs', p: 'legs.splay', kind: 'deg', min: 0, max: 25, step: .5, when: d => d.base.type === 'legs' && d.legs.type !== 'hidden' },
  { g: 'legs', p: 'legs.inset', kind: 'len', min: 0, max: 300, when: d => d.base.type === 'legs' }
];
export const GROUPS = ['general', 'overall', 'seat', 'back', 'arms', 'legs'];
export const fieldFor = p => FIELDS.find(f => f.p === p);

// Starting values when no My Standards value exists. All are typical figures to verify.
export function typeDefaults(type, std) {
  const t = (std && std.types && std.types[type]) || {};
  const out = Object.assign({}, BUILTIN_TYPES[type] || BUILTIN_TYPES.sofa);
  for (const [k, v] of Object.entries(t)) if (v !== '' && v != null && isFinite(+v)) out[k] = +v;
  return out;
}
export const BUILTIN_TYPES = {
  armchair: { seats: 1, width: 950, depth: 900, height: 820 },
  loveseat: { seats: 2, width: 1650, depth: 950, height: 850 },
  sofa: { seats: 3, width: 2150, depth: 950, height: 850 },
  chaise: { seats: 3, width: 2400, depth: 950, height: 850, chaise: 1600 },
  corner: { seats: 4, width: 2800, depth: 950, height: 850, ret: 2000 },
  'l-shape': { seats: 4, width: 2800, depth: 950, height: 850, ret: 1800 },
  'u-shape': { seats: 6, width: 3200, depth: 950, height: 850, ret: 1800 },
  sectional: { seats: 4, width: 3000, depth: 1000, height: 850 },
  'sofa-bed': { seats: 3, width: 2050, depth: 950, height: 880 },
  recliner: { seats: 3, width: 2100, depth: 1000, height: 1000 },
  daybed: { seats: 2, width: 2000, depth: 850, height: 700 },
  bench: { seats: 2, width: 1400, depth: 450, height: 450 },
  ottoman: { seats: 1, width: 900, depth: 600, height: 420 },
  floor: { seats: 3, width: 2000, depth: 900, height: 650, seatH: 200 },
  modular: { seats: 3, width: 3000, depth: 1000, height: 800 }
};

export function newDesign({ name, type = 'sofa', seats, std } = {}) {
  const td = typeDefaults(type, std);
  const dim = (std && std.dims) || {};
  const v = (k, fallback) => (dim[k] != null && dim[k] !== '' ? +dim[k] : fallback);
  const now = new Date().toISOString();
  const noArms = type === 'ottoman' || type === 'bench';
  const noBack = type === 'ottoman' || type === 'bench';
  const s = seats || td.seats;
  return normalize({
    schema: DESIGN_SCHEMA, id: uid('d'), name: name || 'Untitled design', code: '', status: 'idea', style: '', tags: [],
    created: now, updated: now,
    brief: { market: '', target: '' },
    config: { type, seats: s, chaise: { length: td.chaise || 1600, side: 'right' }, return: { length: td.ret || 1800, side: 'right' }, modules: [], mechanism: null },
    overall: { width: td.width, depth: td.depth, height: td.height },
    seat: {
      height: td.seatH || v('seatHeight', 440), depth: v('seatDepth', 560), pitch: v('seatPitch', 3), crown: 15, front_edge: 'box',
      cushions: { layout: s > 1 ? 'split' : 'bench', count: s, thickness: v('seatCushion', 140), boxing: 120, corners: 'square', zip: 'back' }
    },
    back: {
      style: noBack ? 'tight' : 'loose-cushion', angle: v('backAngle', 105), thickness: 180, curve: 0,
      cushions: { count: s, thickness: v('backCushion', 160), shape: 'box' }, tufting: { spacing: 150 }, channels: { count: 8 }, wings: null
    },
    arms: { style: noArms ? 'armless' : 'track', width: v('armWidth', 180), height: v('armHeight', 620), setback: 0, slope_in: 0, slope_out: 0, top_radius: 20, front_profile: 'flat', custom_profile: null, left: {}, right: {} },
    base: { type: 'legs', plinth_height: 80, skirt: 'straight', recess: 0, swivel: false },
    legs: { type: 'tapered', material: 'wood', finish: '', height: v('legHeight', 120), splay: 0, inset: 40, count: 'auto' },
    details: { welt: null, topstitch: 'none', nailhead: null, buttons: null, quilting: null, contrast_panels: [] },
    cover: { colourways: [{ name: 'Main', parts: { body: { material: '', hex: '#b9a48f' } } }], active: 0 },
    engineering: { frame: {}, suspension: {}, foam: { seat: [], back: [], arm: [] } },
    freeform: {}, scan: { photos: [], scale: null, confidence: {} }, sketches: [], photos: [], knowledge: [], cost: { overrides: {} },
    notes: ''
  });
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (v, list, d) => (list.includes(v) ? v : d);

// Fill any missing part from the defaults and keep values in a safe range.
export function normalize(d) {
  const t = TYPES.includes(d && d.config && d.config.type) ? d.config.type : 'sofa';
  const base = SKELETON(t);
  const o = deepMerge(base, d || {});
  o.schema = DESIGN_SCHEMA;
  o.status = pick(o.status, STATUS, 'idea');
  if (!Array.isArray(o.tags)) o.tags = String(o.tags || '').split(',').map(s => s.trim()).filter(Boolean);
  for (const f of FIELDS) {
    let v = getPath(o, f.p);
    if (f.kind === 'enum') setPath(o, f.p, pick(v, f.opts, getPath(base, f.p) ?? f.opts[0]));
    else if (f.kind === 'len' || f.kind === 'deg' || f.kind === 'int') {
      v = +v; if (!isFinite(v)) v = +getPath(base, f.p) || f.min || 0;
      if (f.kind === 'int') v = Math.round(v);
      setPath(o, f.p, clamp(v, f.min, f.max));
    }
  }
  return o;
}

// The full shape with neutral values, used to fill gaps in older or imported records.
function SKELETON(type) {
  const td = BUILTIN_TYPES[type] || BUILTIN_TYPES.sofa;
  return {
    schema: DESIGN_SCHEMA, name: 'Untitled design', code: '', status: 'idea', style: '', tags: [], brief: { market: '', target: '' },
    config: { type, seats: td.seats, chaise: { length: td.chaise || 1600, side: 'right' }, return: { length: td.ret || 1800, side: 'right' }, modules: [], mechanism: null },
    overall: { width: td.width, depth: td.depth, height: td.height },
    seat: { height: td.seatH || 440, depth: 560, pitch: 3, crown: 15, front_edge: 'box', cushions: { layout: 'split', count: td.seats, thickness: 140, boxing: 120, corners: 'square', zip: 'back' } },
    back: { style: 'loose-cushion', angle: 105, thickness: 180, curve: 0, cushions: { count: td.seats, thickness: 160, shape: 'box' }, tufting: { spacing: 150 }, channels: { count: 8 }, wings: null },
    arms: { style: 'track', width: 180, height: 620, setback: 0, slope_in: 0, slope_out: 0, top_radius: 20, front_profile: 'flat', custom_profile: null, left: {}, right: {} },
    base: { type: 'legs', plinth_height: 80, skirt: 'straight', recess: 0, swivel: false },
    legs: { type: 'tapered', material: 'wood', finish: '', height: 120, splay: 0, inset: 40, count: 'auto' },
    details: { welt: null, topstitch: 'none', nailhead: null, buttons: null, quilting: null, contrast_panels: [] },
    cover: { colourways: [{ name: 'Main', parts: { body: { material: '', hex: '#b9a48f' } } }], active: 0 },
    engineering: { frame: {}, suspension: {}, foam: { seat: [], back: [], arm: [] } },
    freeform: {}, scan: { photos: [], scale: null, confidence: {} }, sketches: [], photos: [], knowledge: [], cost: { overrides: {} }, notes: ''
  };
}

// Data migrations for saved designs. Each step takes a design at schema N-1 and returns schema N.
// Never edit an old step: add a new one and bump DESIGN_SCHEMA.
const STEPS = {
  // 2: d => { ...; return d; }
};
export function migrate(d) {
  let o = clone(d);
  const from = +o.schema || 1;
  for (let v = from + 1; v <= DESIGN_SCHEMA; v++) if (STEPS[v]) o = STEPS[v](o);
  return normalize(o);
}

// Simple derived numbers used by drawings and the info strip.
export function derived(d) {
  const armW = d.arms.style === 'armless' ? 0 : d.arms.width;
  const inner = Math.max(0, d.overall.width - 2 * armW);
  const seats = d.config.seats;
  const looseBack = ['loose-cushion', 'pillow', 'scatter'].includes(d.back.style);
  const backTotal = d.back.thickness + (looseBack ? d.back.cushions.thickness : 0);
  const usableDepth = Math.max(0, d.overall.depth - backTotal);
  const baseH = d.base.type === 'legs' ? d.legs.height : d.base.type === 'skirt' ? 0 : d.base.plinth_height;
  return { armW, inner, seatWidth: inner / seats, backTotal, usableDepth, baseH, armAboveSeat: d.arms.height - d.seat.height, backAboveSeat: d.overall.height - d.seat.height, looseBack };
}
