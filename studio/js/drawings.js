/* =========================================================================
   Morosa Designer: drawings.js
   Schematic SVG drawings generated from the dimensions:
   side profile, front view, A/B profile overlay, fabric layout.
   Schematic only (not to a cutting standard). Units: cm.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD;
  const r1 = (v) => Math.round(v * 10) / 10;
  const lbl = (v, u) => MD.fmt(v, 1) + (u || '');

  function frame(minX, maxX, minY, maxY) {
    const Y = (y) => r1(maxY - y);
    const X = (x) => r1(x);
    const vb = `${r1(minX)} 0 ${r1(maxX - minX)} ${r1(maxY - minY)}`;
    return { X, Y, vb };
  }
  const poly = (pts, f, cls) => `<path class="${cls}" d="M${pts.map((p) => f.X(p[0]) + ' ' + f.Y(p[1])).join(' L')} Z"/>`;
  const pline = (pts, f, cls) => `<path class="${cls}" d="M${pts.map((p) => f.X(p[0]) + ' ' + f.Y(p[1])).join(' L')}"/>`;
  function dimV(f, x, ya, yb, text, fs, side) {
    const t = fs * 0.35;
    const tx = side === 'r' ? x + fs * 0.85 : x - fs * 0.45;
    const ym = (f.Y(ya) + f.Y(yb)) / 2;
    return `<path class="dimln" d="M${f.X(x)} ${f.Y(ya)}V${f.Y(yb)}M${f.X(x - t)} ${f.Y(ya)}h${r1(2 * t)}M${f.X(x - t)} ${f.Y(yb)}h${r1(2 * t)}"/>` +
      `<text x="${r1(tx)}" y="${r1(ym)}" font-size="${r1(fs)}" text-anchor="middle" transform="rotate(-90 ${r1(tx)} ${r1(ym)})">${text}</text>`;
  }
  function dimH(f, y, xa, xb, text, fs) {
    const t = fs * 0.35;
    return `<path class="dimln" d="M${f.X(xa)} ${f.Y(y)}H${f.X(xb)}M${f.X(xa)} ${f.Y(y) - t}v${r1(2 * t)}M${f.X(xb)} ${f.Y(y) - t}v${r1(2 * t)}"/>` +
      `<text x="${r1((xa + xb) / 2)}" y="${r1(f.Y(y) - fs * 0.35)}" font-size="${r1(fs)}" text-anchor="middle">${text}</text>`;
  }
  /* seat and back shapes from a profile (engine.profile) */
  function shapes(p) {
    const lH0 = p.lH || 0;
    const sD = p.sD || p.D * 0.6;
    const rearH = p.sD ? p.rearH : p.sH;
    const seat = [[0, lH0], [0, p.sH], [sD, rearH], [sD, lH0]];
    let back;
    if (p.topX != null) {
      const rear = Math.max(p.D, p.topX + 1);
      back = [[sD, lH0], [sD, rearH], [p.topX, p.H], [rear, p.H], [rear, lH0]];
    } else back = [[sD, lH0], [sD, rearH], [sD, p.H], [p.D, p.H], [p.D, lH0]];
    return { seat, back, lH0, sD, rearH };
  }
  function legs(p, f, cls) {
    if (!p.lH) return '';
    const w = Math.max(p.D * 0.035, 2.5);
    return poly([[2, 0], [2 + w, 0], [2 + w, p.lH], [2, p.lH]], f, cls) + poly([[p.D - 2 - w, 0], [p.D - 2, 0], [p.D - 2, p.lH], [p.D - 2 - w, p.lH]], f, cls);
  }

  MD.draw = {
    /* Side elevation with dimension lines. Returns '' when overall D/H and seat height are missing. */
    side(d, opt) {
      const p = MD.engine.profile(d || {});
      if (!p) return '';
      const fs = Math.max(p.D, p.H) / 17;
      const off = fs * 1.5;
      const maxX = Math.max(p.D, p.topX || 0);
      const f = frame(-off * 3.7, maxX + off * 2, -off * 2.6, p.H + off * 0.9);
      const s = shapes(p);
      let o = `<line class="floor" x1="${f.X(-off * 0.5)}" y1="${f.Y(0)}" x2="${f.X(maxX + off * 0.5)}" y2="${f.Y(0)}"/>`;
      o += legs(p, f, 'body') + poly(s.back, f, 'body') + poly(s.seat, f, 'body');
      if (p.aH) o += pline([[0, s.lH0], [0, p.aH], [p.D, p.aH]], f, 'ghost');
      o += dimH(f, -off * 0.95, 0, p.D, lbl(p.D), fs);
      if (p.sD) o += dimH(f, -off * 2, 0, p.sD, lbl(p.sD), fs);
      o += dimV(f, maxX + off * 0.9, 0, p.H, lbl(p.H), fs, 'r');
      if (p.lH) o += dimV(f, -off * 0.9, 0, p.lH, lbl(p.lH), fs);
      o += dimV(f, -off * 1.9, 0, p.sH, lbl(p.sH), fs);
      if (p.aH) o += dimV(f, -off * 2.9, 0, p.aH, lbl(p.aH), fs);
      if (p.bA && p.sD) o += `<text x="${f.X(s.sD + fs * 0.4)}" y="${r1(f.Y(s.rearH + fs * 1.4))}" font-size="${r1(fs)}">${lbl(p.bA, '°')}</text>`;
      return `<svg class="draw" viewBox="${f.vb}" role="img" aria-label="${MD.esc((opt && opt.label) || 'Side profile')}" style="--sw:${r1(fs / 10)};--sw2:${r1(fs / 16)}">${o}</svg>`;
    },

    /* Front elevation. Arm width falls back to (overall W - seat W) / 2. */
    front(d) {
      const n = MD.num;
      const W = n(d.overallW), H = n(d.overallH), sH = n(d.seatH);
      if (!W || !H || !sH) return '';
      const sW = n(d.seatW), aH = n(d.armH), lH0 = n(d.legH) || 0;
      let aW = n(d.armW);
      if (aW == null) aW = sW ? Math.max(0, (W - sW) / 2) : 0;
      const fs = Math.max(W, H) / 17;
      const off = fs * 1.5;
      const f = frame(-off * 2.7, W + off * 1.8, -off * 1.6, H + off * 0.9);
      let o = `<line class="floor" x1="${f.X(-off * 0.4)}" y1="${f.Y(0)}" x2="${f.X(W + off * 0.4)}" y2="${f.Y(0)}"/>`;
      if (lH0) {
        const lw = Math.max(W * 0.02, 3);
        o += poly([[3, 0], [3 + lw, 0], [3 + lw, lH0], [3, lH0]], f, 'body') + poly([[W - 3 - lw, 0], [W - 3, 0], [W - 3, lH0], [W - 3 - lw, lH0]], f, 'body');
      }
      o += poly([[0, lH0], [W, lH0], [W, H], [0, H]], f, 'body');
      o += poly([[aW, lH0], [W - aW, lH0], [W - aW, sH], [aW, sH]], f, 'body');
      if (aW && aH) o += poly([[0, lH0], [aW, lH0], [aW, aH], [0, aH]], f, 'body') + poly([[W - aW, lH0], [W, lH0], [W, aH], [W - aW, aH]], f, 'body');
      o += dimH(f, -off * 0.95, 0, W, lbl(W), fs);
      if (sW) o += dimH(f, sH + off * 0.7, aW, W - aW, lbl(sW), fs);
      o += dimV(f, W + off * 0.9, 0, H, lbl(H), fs, 'r');
      o += dimV(f, -off * 0.9, 0, sH, lbl(sH), fs);
      if (aH) o += dimV(f, -off * 1.9, 0, aH, lbl(aH), fs);
      return `<svg class="draw" viewBox="${f.vb}" role="img" aria-label="Front view" style="--sw:${r1(fs / 10)};--sw2:${r1(fs / 16)}">${o}</svg>`;
    },

    /* Two side profiles on one floor line: A solid, B dashed. */
    overlay(dA, dB, la, lb) {
      const pa = MD.engine.profile(dA || {}), pb = MD.engine.profile(dB || {});
      if (!pa && !pb) return '';
      const ps = [pa, pb].filter(Boolean);
      const D = Math.max(...ps.map((p) => Math.max(p.D, p.topX || 0)));
      const H = Math.max(...ps.map((p) => p.H));
      const fs = Math.max(D, H) / 18;
      const f = frame(-fs, D + fs, -fs, H + fs * 2.6);
      let o = `<line class="floor" x1="${f.X(-fs * 0.5)}" y1="${f.Y(0)}" x2="${f.X(D + fs * 0.5)}" y2="${f.Y(0)}"/>`;
      [[pa, 'a'], [pb, 'b']].forEach(([p, c]) => {
        if (!p) return;
        const s = shapes(p);
        o += legs(p, f, c) + poly(s.back, f, c) + poly(s.seat, f, c);
        if (p.aH) o += pline([[0, p.aH], [p.D, p.aH]], f, c);
      });
      o += `<text class="ta" x="${f.X(0)}" y="${r1(f.Y(H + fs * 1.6))}" font-size="${r1(fs)}">━ A ${MD.esc(la || '')}</text>`;
      o += `<text class="tb" x="${f.X(D * 0.5)}" y="${r1(f.Y(H + fs * 1.6))}" font-size="${r1(fs)}">┅ B ${MD.esc(lb || '')}</text>`;
      return `<svg class="draw" viewBox="${f.vb}" role="img" aria-label="Profile overlay" style="--sw:${r1(fs / 9)}">${o}</svg>`;
    },

    /* Fabric yield layout: roll runs downwards. */
    layout(res) {
      if (!res || res.error || !res.lengthCm) return '';
      const W = res.width, L = res.lengthCm;
      const fs = Math.max(W / 22, 3);
      let o = `<rect class="roll" x="0" y="0" width="${W}" height="${L}"/>`;
      for (const it of res.placed) {
        o += `<rect class="pc ${it.rot ? 'rot' : ''}" x="${r1(it.x)}" y="${r1(it.y)}" width="${r1(it.w)}" height="${r1(it.h)}"/>`;
        if (it.w > fs * 2 && it.h > fs * 1.5) o += `<text x="${r1(it.x + it.w / 2)}" y="${r1(it.y + it.h / 2 + fs / 3)}" font-size="${r1(fs)}" text-anchor="middle">${MD.esc(it.name || '')} ${r1(it.w)}×${r1(it.h)}</text>`;
      }
      return `<svg viewBox="${-fs} ${-fs} ${W + fs * 2} ${L + fs * 2}" width="100%" style="max-width:${Math.min(640, W * 3)}px" role="img" aria-label="Fabric layout">${o}</svg>`;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
