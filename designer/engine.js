// Morosa Designer engine: pure sofa design maths (no page code), so it can be tested on its own.
// All sizes are in centimetres unless a name says otherwise.
(function (root) {
'use strict';

const TYPES = ['1-seater', '2-seater', '3-seater', '4-seater', 'L-shape', 'Chaise sofa', 'Modular', 'Sofa bed'];
const ARMS = ['Track', 'Rounded', 'Rolled', 'Armless'];
const BACKS = ['Loose cushions', 'Tight back', 'Tufted tight back'];
const SEATS = ['Loose cushions', 'Bench cushion', 'Tight seat'];
const LEGS = ['Tapered wood', 'Metal block', 'Metal hairpin', 'Bun feet', 'Hidden plinth'];
const SUSP = ['Zigzag springs', 'Elastic webbing', 'Pocket springs on zigzag', 'Plywood deck'];
const DENS = ['18D', '23D', '25D', '28D', '30D', '32D', '35D', 'HR40', 'Memory foam'];
const STATUS = ['Idea', 'Concept', 'Developed', 'Prototype', 'Final'];

const SEATS_FOR = { '1-seater': 1, '2-seater': 2, '3-seater': 3, '4-seater': 4, 'L-shape': 3, 'Chaise sofa': 3, 'Modular': 3, 'Sofa bed': 3 };
const WIDTH_FOR = { '1-seater': 95, '2-seater': 165, '3-seater': 215, '4-seater': 270, 'L-shape': 280, 'Chaise sofa': 240, 'Modular': 300, 'Sofa bed': 205 };

function defaultParams(type) {
  type = TYPES.includes(type) ? type : '3-seater';
  return {
    type, seats: SEATS_FOR[type], W: WIDTH_FOR[type], D: 95, H: 85,
    seatH: 44, seatD: 56, armStyle: 'Track', armW: 18, armH: 62,
    backStyle: 'Loose cushions', backPitch: 105, seatStyle: 'Loose cushions',
    seatCushT: 14, backCushT: 16, legType: 'Tapered wood', legH: 12,
    chaiseL: 160, chaiseSide: 'Right', door: 80
  };
}

function defaultSpec() {
  return {
    timber: 'Kiln-dried meranti', section: '45 x 70 mm', ply: '12 mm plywood', joinery: 'Dowelled and glued, corner blocks screwed',
    suspension: 'Zigzag springs', seatFoam: '32D', backFoam: '23D', armFoam: '25D', topper: '', wrap: 'Dacron 150 g/m²',
    backFill: 'Foam core with fibre wrap', fabricMat: '', fabricColour: '', fabricHex: '#7b8cc4', fabricPrice: '',
    rollW: 140, repeat: 0, railroad: false, fabricWaste: 10, lining: 'Non-woven deck cloth',
    legFinish: '', stitching: 'Single top-stitch on cushion edges', notes: ''
  };
}

const n = v => (v === '' || v == null || isNaN(+v)) ? 0 : +v;
const r1 = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Fill gaps and keep every value in a sane range so drawings never break.
function norm(p) {
  const d = defaultParams(p && p.type);
  const o = Object.assign({}, d, p || {});
  for (const k of Object.keys(d)) if (typeof d[k] === 'number') o[k] = n(o[k]) || d[k];
  o.seats = clamp(Math.round(o.seats), 1, 6);
  o.W = clamp(o.W, 50, 500); o.D = clamp(o.D, 50, 200); o.H = clamp(o.H, 40, 140);
  o.legH = clamp(o.legH, 0, 40); o.seatCushT = clamp(o.seatCushT, 4, 30); o.backCushT = clamp(o.backCushT, 4, 30);
  o.seatH = clamp(o.seatH, o.legH + o.seatCushT + 6, o.H - 5);
  o.armW = o.armStyle === 'Armless' ? 0 : clamp(o.armW, 5, 45);
  o.armH = clamp(o.armH, o.seatH, o.H + 20);
  o.seatD = clamp(o.seatD, 30, o.D - 10);
  o.backPitch = clamp(o.backPitch, 90, 130);
  o.chaiseL = clamp(o.chaiseL, o.D + 20, 260);
  if (!ARMS.includes(o.armStyle)) o.armStyle = d.armStyle;
  if (!BACKS.includes(o.backStyle)) o.backStyle = d.backStyle;
  if (!SEATS.includes(o.seatStyle)) o.seatStyle = d.seatStyle;
  if (!LEGS.includes(o.legType)) o.legType = d.legType;
  if (o.chaiseSide !== 'Left') o.chaiseSide = 'Right';
  return o;
}

// Derived geometry used by drawings, engineering and checks.
function geo(p) {
  p = norm(p);
  const arms = p.armStyle === 'Armless' ? 0 : 2;
  const iw = p.W - arms * p.armW;
  const seatW = iw / p.seats;
  const looseBack = p.backStyle === 'Loose cushions';
  const backDepth = p.D - p.seatD;                       // frame + back cushion, measured on plan
  const backFrame = Math.max(8, backDepth - (looseBack ? p.backCushT : 0));
  const deckH = p.seatH - p.seatCushT - 3;               // top of the suspension deck
  const cushD = p.D - backFrame - 2;                     // seat cushion depth (runs under the back cushion)
  const backAbove = p.H - p.seatH;
  const armAbove = p.armH - p.seatH;
  const chaise = p.type === 'L-shape' || p.type === 'Chaise sofa';
  const ext = chaise ? p.chaiseL - p.D : 0;              // how far the chaise sticks out past the main depth
  const chaiseW = chaise ? seatW + (arms ? p.armW : 0) : 0;
  return { p, arms, iw, seatW, looseBack, backDepth, backFrame, deckH, cushD, backAbove, armAbove, chaise, ext, chaiseW };
}

// ---------- ergonomics ----------
function band(v, ok, warn) {
  if (v >= ok[0] && v <= ok[1]) return 'ok';
  if (warn && v >= warn[0] && v <= warn[1]) return 'warn';
  return 'bad';
}
function checks(p) {
  const g = geo(p); p = g.p;
  const out = [];
  const add = (id, label, value, unit, guide, level, tip) => out.push({ id, label, value: r1(value), unit, guide, level, tip });
  add('seatH', 'Seat height', p.seatH, 'cm', '40 to 48', band(p.seatH, [40, 48], [37, 50]),
    p.seatH < 40 ? 'Low seats are hard to get out of, especially for older users.' : p.seatH > 48 ? 'Feet may not rest flat; most adults prefer 42 to 46 cm.' : 'Comfortable for most adults.');
  add('seatD', 'Usable seat depth', p.seatD, 'cm', '50 to 60', band(p.seatD, [50, 60], [46, 68]),
    p.seatD < 50 ? 'Shallow: upright and formal, thighs get little support.' : p.seatD > 60 ? 'Deep lounge seat: good for curling up, needs back cushions for upright sitting.' : 'Supports the thigh without pressing behind the knee.');
  add('pitch', 'Back angle', p.backPitch, '°', '100 to 112', band(p.backPitch, [100, 112], [95, 120]),
    p.backPitch < 100 ? 'Very upright, feels like a dining chair.' : p.backPitch > 112 ? 'Very reclined, hard to sit up and read or eat.' : 'Relaxed but still upright enough to talk and read.');
  add('back', 'Back height above seat', g.backAbove, 'cm', '35 to 55', band(g.backAbove, [35, 55], [28, 65]),
    g.backAbove < 35 ? 'Low back: supports the lower back only, no shoulder support.' : g.backAbove > 55 ? 'High back: supports the head, looks heavy in small rooms.' : 'Supports the back up to the shoulder blades.');
  if (g.arms) add('arm', 'Arm height above seat', g.armAbove, 'cm', '15 to 28', band(g.armAbove, [15, 28], [10, 35]),
    g.armAbove < 15 ? 'Low arm: fine to lie on, gives little elbow support.' : g.armAbove > 28 ? 'High arm: shoulders lift when resting the elbow.' : 'Elbow rests naturally.');
  add('width', 'Seat width per person', g.seatW, 'cm', '55 or more', g.seatW >= 55 ? 'ok' : g.seatW >= 50 ? 'warn' : 'bad',
    g.seatW < 55 ? 'Tight for adults sitting side by side. Widen the sofa or reduce the arm width.' : 'Room for one adult per seat.');
  add('cush', 'Seat cushion thickness', p.seatCushT, 'cm', '10 to 18', band(p.seatCushT, [10, 18], [8, 22]),
    p.seatCushT < 10 ? 'Thin: you may feel the frame or springs.' : p.seatCushT > 18 ? 'Thick: sinks a lot and loses shape faster.' : 'Good balance of comfort and shape.');
  add('backframe', 'Back frame depth', g.backFrame, 'cm', '15 to 30', band(g.backFrame, [15, 30], [10, 38]),
    g.backFrame < 15 ? 'Very thin back: little room for frame, springs and padding.' : g.backFrame > 30 ? 'Thick back eats into the seat; overall depth gets large.' : 'Room for frame, springs and padding.');
  const legsOff = p.legType === 'Hidden plinth' ? 0 : p.legH;  // bolt-on legs come off for delivery
  const smallest = Math.min(p.D, p.H - legsOff);
  add('door', 'Fits through a ' + p.door + ' cm door', smallest, 'cm', 'under ' + (p.door - 2), smallest <= p.door - 2 ? 'ok' : smallest <= p.door ? 'warn' : 'bad',
    smallest <= p.door - 2 ? 'Can be carried in on its back or side' + (legsOff ? ' with the legs off.' : '.') : 'Too big to carry in whole. Make the back or arms detachable, or use bolt-on legs.' + (g.chaise ? ' The chaise should be a separate section.' : ''));
  return out;
}
function score(list) {
  const bad = list.filter(c => c.level === 'bad').length, warn = list.filter(c => c.level === 'warn').length;
  return { bad, warn, ok: list.length - bad - warn, level: bad ? 'bad' : warn ? 'warn' : 'ok' };
}

// ---------- engineering ----------
// Frame cut list: lengths are finished lengths, before joints are cut.
function frameList(p, spec) {
  const g = geo(p); p = g.p; spec = Object.assign(defaultSpec(), spec || {});
  const rows = [], T = 4.5;  // rail thickness used to work out inside lengths
  const add = (part, qty, len, section, note) => { if (qty > 0 && len > 0) rows.push({ part, qty, len: r1(len), section: section || spec.section, note: note || '' }); };
  const base = Math.max(10, g.deckH - p.legH);
  add('Seat front rail', 1, g.iw, null, 'Top edge at ' + r1(g.deckH) + ' cm from floor');
  add('Seat back rail', 1, g.iw);
  add('Seat stretcher', Math.max(1, p.seats - 1), p.D - 2 * T, '45 x 45 mm', 'Between seat rails, one at each cushion joint');
  if (g.arms) {
    add('Arm front post', g.arms, p.armH - p.legH, '45 x 45 mm');
    add('Arm back post', g.arms, p.armH - p.legH, '45 x 45 mm');
    add('Arm top rail', g.arms, p.D - 2 * T, '45 x 45 mm');
    add('Arm bottom rail', g.arms, p.D - 2 * T);
    add('Arm seat-level rail', g.arms, p.D - 2 * T, '45 x 45 mm', 'Carries the seat rails');
  } else {
    add('End seat rail', 2, p.D - 2 * T, null, 'Armless: closes each end');
  }
  add('Back upright', p.seats + 1, p.H - p.legH - T, '45 x 45 mm', 'Set back at ' + p.backPitch + '° to the seat');
  add('Back top rail', 1, g.iw);
  add('Back lumbar rail', 1, g.iw, '45 x 45 mm', 'About 18 cm above the seat');
  if (g.chaise) {
    add('Chaise side rail', 2, g.ext, null, p.chaiseSide + ' side extension');
    add('Chaise front rail', 1, g.chaiseW);
    add('Chaise stretcher', 1, g.chaiseW - 2 * T, '45 x 45 mm');
  }
  const legs = 4 + (p.W > 200 ? 2 : 0) + (g.chaise ? 2 : 0);
  const totalM = rows.reduce((a, r) => a + r.qty * r.len, 0) / 100;
  const ply = [];
  const addP = (part, qty, w, h) => { if (qty > 0 && w > 0 && h > 0) ply.push({ part, qty, w: r1(w), h: r1(h) }); };
  if (g.arms) { addP('Inside arm panel', g.arms, p.D, p.armH - g.deckH); addP('Outside arm panel', g.arms, p.D, p.armH - p.legH); }
  addP('Back panel', 1, g.iw, p.H - g.deckH);
  addP('Seat front panel', 1, g.iw, base);
  if (spec.suspension === 'Plywood deck') addP('Seat deck', 1, g.iw, p.D - g.backFrame);
  if (g.chaise) addP('Chaise front panel', 1, g.chaiseW, base);
  const plyM2 = ply.reduce((a, r) => a + r.qty * r.w * r.h, 0) / 10000;
  const sheets = Math.ceil(plyM2 * 1.2 / 2.9768);  // 244 x 122 cm sheet, 20% offcut
  return { rows, totalM: r1(totalM * 1.1), ply, plyM2: Math.round(plyM2 * 100) / 100, sheets, legs };
}

function suspension(p, spec) {
  const g = geo(p); p = g.p; const s = (spec && spec.suspension) || 'Zigzag springs';
  const out = { type: s, rows: [], springM: 0, webM: 0, pockets: 0 };
  const seatSpan = p.D - g.backFrame;
  if (s === 'Zigzag springs' || s === 'Pocket springs on zigzag') {
    const n1 = Math.ceil(g.iw / 13) + (g.chaise ? Math.ceil(g.chaiseW / 13) : 0);
    out.rows.push({ part: 'Seat zigzag springs, about 13 cm apart', qty: n1, len: r1(seatSpan) });
    out.springM += n1 * seatSpan / 100;
    if (s === 'Pocket springs on zigzag') { out.pockets = p.seats + (g.chaise ? 1 : 0); out.rows.push({ part: 'Pocket spring unit, one per seat cushion', qty: out.pockets, len: 0 }); }
  } else if (s === 'Elastic webbing') {
    const a = Math.ceil(g.iw / 9), b = Math.ceil(seatSpan / 9);
    out.rows.push({ part: 'Seat webbing, front to back', qty: a, len: r1(seatSpan) });
    out.rows.push({ part: 'Seat webbing, side to side', qty: b, len: r1(g.iw) });
    out.webM += (a * seatSpan + b * g.iw) / 100;
  }
  {
    const bh = p.H - g.deckH - 8, nb = Math.ceil(g.iw / 9);
    out.rows.push({ part: 'Back webbing, vertical', qty: nb, len: r1(bh) });
    out.webM += nb * bh / 100;
  }
  out.springM = r1(out.springM * 1.05); out.webM = r1(out.webM * 1.1);
  return out;
}

function foamList(p, spec) {
  const g = geo(p); p = g.p; spec = Object.assign(defaultSpec(), spec || {});
  const rows = [];
  const add = (part, qty, L, W, T, dens) => { if (qty > 0 && L > 0 && W > 0 && T > 0) rows.push({ part, qty, L: r1(L), W: r1(W), T: r1(T), dens }); };
  const core = Math.max(4, p.seatCushT - 1);  // 1 cm goes to the wrap
  if (p.seatStyle === 'Loose cushions') add('Seat cushion', p.seats, g.cushD, g.seatW - 1, core, spec.seatFoam);
  else if (p.seatStyle === 'Bench cushion') add('Bench seat cushion', 1, g.cushD, g.iw - 1, core, spec.seatFoam);
  else add('Tight seat pad', 1, g.cushD, g.iw, core, spec.seatFoam);
  if (g.chaise) add('Chaise seat cushion', 1, p.chaiseL - g.backFrame - 2, g.seatW - 1, core, spec.seatFoam);
  const bh = g.backAbove - 2;
  if (p.backStyle === 'Loose cushions') add('Back cushion', p.seats, bh, g.seatW - 1, Math.max(4, p.backCushT - 1), spec.backFoam);
  else add('Tight back pad', 1, bh, g.iw, Math.max(4, Math.min(10, p.backCushT)), spec.backFoam);
  add('Back panel padding', 1, p.H - g.deckH, g.iw, 2, spec.armFoam);
  if (g.arms) {
    add('Inside arm', g.arms, p.D, p.armH - g.deckH, 3, spec.armFoam);
    add('Arm top', g.arms, p.D, p.armW, p.armStyle === 'Rounded' || p.armStyle === 'Rolled' ? 5 : 3, spec.armFoam);
    add('Arm front', g.arms, p.armH - p.legH, p.armW, 2, spec.armFoam);
    add('Outside arm', g.arms, p.D, p.armH - p.legH, 1, '18D');
  }
  add('Seat front rail', 1, g.iw, Math.max(5, g.deckH - p.legH), 2, spec.armFoam);
  if (spec.topper) add('Seat topper (' + spec.topper + ')', p.seatStyle === 'Loose cushions' ? p.seats : 1, g.cushD, p.seatStyle === 'Loose cushions' ? g.seatW - 1 : g.iw, 2, spec.topper);
  const vol = {};
  for (const r of rows) vol[r.dens] = (vol[r.dens] || 0) + r.qty * r.L * r.W * r.T / 1e6;
  for (const k in vol) vol[k] = Math.round(vol[k] * 1.08 * 1000) / 1000;  // 8% cutting loss
  // Fibre wrap covers loose cushions on every face, and pads the front faces of the rest.
  let wrap = 0;
  for (const r of rows) {
    const loose = /cushion/i.test(r.part);
    wrap += r.qty * (loose ? 2 * (r.L * r.W + r.L * r.T + r.W * r.T) : r.L * r.W) / 10000;
  }
  return { rows, vol, wrapM2: Math.round(wrap * 1.1 * 100) / 100 };
}

// Fabric panels, sizes already include seam or pull allowance. across = width on the sofa, along = height/length.
function panels(p) {
  const g = geo(p); p = g.p; const out = [];
  const add = (part, qty, w, h, kind) => { if (qty > 0 && w > 0 && h > 0) out.push({ part, qty, w: r1(w), h: r1(h), kind: kind || 'main' }); };
  const S = 3, PULL = 10;  // 1.5 cm seams each side; 5 cm each side to grip and staple
  const box = (part, qty, a, b, t) => {
    add(part + ' top and bottom', qty * 2, a + S, b + S);
    add(part + ' boxing strip', qty, t + S, 2 * (a + b) + S, 'strip');
  };
  if (p.seatStyle === 'Loose cushions') box('Seat cushion', p.seats, g.seatW, g.cushD, p.seatCushT);
  else if (p.seatStyle === 'Bench cushion') box('Bench cushion', 1, g.iw, g.cushD, p.seatCushT);
  else add('Tight seat cover', 1, g.iw + PULL, g.cushD + p.seatCushT + PULL);
  if (g.chaise) box('Chaise cushion', 1, g.seatW, p.chaiseL - g.backFrame - 2, p.seatCushT);
  const bh = g.backAbove - 2;
  if (p.backStyle === 'Loose cushions') box('Back cushion', p.seats, g.seatW, bh, p.backCushT);
  add('Inside back', 1, g.iw + PULL, p.H - g.deckH + (p.backStyle === 'Loose cushions' ? 0 : p.backCushT) + PULL);
  add('Outside back', 1, p.W + 6, p.H - p.legH + 6);
  if (g.arms) {
    const top = p.armStyle === 'Rounded' || p.armStyle === 'Rolled' ? p.armW * 1.6 : p.armW;
    add('Inside arm and arm top', g.arms, p.D + PULL, p.armH - g.deckH + top + PULL);
    add('Outside arm', g.arms, p.D + 6, p.armH - p.legH + 6);
    add('Arm front', g.arms, p.armW + 6, p.armH - p.legH + 6);
  }
  add('Seat front rail', 1, g.iw + PULL, g.deckH - p.legH + PULL);
  if (g.chaise) {
    add('Chaise side', 1, g.ext + PULL, g.deckH - p.legH + PULL);
    add('Chaise front', 1, g.chaiseW + PULL, g.deckH - p.legH + PULL);
  }
  add('Seat deck', 1, g.iw + PULL, p.D - g.backFrame + PULL, 'lining');
  add('Dust cover (under)', 1, p.W, p.D + (g.chaise ? g.ext : 0), 'lining');
  return out;
}

// Shelf packing along the roll. Good enough for a cost estimate, not a cutting marker.
function fabric(p, spec) {
  spec = Object.assign(defaultSpec(), spec || {});
  const R = Math.max(50, n(spec.rollW) || 140), rep = Math.max(0, n(spec.repeat)), waste = n(spec.fabricWaste);
  const list = panels(p), pieces = [], seams = [];
  let liningM2 = 0;
  for (const pn of list) {
    if (pn.kind === 'lining') { liningM2 += pn.qty * pn.w * pn.h / 10000; continue; }
    // Plain fabric is cut with width across the roll; railroaded fabric is turned 90°.
    let across = spec.railroad ? pn.h : pn.w, along = spec.railroad ? pn.w : pn.h;
    if (pn.kind === 'strip') { across = pn.w; along = pn.h; }  // strips always run along the roll
    let qty = pn.qty;
    if (across > R) {
      const parts = Math.ceil(across / (R - 3));
      seams.push(pn.part);
      across = across / parts + 3; qty *= parts;
    }
    for (let i = 0; i < qty; i++) pieces.push({ part: pn.part, across, along });
  }
  pieces.sort((a, b) => b.along - a.along || b.across - a.across);
  const rowsUsed = [];
  for (const pc of pieces) {
    let row = rowsUsed.find(r => r.used + pc.across <= R && pc.along <= r.len);
    if (!row) { row = { used: 0, len: pc.along }; rowsUsed.push(row); }
    row.used += pc.across;
  }
  let len = 0;
  for (const r of rowsUsed) len += rep > 0 ? Math.ceil(r.len / rep) * rep : r.len;
  const net = len / 100, metres = Math.ceil(net * (1 + waste / 100) * 10) / 10;
  return { panels: list, netM: r1(net), metres, rollW: R, repeat: rep, waste, seams, liningM2: Math.round(liningM2 * 100) / 100 };
}

// ---------- costing ----------
function defaultRates() {
  return {
    currency: 'RM', timberM: '', plySheet: '', springM: '', webM: '', pocket: '',
    foam: { '18D': '', '23D': '', '25D': '', '28D': '', '30D': '', '32D': '', '35D': '', 'HR40': '', 'Memory foam': '' },
    wrapM2: '', liningM2: '', fabricM: '', leg: '', misc: '', labourHr: '',
    mins: { frame: 120, foam: 45, sewing: 150, upholstery: 180, finishing: 30 },
    overhead: 15, margin: 35
  };
}
const STAGES = [['frame', 'Frame making'], ['foam', 'Foam cutting and gluing'], ['sewing', 'Sewing covers'], ['upholstery', 'Upholstery'], ['finishing', 'Finishing and QC']];

function bom(p, spec, rates, fabricPricePerM) {
  spec = Object.assign(defaultSpec(), spec || {});
  rates = Object.assign(defaultRates(), rates || {});
  rates.foam = Object.assign(defaultRates().foam, rates.foam || {});
  rates.mins = Object.assign(defaultRates().mins, rates.mins || {});
  const fr = frameList(p, spec), su = suspension(p, spec), fo = foamList(p, spec), fa = fabric(p, spec);
  const lines = [], missing = [];
  const add = (group, item, qty, unit, price, label) => {
    if (!(qty > 0)) return;
    const has = price !== '' && price != null && !isNaN(+price);
    if (!has) missing.push(label || item);
    lines.push({ group, item, qty: Math.round(qty * 1000) / 1000, unit, price: has ? +price : null, total: has ? qty * +price : 0 });
  };
  add('Frame', spec.timber + ' ' + spec.section, fr.totalM, 'm', rates.timberM, 'Timber per metre');
  add('Frame', spec.ply + ' (244 x 122 cm)', fr.sheets, 'sheet', rates.plySheet, 'Plywood per sheet');
  add('Suspension', 'Zigzag springs', su.springM, 'm', rates.springM, 'Zigzag spring per metre');
  add('Suspension', 'Elastic webbing', su.webM, 'm', rates.webM, 'Webbing per metre');
  add('Suspension', 'Pocket spring units', su.pockets, 'pc', rates.pocket, 'Pocket spring unit');
  for (const k of Object.keys(fo.vol)) add('Foam', 'Foam ' + k, fo.vol[k], 'm³', rates.foam[k], 'Foam ' + k + ' per m³');
  add('Foam', spec.wrap || 'Fibre wrap', fo.wrapM2, 'm²', rates.wrapM2, 'Fibre wrap per m²');
  const fp = n(fabricPricePerM) || (spec.fabricPrice !== '' ? spec.fabricPrice : rates.fabricM);
  add('Cover', 'Main fabric (' + fa.rollW + ' cm roll)', fa.metres, 'm', fp === 0 ? '' : fp, 'Fabric per metre');
  add('Cover', spec.lining || 'Lining', fa.liningM2, 'm²', rates.liningM2, 'Lining per m²');
  add('Hardware', 'Legs', fr.legs, 'pc', rates.leg, 'Leg price');
  add('Hardware', 'Staples, glue, thread, zips', 1, 'set', rates.misc, 'Sundries per sofa');
  const materialsTotal = lines.reduce((a, l) => a + l.total, 0);
  const lab = STAGES.map(([k, label]) => ({ k, label, mins: n(rates.mins[k]) }));
  const mins = lab.reduce((a, l) => a + l.mins, 0);
  const labourOk = rates.labourHr !== '' && !isNaN(+rates.labourHr);
  if (!labourOk && mins) missing.push('Labour rate per hour');
  const labour = labourOk ? mins / 60 * +rates.labourHr : 0;
  const overhead = (materialsTotal + labour) * n(rates.overhead) / 100;
  const cost = materialsTotal + labour + overhead;
  const m = clamp(n(rates.margin), 0, 95);
  const price = cost > 0 ? Math.ceil(cost / (1 - m / 100) / 10) * 10 : 0;
  return { lines, missing, materialsTotal, lab, mins, labour, overhead, cost, margin: m, price, frame: fr, susp: su, foam: fo, fabric: fa, currency: rates.currency || 'RM' };
}

// ---------- revisions ----------
const LABELS = {
  type: 'Type', seats: 'Seats', W: 'Width', D: 'Depth', H: 'Height', seatH: 'Seat height', seatD: 'Seat depth',
  armStyle: 'Arm style', armW: 'Arm width', armH: 'Arm height', backStyle: 'Back style', backPitch: 'Back angle',
  seatStyle: 'Seat style', seatCushT: 'Seat cushion thickness', backCushT: 'Back cushion thickness', legType: 'Legs', legH: 'Leg height',
  chaiseL: 'Chaise length', chaiseSide: 'Chaise side', door: 'Door width',
  timber: 'Timber', section: 'Rail section', ply: 'Plywood', joinery: 'Joinery', suspension: 'Suspension', seatFoam: 'Seat foam',
  backFoam: 'Back foam', armFoam: 'Arm foam', topper: 'Seat topper', wrap: 'Wrap', backFill: 'Back fill', fabricMat: 'Fabric',
  fabricColour: 'Fabric colour', fabricHex: 'Colour', fabricPrice: 'Fabric price', rollW: 'Roll width', repeat: 'Pattern repeat',
  railroad: 'Railroaded', fabricWaste: 'Fabric wastage', lining: 'Lining', legFinish: 'Leg finish', stitching: 'Stitching', notes: 'Spec notes'
};
function diff(a, b) {
  const out = [];
  for (const sect of ['params', 'spec']) {
    const x = (a && a[sect]) || {}, y = (b && b[sect]) || {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (k === 'fabricHex') continue;
      if (String(x[k] ?? '') !== String(y[k] ?? '')) out.push({ k, label: LABELS[k] || k, from: x[k] ?? '', to: y[k] ?? '' });
    }
  }
  return out;
}

const api = { TYPES, ARMS, BACKS, SEATS, LEGS, SUSP, DENS, STATUS, STAGES, LABELS, defaultParams, defaultSpec, defaultRates, norm, geo, checks, score, frameList, suspension, foamList, panels, fabric, bom, diff };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MD = api;
})(typeof window !== 'undefined' ? window : globalThis);
