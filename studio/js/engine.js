/* =========================================================================
   Morosa Designer: engine.js
   Pure design logic: model shape, foam volume / weight / cost, costing,
   fabric yield (shelf nesting), design checks, completeness, revision diff,
   side-profile geometry, unit conversion. No DOM. Unit-tested in tests/.
   All inputs in cm, degrees, kg/m³, RM.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = (G.MD = G.MD || {});
  const D = () => G.MD_DATA || {};
  const n = (v) => {
    if (v === '' || v == null) return null;
    const x = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(x) ? x : null;
  };
  const uid = () => (MD.uid ? MD.uid() : Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
  const getp = (o, p) => String(p).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const empty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
  const E = (MD.engine = {});
  E.n = n;

  /* ---------- model shape ---------- */
  E.normalize = (m) => {
    m = m || {};
    for (const k of ['dims', 'frame', 'suspension', 'cover', 'mechanism', 'comfort']) if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) m[k] = {};
    for (const k of ['cushions', 'hardware', 'revisions', 'mediaOrder']) if (!Array.isArray(m[k])) m[k] = [];
    if (!m.cost || typeof m.cost !== 'object') m.cost = {};
    if (!Array.isArray(m.cost.lines)) m.cost.lines = [];
    if (!m.status) m.status = 'concept';
    if (m.rev == null) m.rev = 0;
    if (!m.created) m.created = Date.now();
    if (!m.updated) m.updated = m.created;
    m.cushions.forEach((c) => { if (!c.id) c.id = uid(); if (!Array.isArray(c.layers)) c.layers = []; });
    m.hardware.forEach((h) => { if (!h.id) h.id = uid(); });
    m.cost.lines.forEach((l) => { if (!l.id) l.id = uid(); });
    return m;
  };
  E.newModel = (over) => {
    const now = Date.now();
    const m = E.normalize(Object.assign({ id: uid(), created: now, updated: now, name: '', code: '', category: '', status: 'concept' }, over || {}));
    m.revisions = [{ no: 0, at: now, kind: 'create', why: '', changes: [] }];
    return m;
  };

  /* ---------- foam ---------- */
  E.layerVolume = (w, d, t) => { w = n(w); d = n(d); t = n(t); return w && d && t ? (w * d * t) / 1e6 : 0; }; // m³
  E.foamById = (foams, id) => (id && (foams || []).find((f) => f.id === id)) || null;
  /* Cost of a volume of a foam grade: price per m³, or price per kg × density. Null if not priceable. */
  E.foamCost = (vol, f) => {
    if (!f || n(f.price) == null || !vol) return null;
    if (f.basis === 'm3') return vol * n(f.price);
    return n(f.density) ? vol * n(f.density) * n(f.price) : null;
  };
  /* Layers use the cushion's W × D unless the layer has its own. Manual density/price on a layer works without a library grade. */
  E.layerFoam = (L, foams) => E.foamById(foams, L.foamId) || (n(L.density) != null || n(L.price) != null ? { density: n(L.density), price: n(L.price), basis: L.basis || 'kg', name: '' } : null);
  E.cushionFoam = (c, foams) => {
    const qty = n(c.qty) == null ? 1 : n(c.qty);
    let vol = 0, kg = 0, cost = 0, kgMissing = false, costMissing = false;
    const layers = (c.layers || []).length ? c.layers : (n(c.t) ? [{ t: c.t }] : []);
    for (const L of layers) {
      const v = E.layerVolume(n(L.w) || c.w, n(L.d) || c.d, L.t);
      if (!v) continue;
      const f = E.layerFoam(L, foams);
      vol += v;
      if (f && n(f.density)) kg += v * n(f.density); else kgMissing = true;
      const cc = E.foamCost(v, f);
      if (cc == null) costMissing = true; else cost += cc;
    }
    return { qty, unitVol: vol, vol: vol * qty, kg: kg * qty, cost: cost * qty, kgMissing, costMissing };
  };
  /* Totals for a model, plus per-grade totals (used to create foam cost lines). */
  E.modelFoam = (m, foams) => {
    const out = { vol: 0, kg: 0, cost: 0, kgMissing: false, costMissing: false, byGrade: {} };
    for (const c of m.cushions || []) {
      const r = E.cushionFoam(c, foams);
      out.vol += r.vol; out.kg += r.kg; out.cost += r.cost;
      out.kgMissing = out.kgMissing || r.kgMissing; out.costMissing = out.costMissing || r.costMissing;
      const qty = r.qty;
      const layers = (c.layers || []).length ? c.layers : (n(c.t) ? [{ t: c.t }] : []);
      for (const L of layers) {
        const v = E.layerVolume(n(L.w) || c.w, n(L.d) || c.d, L.t) * qty;
        if (!v) continue;
        const key = L.foamId && E.foamById(foams, L.foamId) ? L.foamId : '_manual';
        const g = out.byGrade[key] || (out.byGrade[key] = { vol: 0, kg: 0 });
        g.vol += v;
        const f = E.layerFoam(L, foams);
        if (f && n(f.density)) g.kg += v * n(f.density);
      }
    }
    return out;
  };

  /* ---------- costing ---------- */
  E.wastePct = (line, std) => {
    if (n(line.waste) != null) return n(line.waste);
    const w = std && std.wastage && n(std.wastage[line.group]);
    return w == null ? 0 : w;
  };
  E.lineTotal = (line, std) => {
    const base = (n(line.qty) || 0) * (n(line.unitCost) || 0);
    const w = E.wastePct(line, std);
    return { base, waste: (base * w) / 100, total: base * (1 + w / 100), wastePct: w };
  };
  E.costSummary = (cost, std) => {
    cost = cost || {};
    const groups = {};
    let base = 0, waste = 0;
    for (const L of cost.lines || []) {
      const r = E.lineTotal(L, std);
      const g = L.group || 'other';
      groups[g] = (groups[g] || 0) + r.total;
      base += r.base;
      waste += r.waste;
    }
    const direct = base + waste;
    const ohPct = n(cost.overhead) != null ? n(cost.overhead) : (std && std.margin && n(std.margin.overhead)) || 0;
    const overhead = (direct * ohPct) / 100;
    const total = direct + overhead;
    const mPct = n(cost.margin) != null ? n(cost.margin) : std && std.margin ? n(std.margin.target) : null;
    const target = mPct != null && mPct < 100 && total > 0 ? total / (1 - mPct / 100) : null;
    const price = n(cost.price);
    const actualMargin = price && total ? ((price - total) / price) * 100 : null;
    const markup = price && total ? ((price - total) / total) * 100 : null;
    return { groups, base, waste, direct, ohPct, overhead, total, mPct, target, price, actualMargin, markup };
  };
  /* price ↔ margin ↔ markup */
  E.priceAtMargin = (cost, m) => (n(cost) != null && n(m) != null && n(m) < 100 ? n(cost) / (1 - n(m) / 100) : null);
  E.priceAtMarkup = (cost, k) => (n(cost) != null && n(k) != null ? n(cost) * (1 + n(k) / 100) : null);
  E.marginOf = (cost, price) => (n(price) ? ((n(price) - (n(cost) || 0)) / n(price)) * 100 : null);
  E.markupOf = (cost, price) => (n(cost) ? (((n(price) || 0) - n(cost)) / n(cost)) * 100 : null);

  /* ---------- fabric yield: shelf nesting along the roll ----------
     pieces: [{ name, w (across roll), h (along roll), qty }]. rotate: 90° allowed.
     repeatV: shelf heights rounded up to the vertical repeat so pieces stay on pattern.
     This is an estimate for costing, not a cutting plan. */
  E.fabricYield = (inp) => {
    const W = n(inp && inp.width);
    if (!W) return { error: 'width' };
    const rep = n(inp.repeatV) || 0;
    const items = [];
    for (const p of inp.pieces || []) {
      const w = n(p.w), h = n(p.h);
      const q = Math.max(0, Math.round(n(p.qty) == null ? 1 : n(p.qty)));
      if (!w || !h) continue;
      for (let i = 0; i < q; i++) items.push({ name: p.name || '', w, h, rot: false });
    }
    const unplaced = [];
    const ok = [];
    for (const it of items) {
      if (inp.rotate && it.h > it.w && it.h <= W) { const t = it.w; it.w = it.h; it.h = t; it.rot = true; }
      if (it.w > W) {
        if (inp.rotate && it.h <= W) { const t = it.w; it.w = it.h; it.h = t; it.rot = !it.rot; } else { unplaced.push(it); continue; }
      }
      ok.push(it);
    }
    ok.sort((a, b) => b.h - a.h || b.w - a.w);
    const shelves = [];
    let y = 0;
    for (const it of ok) {
      let s = shelves.find((x) => x.used + it.w <= W + 1e-9 && it.h <= x.h + 1e-9);
      if (!s) {
        const h = rep ? Math.ceil(it.h / rep - 1e-9) * rep : it.h;
        s = { y, h, used: 0 };
        shelves.push(s);
        y += h;
      }
      it.x = s.used;
      it.y = s.y;
      s.used += it.w;
    }
    const wPct = n(inp.waste) || 0;
    const area = ok.reduce((a, i) => a + i.w * i.h, 0);
    return { width: W, lengthCm: y, rawMetres: y / 100, metres: (y / 100) * (1 + wPct / 100), utilisation: y ? (area / (y * W)) * 100 : 0, placed: ok, unplaced, shelves, count: items.length };
  };

  /* ---------- side-profile geometry (cm, y up from floor, x from front) ----------
     Returns null if overall depth, overall height and seat height are not all set. */
  E.profile = (d) => {
    const D = n(d.overallD), H = n(d.overallH), sH = n(d.seatH);
    if (!D || !H || !sH) return null;
    const sD = n(d.seatD) || null;
    const pitch = n(d.seatPitch) || 0;
    const bA = n(d.backAngle);
    const lH = n(d.legH);
    const aH = n(d.armH);
    const rearH = sD ? sH - sD * Math.tan((pitch * Math.PI) / 180) : sH;
    let theta = null, topX = null;
    if (sD && bA) {
      theta = 180 - pitch - bA; // back face angle from horizontal, degrees
      const t = (theta * Math.PI) / 180;
      topX = Math.abs(Math.tan(t)) < 1e-6 ? null : sD + (H - rearH) / Math.tan(t);
    }
    return { D, H, sH, sD, pitch, bA, lH, aH, rearH, theta, topX };
  };

  /* ---------- design checks ----------
     level: 'error' (geometry cannot be right), 'warn' (off your standard / does not add up),
     'info' (outside the typical hint range, or something missing that affects cost). */
  E.DIM_KEYS = ['overallW', 'overallD', 'overallH', 'seatH', 'seatD', 'seatW', 'seatPitch', 'backAngle', 'backT', 'armH', 'armW', 'legH'];
  E.ANGLE_KEYS = ['seatPitch', 'backAngle'];
  E.checks = (m, std, typical) => {
    const d = m.dims || {};
    const v = (k) => n(d[k]);
    const out = [];
    const add = (level, key, vars) => out.push({ level, key, vars: vars || {} });
    const sH = v('seatH'), aH = v('armH'), lH = v('legH'), oH = v('overallH'), sD = v('seatD'), oD = v('overallD');
    const sW = v('seatW'), oW = v('overallW'), aW = v('armW'), bA = v('backAngle'), pitch = v('seatPitch');
    const tolCm = std && std.tolerance && n(std.tolerance.cm) != null ? n(std.tolerance.cm) : 2;
    const tolDeg = std && std.tolerance && n(std.tolerance.deg) != null ? n(std.tolerance.deg) : 2;
    const noArm = (D().noArmBack || /ottoman|bench|pouf/i).test(m.category || '');
    const multi = /l-shape|corner|modular|chaise|sectional/i.test(m.category || '');

    if (sH != null && aH != null && !noArm && aH <= sH) add('error', 'chk.armBelowSeat', { arm: aH, seat: sH });
    if (sH != null && lH != null && lH >= sH) add('error', 'chk.legAboveSeat', { leg: lH, seat: sH });
    if (oH != null && sH != null && oH <= sH) add('error', 'chk.heightBelowSeat', { h: oH, seat: sH });
    if (oD != null && sD != null && sD >= oD) add('error', 'chk.seatDeeper', { seat: sD, overall: oD });
    if (oW != null && sW != null && sW > oW) add('error', 'chk.seatWider', { seat: sW, overall: oW });
    if (oH != null && aH != null && aH > oH) add('warn', 'chk.armAboveTop', { arm: aH, h: oH });
    if (bA != null && (bA < 90 || bA > 135)) add('warn', 'chk.backAngle', { v: bA });
    if (pitch != null && pitch < 0) add('warn', 'chk.pitchForward', { v: pitch });
    if (!multi && !noArm && oW != null && sW != null && aW != null) {
      const calc = sW + 2 * aW;
      if (Math.abs(calc - oW) > tolCm) add('warn', 'chk.widthChain', { seat: sW, arm: aW, calc: +calc.toFixed(1), overall: oW });
    }
    const p = E.profile(d);
    if (p && p.topX != null && p.topX > p.D + tolCm) add('error', 'chk.rakeDepth', { need: +p.topX.toFixed(1), overall: p.D, angle: bA });

    const mine = (std && std.dims && std.dims[m.category]) || {};
    for (const k of E.DIM_KEYS) {
      const val = v(k);
      if (val == null) continue;
      const s = n(mine[k]);
      const tol = E.ANGLE_KEYS.includes(k) ? tolDeg : tolCm;
      if (s != null) {
        if (Math.abs(val - s) > tol) add('warn', 'chk.offStandard', { field: 'dims.' + k, v: val, std: s, diff: (val > s ? '+' : '') + +(val - s).toFixed(1), cat: m.category });
      } else {
        const r = typical && typical['dims.' + k];
        if (r && (val < r[0] || val > r[1])) add('info', 'chk.outsideTypical', { field: 'dims.' + k, v: val, lo: r[0], hi: r[1] });
      }
    }
    if (/recliner/i.test(m.category || '') && (!m.mechanism || !m.mechanism.type || /^none$/i.test(m.mechanism.type))) add('info', 'chk.reclinerNoMech', {});
    const noPrice = (m.cost && m.cost.lines || []).filter((l) => n(l.qty) && n(l.unitCost) == null).length;
    if (noPrice) add('info', 'chk.costNoPrice', { count: noPrice });
    const foamGap = (m.cushions || []).some((c) => (c.layers || []).some((L) => n(L.t) && !E.layerFoam(L, std && std.foams)));
    if (foamGap) add('info', 'chk.foamNoGrade', {});
    return out;
  };

  /* ---------- completeness (tech-pack readiness) ---------- */
  E.completeness = (m, mediaCount) => {
    const req = (D().required || []).filter((k) => !((D().noArmBack || /ottoman/i).test(m.category || '') && /armH|backAngle/.test(k)));
    const missing = req.filter((k) => empty(getp(m, k)));
    if (!(m.cushions || []).length) missing.push('cushions');
    if (!mediaCount) missing.push('media');
    const total = req.length + 2;
    return { pct: Math.round(((total - missing.length) / total) * 100), missing };
  };

  /* ---------- revision diff ---------- */
  const IGNORE = new Set(['updated', 'created', 'revisions', 'rev', 'id', 'source', 'mediaOrder', 'coverId', 'pinned', 'basedOn']);
  E.flatten = (o, prefix, out) => {
    out = out || {};
    for (const [k, val] of Object.entries(o || {})) {
      const p = prefix ? prefix + '.' + k : k;
      if (val && typeof val === 'object' && !Array.isArray(val)) E.flatten(val, p, out);
      else out[p] = val;
    }
    return out;
  };
  const same = (a, b) => {
    const ea = a == null || a === '', eb = b == null || b === '';
    if (ea || eb) return ea && eb;
    if (typeof a === 'number' || typeof b === 'number') return n(a) === n(b);
    return String(a).trim() === String(b).trim();
  };
  E.diff = (a, b) => {
    const fa = E.flatten(a), fb = E.flatten(b);
    const keys = new Set([...Object.keys(fa), ...Object.keys(fb)]);
    const ch = [];
    for (const k of keys) {
      if (IGNORE.has(k.split('.')[0])) continue;
      const x = fa[k], y = fb[k];
      if (Array.isArray(x) || Array.isArray(y)) {
        const strip = (arr) => JSON.stringify((arr || []).map((r) => (r && typeof r === 'object' ? Object.assign({}, r, { id: undefined }) : r)));
        if (strip(x) !== strip(y)) ch.push({ k, list: true, from: (x || []).length, to: (y || []).length });
        continue;
      }
      if (!same(x, y)) ch.push({ k, from: x == null || x === '' ? null : x, to: y == null || y === '' ? null : y });
    }
    return ch;
  };

  /* ---------- units (exact conversion constants) ---------- */
  E.units = {
    cm_in: { f: (v) => v / 2.54, r: (v) => v * 2.54 },
    m_yd: { f: (v) => v / 0.9144, r: (v) => v * 0.9144 },
    m2_ft2: { f: (v) => v / 0.09290304, r: (v) => v * 0.09290304 },
    kgm3_lbft3: { f: (v) => v / 16.018463, r: (v) => v * 16.018463 },
    kg_lb: { f: (v) => v / 0.45359237, r: (v) => v * 0.45359237 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
