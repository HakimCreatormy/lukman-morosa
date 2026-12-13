// Live 2D views of a design (front, side, top), drawn in a pencil-sketch style with
// terracotta dimension lines. Everything is computed from the design record in mm.

import { derived, HAS_CHAISE, HAS_RETURN } from '../core/schema.js';
import { formatLength } from '../core/units.js';

const LOOSE = ['loose-cushion', 'pillow', 'scatter'];
const rad = d => d * Math.PI / 180;
// Text size in drawing units, matched to the size wrap() gives the picture.
const fsFor = (w, h) => Math.round(Math.max(w, h * 1.6) / 46);

function path(pts) { return 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z'; }
// Rounded-top rectangle (y grows downward in SVG space here).
function roundTop(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h));
  return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
}
function roundRect(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}

function dimH(x1, x2, y, label, off = 0) {
  const yy = y + off;
  return `<g class="dim"><path d="M${x1} ${y}V${yy + 18}M${x2} ${y}V${yy + 18}M${x1} ${yy}H${x2}"/><path class="tick" d="M${x1 - 18} ${yy + 18}L${x1 + 18} ${yy - 18}M${x2 - 18} ${yy + 18}L${x2 + 18} ${yy - 18}"/><text x="${(x1 + x2) / 2}" y="${yy}" dy="-0.45em" text-anchor="middle">${label}</text></g>`;
}
function dimV(x, y1, y2, label, off = 0) {
  const xx = x + off;
  return `<g class="dim"><path d="M${x} ${y1}H${xx + (off > 0 ? 18 : -18)}M${x} ${y2}H${xx + (off > 0 ? 18 : -18)}M${xx} ${y1}V${y2}"/><path class="tick" d="M${xx - 18} ${y1 + 18}L${xx + 18} ${y1 - 18}M${xx - 18} ${y2 + 18}L${xx + 18} ${y2 - 18}"/><text transform="translate(${xx} ${(y1 + y2) / 2}) rotate(-90)" dy="${off > 0 ? '1.15em' : '-0.45em'}" text-anchor="middle">${label}</text></g>`;
}

function legsFront(d, W, floor, armW) {
  const g = derived(d), h = g.baseH, out = [];
  if (d.base.type !== 'legs' || d.legs.type === 'hidden' || h <= 0) {
    if (d.base.type === 'legs' && d.legs.type === 'hidden') out.push(`<rect class="shade" x="${d.legs.inset + 30}" y="${floor - h}" width="${W - 2 * (d.legs.inset + 30)}" height="${h}"/>`);
    return out.join('');
  }
  const xs = [d.legs.inset, W - d.legs.inset];
  if (W > 2000) xs.push(W / 2);
  const t = d.legs.type, splay = rad(d.legs.splay);
  for (const cx of xs) {
    const dir = cx < W / 2 - 1 ? -1 : cx > W / 2 + 1 ? 1 : 0;
    const top = floor - h, sx = dir * Math.tan(splay) * h;
    if (t === 'bun') out.push(`<ellipse class="part" cx="${cx}" cy="${floor - h / 2}" rx="${Math.max(30, h * .55)}" ry="${h / 2}"/>`);
    else if (t === 'block') out.push(`<rect class="part" x="${cx - 30 + Math.min(0, dir) * 0}" y="${top}" width="60" height="${h}"/>`);
    else if (t === 'hairpin') out.push(`<path class="line" d="M${cx - 18} ${top}L${cx - 4 + sx} ${floor}M${cx + 18} ${top}L${cx + 4 + sx} ${floor}"/>`);
    else if (t === 'sled') out.push(`<path class="line" d="M${cx} ${top}V${floor}"/>`);
    else if (t === 'castor') out.push(`<rect class="part" x="${cx - 18}" y="${top}" width="36" height="${h * .45}"/><circle class="part" cx="${cx}" cy="${floor - h * .27}" r="${h * .27}"/>`);
    else if (t === 'turned') out.push(`<path class="part" d="M${cx - 22} ${top}H${cx + 22}L${cx + 14} ${top + h * .3}Q${cx + 26} ${top + h * .5} ${cx + 12} ${top + h * .7}L${cx + 8 + sx} ${floor}H${cx - 8 + sx}L${cx - 12} ${top + h * .7}Q${cx - 26} ${top + h * .5} ${cx - 14} ${top + h * .3}Z"/>`);
    else if (t === 'cabriole') out.push(`<path class="part" d="M${cx - 22} ${top}H${cx + 22}Q${cx + 40 * (dir || 1)} ${top + h * .4} ${cx + 6 + sx} ${floor - 12}H${cx + 22 * (dir || 1) + sx}V${floor}H${cx - 10 + sx}Q${cx - 30 * (dir || 1)} ${top + h * .5} ${cx - 22} ${top}Z"/>`);
    else if (t === 'cone') out.push(`<path class="part" d="${path([[cx - 26, top], [cx + 26, top], [cx + 6 + sx, floor], [cx - 6 + sx, floor]])}"/>`);
    else out.push(`<path class="part" d="${path([[cx - 22, top], [cx + 22, top], [cx + 10 + sx, floor], [cx - 10 + sx, floor]])}"/>`); // tapered
  }
  return out.join('');
}

export function frontView(d, unit, opts = {}) {
  const g = derived(d), W = d.overall.width, H = d.overall.height, floor = H;
  const Y = y => floor - y; // design y (up from floor) to SVG y (down)
  const deck = d.seat.height - d.seat.cushions.thickness;
  const baseH = g.baseH, armW = g.armW, out = [];
  // base
  if (d.base.type === 'plinth' || d.base.type === 'recessed' || d.base.type === 'floating' || d.base.type === 'swivel') {
    const inset = d.base.type === 'plinth' ? 0 : 60;
    out.push(`<rect class="shade" x="${inset}" y="${Y(baseH)}" width="${W - 2 * inset}" height="${baseH}"/>`);
  }
  out.push(legsFront(d, W, floor, armW));
  // back (behind everything)
  const backTopY = Y(H);
  if (d.back.style === 'camelback') out.push(`<path class="part back" d="M${armW} ${Y(deck)}V${Y(H - 90)}Q${W * .3} ${Y(H - 70)} ${W / 2} ${backTopY}Q${W * .7} ${Y(H - 70)} ${W - armW} ${Y(H - 90)}V${Y(deck)}Z"/>`);
  else out.push(`<path class="part back" d="${roundTop(armW, backTopY, W - 2 * armW, Y(deck) - backTopY, d.back.style === 'tight' ? 30 : 50)}"/>`);
  if (d.back.style === 'wing') out.push(`<path class="part" d="M0 ${Y(d.arms.height)}Q-20 ${Y(H - 60)} ${armW + 40} ${backTopY}V${Y(d.arms.height)}Z"/><path class="part" d="M${W} ${Y(d.arms.height)}Q${W + 20} ${Y(H - 60)} ${W - armW - 40} ${backTopY}V${Y(d.arms.height)}Z"/>`);
  // body / seat deck
  const bodyBottom = d.base.type === 'skirt' ? floor - 15 : Y(baseH);
  out.push(`<rect class="part" x="0" y="${Y(deck)}" width="${W}" height="${bodyBottom - Y(deck)}"/>`);
  if (d.base.type === 'skirt') {
    out.push(`<path class="line" d="M0 ${Y(deck - 40)}H${W}"/>`);
    if (d.base.skirt === 'kick-pleat' || d.base.skirt === 'box-pleat') for (const x of [armW, W - armW, ...(d.base.skirt === 'box-pleat' ? [W / 2] : [])]) out.push(`<path class="line thin" d="M${x} ${Y(deck - 40)}V${floor - 15}"/>`);
  }
  // seat cushions
  const L = d.seat.cushions.layout, n = L === 'bench' || L === 'tight' ? 1 : d.seat.cushions.count;
  const iw = W - 2 * armW, cw = iw / n, crown = d.seat.crown;
  for (let i = 0; i < n; i++) {
    const x = armW + i * cw;
    if (L === 'tight') out.push(`<path class="part cushion" d="M${x} ${Y(deck)}V${Y(d.seat.height)}Q${x + cw / 2} ${Y(d.seat.height + crown)} ${x + cw} ${Y(d.seat.height)}V${Y(deck)}Z"/>`);
    else out.push(`<path class="part cushion" d="M${x + 4} ${Y(deck)}V${Y(d.seat.height) + 18}Q${x + 4} ${Y(d.seat.height)} ${x + 22} ${Y(d.seat.height)}Q${x + cw / 2} ${Y(d.seat.height + crown)} ${x + cw - 22} ${Y(d.seat.height)}Q${x + cw - 4} ${Y(d.seat.height)} ${x + cw - 4} ${Y(d.seat.height) + 18}V${Y(deck)}Z"/>`);
    if (L === 't-cushion' && armW > 0 && (i === 0 || i === n - 1)) out.push(`<path class="line thin" d="M${i === 0 ? x + 4 : x + cw - 4} ${Y(d.seat.height) + 30}H${i === 0 ? x - armW * .6 : x + cw + armW * .6}"/>`);
  }
  // back cushions / back details
  const bTop = H - 50, bBottom = d.seat.height;
  if (LOOSE.includes(d.back.style)) {
    const m = d.back.cushions.count, bw = iw / m;
    for (let i = 0; i < m; i++) {
      const x = armW + i * bw;
      out.push(`<path class="part cushion" d="${roundRect(x + 6, Y(bTop), bw - 12, bTop - bBottom, d.back.style === 'pillow' ? 70 : d.back.style === 'scatter' ? 90 : 30)}"/>`);
    }
  } else if (d.back.style.startsWith('tufted')) {
    const s = d.back.tufting.spacing, dots = [];
    for (let y = bBottom + s * .7, r = 0; y < H - s * .4; y += s * .8, r++) for (let x = armW + s / 2 + (r % 2 && d.back.style === 'tufted-diamond' ? s / 2 : 0); x < W - armW - s / 3; x += s) dots.push(`<circle class="tuft" cx="${x}" cy="${Y(y)}" r="6"/>`);
    out.push(dots.join(''));
  } else if (d.back.style === 'channel-vertical') {
    const c = d.back.channels.count; for (let i = 1; i < c; i++) out.push(`<path class="line thin" d="M${armW + iw * i / c} ${Y(bBottom + 10)}V${Y(H - 40)}"/>`);
  } else if (d.back.style === 'channel-horizontal') {
    const c = d.back.channels.count; for (let i = 1; i < c; i++) out.push(`<path class="line thin" d="M${armW + 10} ${Y(bBottom + (H - bBottom) * i / c)}H${W - armW - 10}"/>`);
  }
  // arms
  if (armW > 0) {
    const ah = d.arms.height, st = d.arms.style;
    const r = st === 'rolled' || st === 'english-roll' || st === 'cylinder' || st === 'sock' ? armW / 2 : st === 'rounded' || st === 'pillow-top' ? Math.max(d.arms.top_radius, armW * .35) : st === 'panel' ? 6 : d.arms.top_radius;
    for (const side of [0, 1]) {
      const x = side ? W - armW : 0, so = Math.tan(rad(d.arms.slope_out)) * (ah - deck), si = Math.tan(rad(d.arms.slope_in)) * (ah - deck);
      const outer = side ? 1 : -1;
      if (st === 'flared' || st === 'english-roll' || so || si) {
        const xo0 = side ? x + armW : x, xi0 = side ? x : x + armW;
        const flare = st === 'flared' ? armW * .25 : st === 'english-roll' ? armW * .15 : 0;
        const xo1 = xo0 + outer * (so + flare), xi1 = xi0 - outer * si;
        out.push(`<path class="part arm" d="M${xo0} ${bodyBottom}L${xo0} ${Y(deck)}L${xo1} ${Y(ah) + r}Q${xo1} ${Y(ah)} ${(xo1 + xi1) / 2} ${Y(ah)}Q${xi1} ${Y(ah)} ${xi1} ${Y(ah) + r}L${xi0} ${Y(deck)}L${xi0} ${bodyBottom}Z"/>`);
      } else if (st === 'slope' || st === 'wedge') {
        const hiIn = st === 'slope';
        out.push(`<path class="part arm" d="${path([[x, bodyBottom], [x, Y(hiIn !== !!side ? ah - 60 : ah)], [x + armW, Y(hiIn !== !!side ? ah : ah - 60)], [x + armW, bodyBottom]])}"/>`);
      } else out.push(`<path class="part arm" d="${roundTop(x, Y(ah), armW, bodyBottom - Y(ah), r)}"/>`);
      if (st === 'pillow-top') out.push(`<path class="part cushion" d="${roundRect(x - 6, Y(ah) - 10, armW + 12, 70, 30)}"/>`);
      if (st === 'pleated') for (let k = 1; k < 6; k++) out.push(`<path class="line thin" d="M${x + armW / 2} ${Y(ah - armW * .45)}L${x + armW / 2 + Math.cos(k * Math.PI / 3) * armW * .45} ${Y(ah - armW * .45 + Math.sin(k * Math.PI / 3) * armW * .45)}"/>`);
      if (st === 'shelter') out.push(`<path class="line thin" d="M${side ? x + armW : x} ${Y(ah)}V${Y(H - 40)}"/>`);
    }
    if (st === 'shelter') out.push(`<path class="part arm" d="${roundTop(0, Y(H), armW, Y(ah) - Y(H), 20)}"/><path class="part arm" d="${roundTop(W - armW, Y(H), armW, Y(ah) - Y(H), 20)}"/>`);
  }
  // dimensions
  const dims = [];
  if (opts.dims !== false) {
    const f = v => formatLength(v, unit, opts);
    const fs = fsFor(W + 840, H + 300);
    dims.push(dimH(0, W, floor + 40, f(W), fs * 1.6));
    dims.push(dimV(W, Y(H), floor, f(H), fs * .9));
    dims.push(dimV(0, Y(d.seat.height), floor, f(d.seat.height), -fs * .9));
    if (armW > 0) dims.push(dimV(0, Y(d.arms.height), floor, f(d.arms.height), -fs * 2.2));
  }
  return opts.thumb ? wrap(out, dims, -80, -60, W + 160, H + 100, opts) : wrap(out, dims, -Math.max(420, fsFor(W + 840, H + 300) * 3.6), -80, W + 2 * Math.max(420, fsFor(W + 840, H + 300) * 3.6), H + 300 + fsFor(W + 840, H + 300), opts);
}

export function sideView(d, unit, opts = {}) {
  const g = derived(d), D = d.overall.depth, H = d.overall.height, floor = H;
  const Y = y => floor - y;
  const deck = d.seat.height - d.seat.cushions.thickness, baseH = g.baseH, out = [];
  const lean = rad(d.back.angle - 90 - d.seat.pitch);
  const backFoot = D - d.back.thickness, backH = H - deck;
  const shift = Math.tan(lean) * backH;
  // legs
  if (d.base.type === 'legs' && d.legs.type !== 'hidden' && baseH > 0) {
    for (const cx of [d.legs.inset, D - d.legs.inset]) {
      const dir = cx < D / 2 ? -1 : 1, sx = dir * Math.tan(rad(d.legs.splay)) * baseH;
      if (d.legs.type === 'sled') { out.push(`<path class="line" d="M${d.legs.inset} ${floor}H${D - d.legs.inset}M${cx} ${floor}V${Y(baseH)}"/>`); continue; }
      if (d.legs.type === 'bun') { out.push(`<ellipse class="part" cx="${cx}" cy="${floor - baseH / 2}" rx="${Math.max(30, baseH * .55)}" ry="${baseH / 2}"/>`); continue; }
      out.push(`<path class="part" d="${path([[cx - 22, Y(baseH)], [cx + 22, Y(baseH)], [cx + 10 + sx, floor], [cx - 10 + sx, floor]])}"/>`);
    }
  } else if (d.base.type !== 'legs' && d.base.type !== 'skirt' && baseH > 0) {
    const inset = d.base.type === 'plinth' ? 0 : 60;
    out.push(`<rect class="shade" x="${inset}" y="${Y(baseH)}" width="${D - 2 * inset}" height="${baseH}"/>`);
  }
  const bodyBottom = d.base.type === 'skirt' ? floor - 15 : Y(baseH);
  // back frame, leaning by the back angle
  out.push(`<path class="part back" d="M${backFoot} ${Y(deck)}L${backFoot + shift} ${Y(H) + 30}Q${backFoot + shift + d.back.thickness / 2} ${Y(H) - 6} ${D + shift * .25} ${Y(H) + 40}L${D} ${bodyBottom}L${backFoot} ${bodyBottom}Z"/>`);
  // seat body
  out.push(`<rect class="part" x="0" y="${Y(deck)}" width="${D}" height="${bodyBottom - Y(deck)}"/>`);
  // seat cushion with pitch (front higher)
  const sd = Math.min(d.seat.depth + (g.looseBack ? d.back.cushions.thickness * .5 : 0), backFoot);
  const fall = Math.tan(rad(d.seat.pitch)) * sd;
  const edge = d.seat.front_edge;
  const fr = edge === 'bullnose' ? d.seat.cushions.thickness * .5 : edge === 'waterfall' ? d.seat.cushions.thickness * .8 : edge === 'knife' ? 4 : 14;
  out.push(`<path class="part cushion" d="M0 ${Y(deck) - 0}V${Y(d.seat.height) + fr}Q0 ${Y(d.seat.height)} ${fr} ${Y(d.seat.height)}L${sd} ${Y(d.seat.height - fall)}V${Y(deck - fall * .2)}Z"/>`);
  // back cushion
  if (g.looseBack) {
    const t = d.back.cushions.thickness, bh = H - 60 - d.seat.height;
    const x0 = backFoot - t, s = Math.tan(lean) * bh;
    out.push(`<path class="part cushion" d="M${x0 + 10} ${Y(d.seat.height - fall)}L${x0 + s} ${Y(d.seat.height + bh) + 30}Q${x0 + s + t / 2} ${Y(d.seat.height + bh) - 10} ${backFoot + s} ${Y(d.seat.height + bh) + 30}L${backFoot} ${Y(d.seat.height - fall)}Z"/>`);
  }
  // arm profile (outside face)
  if (g.armW > 0) {
    const ah = d.arms.height, sb = d.arms.setback, r = d.arms.style === 'rolled' || d.arms.style === 'english-roll' ? 60 : d.arms.top_radius;
    out.push(`<path class="part arm ghost" d="${roundTop(sb, Y(ah), D - sb, bodyBottom - Y(ah), r)}"/>`);
    if (d.arms.front_profile === 'scroll') out.push(`<path class="line thin" d="M${sb + 70} ${Y(ah - 90)}m-50 0a50 50 0 1 0 100 0a50 50 0 1 0 -100 0"/>`);
    if (d.arms.front_profile === 'recessed-panel') out.push(`<rect class="line thin" x="${sb + 15}" y="${Y(ah) + 15}" width="40" height="${bodyBottom - Y(ah) - 30}"/>`);
  }
  const dims = [];
  if (opts.dims !== false) {
    const f = v => formatLength(v, unit, opts);
    dims.push(dimH(0, D, floor + 40, f(D), 90));
    dims.push(dimH(0, d.seat.depth, Y(d.seat.height) - 60, f(d.seat.depth), -60));
    dims.push(dimV(D, Y(H), floor, f(H), 140));
    dims.push(`<text class="ang" x="${backFoot - 40}" y="${Y(d.seat.height + 120)}" text-anchor="end">${d.back.angle}°</text>`);
  }
  return wrap(out, dims, -320, -200, D + 700, H + 420, opts);
}

export function topView(d, unit, opts = {}) {
  const g = derived(d), W = d.overall.width, D = d.overall.depth, out = [];
  const back = g.backTotal, armW = g.armW, t = d.config.type;
  let ext = [];
  if (HAS_CHAISE(t)) {
    const cw = Math.max(g.seatWidth + armW, 700), L = d.config.chaise.length, x = d.config.chaise.side === 'left' ? 0 : W - cw;
    ext.push(`<path class="part" d="${roundRect(x, 0, cw, L, 14)}"/>`);
    ext.push(`<path class="line thin" d="M${x + (d.config.chaise.side === 'left' ? armW : 0)} ${D - 20}H${x + cw - (d.config.chaise.side === 'left' ? 0 : armW)}"/>`);
  }
  if (HAS_RETURN(t)) {
    const R = d.config.return.length, sides = t === 'u-shape' ? ['left', 'right'] : [d.config.return.side];
    for (const s of sides) { const x = s === 'left' ? 0 : W - D; ext.push(`<path class="part" d="${roundRect(x, 0, D, R, 14)}"/><path class="line thin" d="M${s === 'left' ? x + back : x + D - back} ${back}V${R - armW}"/>`); }
  }
  out.push(...ext);
  out.push(`<path class="part" d="${roundRect(0, 0, W, D, 14)}"/>`);
  out.push(`<rect class="part back" x="${armW}" y="0" width="${W - 2 * armW}" height="${d.back.thickness}"/>`);
  if (g.looseBack) { const m = d.back.cushions.count, bw = (W - 2 * armW) / m; for (let i = 0; i < m; i++) out.push(`<path class="part cushion" d="${roundRect(armW + i * bw + 6, d.back.thickness, bw - 12, d.back.cushions.thickness, 30)}"/>`); }
  if (armW) { out.push(`<path class="part arm" d="${roundRect(0, d.arms.setback, armW, D - d.arms.setback, 20)}"/><path class="part arm" d="${roundRect(W - armW, d.arms.setback, armW, D - d.arms.setback, 20)}"/>`); }
  const L = d.seat.cushions.layout, n = L === 'bench' || L === 'tight' ? 1 : d.seat.cushions.count, cw = (W - 2 * armW) / n;
  for (let i = 0; i < n; i++) out.push(`<path class="part cushion" d="${roundRect(armW + i * cw + 4, back, cw - 8, D - back - 6, 20)}"/>`);
  const dims = [];
  if (opts.dims !== false) {
    const f = v => formatLength(v, unit, opts);
    const maxY = Math.max(D, HAS_CHAISE(t) ? d.config.chaise.length : 0, HAS_RETURN(t) ? d.config.return.length : 0);
    dims.push(dimH(0, W, maxY + 40, f(W), 90));
    dims.push(dimV(W, 0, D, f(D), 120));
    if (maxY > D) dims.push(dimV(0, 0, maxY, f(maxY), -120));
  }
  const maxY = Math.max(D, HAS_CHAISE(t) ? d.config.chaise.length : 0, HAS_RETURN(t) ? d.config.return.length : 0);
  return wrap(out, dims, -480, -120, W + 960, maxY + 360, opts);
}

function wrap(parts, dims, x, y, w, h, opts) {
  const cls = 'sofa-svg' + (opts.thumb ? ' thumb' : '');
  return `<svg class="${cls}" style="font-size:${fsFor(w, h)}px" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${opts.label || 'Sofa drawing'}"><g class="pencil">${parts.join('')}</g>${dims.join('')}</svg>`;
}

// Small picture for library cards.
export const thumb = d => frontView(d, 'cm', { dims: false, thumb: true, label: d.name });
