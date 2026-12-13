/* Unit tests for the design engine, migrations and language packs.
   Run:  node --test designer/tests/   (Node 18+) */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

globalThis.window = globalThis;
const root = path.join(__dirname, '..');
const load = (f) => require(path.join(root, f));
['data/defaults.js', 'data/spec-schema.js', 'data/changelog.js', 'js/core.js', 'js/engine.js', 'js/db.js', 'lang/en.js', 'lang/ms.js'].forEach(load);
const { MD, MD_DATA } = globalThis;
const E = MD.engine;
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('foam: volume, weight and cost per kg', () => {
  const foams = [{ id: 'hr', density: 35, price: 20, basis: 'kg' }];
  const r = E.cushionFoam({ w: 60, d: 60, qty: 3, layers: [{ foamId: 'hr', t: 10 }] }, foams);
  near(r.unitVol, 0.036);
  near(r.vol, 0.108);
  near(r.kg, 3.78);
  near(r.cost, 75.6);
  assert.equal(r.costMissing, false);
});

test('foam: price per m³, layer size override, missing grade flagged', () => {
  const foams = [{ id: 'a', density: 28, price: 500, basis: 'm3' }];
  const r = E.cushionFoam({ w: 50, d: 50, qty: 1, layers: [{ foamId: 'a', t: 10 }, { t: 2, w: 40, d: 40 }] }, foams);
  near(r.vol, 0.025 + 0.0032);
  near(r.cost, 12.5);
  assert.equal(r.costMissing, true);
  assert.equal(r.kgMissing, true);
});

test('cost summary: wastage from standards, overhead, target margin', () => {
  const std = { wastage: { fabric: 10 }, margin: { overhead: 20, target: 40 } };
  const s = E.costSummary({ lines: [{ group: 'fabric', qty: 10, unitCost: 20 }, { group: 'frame', qty: 1, unitCost: 100, waste: 5 }], price: 600 }, std);
  near(s.base, 300);
  near(s.waste, 25);
  near(s.direct, 325);
  near(s.overhead, 65);
  near(s.total, 390);
  near(s.target, 650);
  near(s.actualMargin, 35);
  near(s.groups.fabric, 220);
});

test('price / margin / markup helpers', () => {
  near(E.priceAtMargin(600, 40), 1000);
  near(E.priceAtMarkup(600, 50), 900);
  near(E.marginOf(600, 1000), 40);
  near(E.markupOf(600, 900), 50);
  assert.equal(E.priceAtMargin(600, 100), null);
});

test('fabric yield: shelf nesting, rotation, repeat, unplaced', () => {
  const a = E.fabricYield({ width: 140, pieces: [{ w: 70, h: 50, qty: 2 }], waste: 10 });
  assert.equal(a.lengthCm, 50);
  near(a.metres, 0.55);
  near(a.utilisation, 100);
  const b = E.fabricYield({ width: 140, pieces: [{ w: 70, h: 50, qty: 2 }], repeatV: 32 });
  assert.equal(b.lengthCm, 64);
  const c = E.fabricYield({ width: 140, pieces: [{ w: 150, h: 100, qty: 1 }] });
  assert.equal(c.unplaced.length, 1);
  const d = E.fabricYield({ width: 140, pieces: [{ w: 150, h: 100, qty: 1 }], rotate: true });
  assert.equal(d.unplaced.length, 0);
  assert.equal(d.lengthCm, 150);
  assert.equal(E.fabricYield({ pieces: [] }).error, 'width');
});

test('profile: back angle geometry', () => {
  const p = E.profile({ overallD: 95, overallH: 85, seatH: 45, seatD: 55, seatPitch: 5, backAngle: 105 });
  near(p.theta, 70);
  assert.ok(p.topX > 55 && p.topX < 95);
  assert.equal(E.profile({ overallD: 95 }), null);
});

test('checks: impossible geometry is an error', () => {
  const m = E.normalize({ category: '3-seater', dims: { seatH: 46, armH: 44, legH: 50, overallH: 40, overallD: 80, seatD: 85 } });
  const keys = E.checks(m, MD_DATA.standards, MD_DATA.typical).map((c) => c.level + ':' + c.key);
  assert.ok(keys.includes('error:chk.armBelowSeat'));
  assert.ok(keys.includes('error:chk.legAboveSeat'));
  assert.ok(keys.includes('error:chk.heightBelowSeat'));
  assert.ok(keys.includes('error:chk.seatDeeper'));
});

test('checks: width chain, own standard beats typical range, rake needs depth', () => {
  const std = MD.clone(MD_DATA.standards);
  std.dims['3-seater'] = { seatH: 44 };
  const m = E.normalize({ category: '3-seater', dims: { overallW: 220, seatW: 180, armW: 15, seatH: 48, seatD: 70, overallD: 72, overallH: 90, backAngle: 115 } });
  const c = E.checks(m, std, MD_DATA.typical);
  const by = (k) => c.find((x) => x.key === k);
  assert.equal(by('chk.widthChain').vars.calc, 210);
  assert.equal(by('chk.offStandard').vars.field, 'dims.seatH');
  assert.ok(!c.some((x) => x.key === 'chk.outsideTypical' && x.vars.field === 'dims.seatH'));
  assert.ok(c.some((x) => x.key === 'chk.outsideTypical' && x.vars.field === 'dims.seatD'));
  assert.ok(by('chk.rakeDepth'));
});

test('checks: ottoman has no arm checks; L-shape skips width chain', () => {
  const o = E.normalize({ category: 'Ottoman', dims: { seatH: 44, armH: 40 } });
  assert.ok(!E.checks(o, MD_DATA.standards, {}).some((c) => c.key === 'chk.armBelowSeat'));
  const l = E.normalize({ category: 'L-shape', dims: { overallW: 300, seatW: 180, armW: 15 } });
  assert.ok(!E.checks(l, MD_DATA.standards, {}).some((c) => c.key === 'chk.widthChain'));
});

test('completeness counts required fields, cushions and media', () => {
  const m = E.normalize({ name: 'A', code: 'A1', category: '3-seater' });
  const a = E.completeness(m, 0);
  assert.ok(a.missing.includes('dims.seatH') && a.missing.includes('cushions') && a.missing.includes('media'));
  assert.ok(a.pct > 0 && a.pct < 30);
});

test('diff: numbers vs strings, lists, ignored fields', () => {
  const a = E.normalize({ name: 'A', dims: { seatD: 55 }, cushions: [], updated: 1 });
  const b = MD.clone(a);
  b.dims.seatD = '55';
  b.updated = 2;
  assert.deepEqual(E.diff(a, b), []);
  b.dims.seatD = 58;
  b.cushions.push({ id: 'x', name: 'Seat', layers: [] });
  b.frame.primary = 'Rubberwood';
  const d = E.diff(a, b);
  assert.deepEqual(d.find((x) => x.k === 'dims.seatD'), { k: 'dims.seatD', from: 55, to: 58 });
  assert.ok(d.find((x) => x.k === 'cushions' && x.list));
  assert.ok(d.find((x) => x.k === 'frame.primary'));
});

test('migrations run in order and only above the stored version', () => {
  const saved = MD.migrations;
  const sv = MD.SCHEMA_VERSION;
  MD.SCHEMA_VERSION = 3;
  MD.migrations = [
    { to: 2, models: (m) => Object.assign(m, { a: (m.a || '') + '2' }) },
    { to: 3, models: (m) => Object.assign(m, { a: m.a + '3' }) }
  ];
  assert.equal(MD.migrateRecord('models', { a: '1' }, 1).a, '123');
  assert.equal(MD.migrateRecord('models', { a: '1' }, 2).a, '13');
  assert.equal(MD.migrateRecord('notes', { a: '1' }, 1).a, '1');
  MD.migrations = saved;
  MD.SCHEMA_VERSION = sv;
});

test('units round-trip', () => {
  near(E.units.cm_in.f(2.54), 1);
  near(E.units.m2_ft2.r(E.units.m2_ft2.f(3)), 3);
  near(E.units.kgm3_lbft3.f(16.018463), 1);
});

test('language packs: every key used in code exists in en and ms', () => {
  const files = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p);
  });
  walk(path.join(root, 'js'));
  const keys = new Set();
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) if (!m[1].endsWith('.')) keys.add(m[1]);
  }
  MD_DATA.spec.forEach((s) => { keys.add('sec.' + s.id); s.fields.forEach((f) => keys.add('f.' + f.k)); });
  E.DIM_KEYS.forEach((k) => keys.add('f.dims.' + k));
  MD_DATA.statuses.forEach((s) => keys.add('status.' + s));
  MD_DATA.costGroups.forEach((g) => keys.add('group.' + g));
  MD_DATA.noteCats.forEach((c) => keys.add('notecat.' + c));
  ['chk.armBelowSeat', 'chk.legAboveSeat', 'chk.heightBelowSeat', 'chk.seatDeeper', 'chk.seatWider', 'chk.armAboveTop', 'chk.backAngle',
    'chk.pitchForward', 'chk.widthChain', 'chk.rakeDepth', 'chk.offStandard', 'chk.outsideTypical', 'chk.reclinerNoMech', 'chk.costNoPrice', 'chk.foamNoGrade',
    'calc.foam', 'calc.fabric', 'calc.price', 'calc.convert', 'calc.foamDesc', 'calc.fabricDesc', 'calc.priceDesc', 'calc.convertDesc',
    'media.photo', 'media.sketch', 'sk.pen', 'sk.line', 'sk.marker', 'sk.eraser', 'lib.sort.updated', 'lib.sort.created', 'lib.sort.name', 'lib.sort.code',
    'cmp.complete', 'cmp.cushions', 'cmp.foamVol', 'cmp.foamKg', 'cmp.costTotal', 'cmp.target', 'cmp.price', 'cmp.margin', 'cmp.rev',
    'sec.overview', 'sec.media', 'sec.history', 'rev.create', 'rev.import', 'rev.duplicate', 'rev.edit', 'rev.status'].forEach((k) => keys.add(k));
  for (const code of ['en', 'ms']) {
    const s = MD.i18n.packs[code].strings;
    const missing = [...keys].filter((k) => s[k] == null);
    assert.deepEqual(missing, [], `${code} pack is missing keys`);
  }
});
