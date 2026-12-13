// Morosa Designer drawings: dimensioned front, side and top views as SVG, and the 3D preview.
(function () {
'use strict';
const M = window.MD;
const f1 = v => Math.round(v * 10) / 10;
const hexOk = h => /^#[0-9a-f]{6}$/i.test(h || '') ? h : '#7b8cc4';
function shade(hex, amt) {
  const v = parseInt(hexOk(hex).slice(1), 16), c = x => Math.max(0, Math.min(255, Math.round(x + amt * 255)));
  return '#' + [v >> 16, v >> 8 & 255, v & 255].map(c).map(x => x.toString(16).padStart(2, '0')).join('');
}

// Builds an SVG in cm with y pointing up from the floor. Shapes are collected, then the viewBox is fitted.
function Canvas() {
  const parts = []; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const grow = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  const Y = y => f1(-y);
  return {
    rect(x, y, w, h, cls, rx, fill) { if (w <= 0 || h <= 0) return; grow(x, y); grow(x + w, y + h);
      parts.push(`<rect x="${f1(x)}" y="${Y(y + h)}" width="${f1(w)}" height="${f1(h)}" rx="${rx || 0}" class="${cls}"${fill ? ` style="fill:${fill}"` : ''}/>`); },
    poly(pts, cls, fill) { pts.forEach(p => grow(p[0], p[1]));
      parts.push(`<polygon points="${pts.map(p => f1(p[0]) + ',' + Y(p[1])).join(' ')}" class="${cls}"${fill ? ` style="fill:${fill}"` : ''}/>`); },
    path(d, cls, fill, pts) { (pts || []).forEach(p => grow(p[0], p[1])); parts.push(`<path d="${d}" class="${cls}"${fill ? ` style="fill:${fill}"` : ''}/>`); },
    line(xa, ya, xb, yb, cls) { grow(xa, ya); grow(xb, yb); parts.push(`<line x1="${f1(xa)}" y1="${Y(ya)}" x2="${f1(xb)}" y2="${Y(yb)}" class="${cls}"/>`); },
    circle(x, y, r, cls, fill) { grow(x - r, y - r); grow(x + r, y + r); parts.push(`<circle cx="${f1(x)}" cy="${Y(y)}" r="${f1(r)}" class="${cls}"${fill ? ` style="fill:${fill}"` : ''}/>`); },
    text(x, y, s, cls, anchor, rot) { grow(x, y); parts.push(`<text x="${f1(x)}" y="${Y(y)}" class="${cls || 'dt'}" text-anchor="${anchor || 'middle'}"${rot ? ` transform="rotate(${rot} ${f1(x)} ${Y(y)})"` : ''}>${s}</text>`); },
    // Dimension line between two points, offset to one side, with ticks and a label.
    dim(xa, ya, xb, yb, off, label) {
      const horiz = Math.abs(yb - ya) < 1e-6;
      if (horiz) {
        const y = ya + off; this.line(xa, ya, xa, y + Math.sign(off) * 2, 'ext'); this.line(xb, yb, xb, y + Math.sign(off) * 2, 'ext');
        this.line(xa, y, xb, y, 'dim'); this.line(xa - 1.5, y - 1.5, xa + 1.5, y + 1.5, 'dim'); this.line(xb - 1.5, y - 1.5, xb + 1.5, y + 1.5, 'dim');
        this.text((xa + xb) / 2, y + 2, label);
      } else {
        const x = xa + off; this.line(xa, ya, x + Math.sign(off) * 2, ya, 'ext'); this.line(xb, yb, x + Math.sign(off) * 2, yb, 'ext');
        this.line(x, ya, x, yb, 'dim'); this.line(x - 1.5, ya - 1.5, x + 1.5, ya + 1.5, 'dim'); this.line(x - 1.5, yb - 1.5, x + 1.5, yb + 1.5, 'dim');
        this.text(x - 2, (ya + yb) / 2, label, 'dt', 'middle', -90);
      }
    },
    svg(title, pad) {
      pad = pad || 14; const w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad;
      const fs = f1(Math.max(4.2, Math.max(w, h) / 42));
      return `<svg class="drw" style="--fs:${fs}px" viewBox="${f1(x0 - pad)} ${f1(-y1 - pad)} ${f1(w)} ${f1(h)}" role="img" aria-label="${title}"><title>${title}</title>${parts.join('')}</svg>`;
    }
  };
}

function legs(c, p, xs, fill) {
  const h = p.legH; if (h <= 0) return;
  for (const x of xs) {
    if (p.legType === 'Tapered wood') c.poly([[x - 2.5, h], [x + 2.5, h], [x + 1.2, 0], [x - 1.2, 0]], 'leg');
    else if (p.legType === 'Metal block') c.rect(x - 2, 0, 4, h, 'leg metal');
    else if (p.legType === 'Metal hairpin') { c.line(x - 2.5, h, x - .5, 0, 'leg wire'); c.line(x + 2.5, h, x + .5, 0, 'leg wire'); }
    else if (p.legType === 'Bun feet') c.path(`M${f1(x - 4)} ${f1(-h)} Q${f1(x - 5)} 0 ${f1(x)} 0 Q${f1(x + 5)} 0 ${f1(x + 4)} ${f1(-h)} Z`, 'leg', null, [[x - 5, 0], [x + 5, h]]);
  }
}

function front(p0, hex) {
  const g = M.geo(p0), p = g.p, c = Canvas(), F = hexOk(hex), dk = shade(F, -.14), lt = shade(F, .1);
  const a = p.armW;
  if (p.legType === 'Hidden plinth') c.rect(4, 0, p.W - 8, p.legH, 'leg', 0);
  else legs(c, p, p.W > 200 ? [6, p.W / 2, p.W - 6] : [6, p.W - 6]);
  // back, seen behind the seat
  c.rect(a, g.deckH, g.iw, p.H - g.deckH, 'ln', 3, dk);
  if (p.backStyle === 'Tufted tight back') for (let i = 0; i < p.seats * 2; i++) for (const y of [p.seatH + g.backAbove * .35, p.seatH + g.backAbove * .7]) c.circle(a + g.iw / (p.seats * 2) * (i + .5), y, 1, 'tuft');
  // seat box / front rail
  c.rect(a, p.legH, g.iw, g.deckH - p.legH, 'ln', 2, F);
  // back cushions
  if (p.backStyle === 'Loose cushions') for (let i = 0; i < p.seats; i++) c.rect(a + i * g.seatW + .6, p.seatH, g.seatW - 1.2, g.backAbove - 2, 'ln', 6, lt);
  // seat cushions
  if (p.seatStyle === 'Loose cushions') for (let i = 0; i < p.seats; i++) c.rect(a + i * g.seatW + .6, g.deckH, g.seatW - 1.2, p.seatH - g.deckH, 'ln', 4, F);
  else c.rect(a + .6, g.deckH, g.iw - 1.2, p.seatH - g.deckH, 'ln', p.seatStyle === 'Tight seat' ? 2 : 4, F);
  // arms
  if (g.arms) for (const x of [0, p.W - a]) {
    const top = p.armH, bot = p.legH;
    if (p.armStyle === 'Track') c.rect(x, bot, a, top - bot, 'ln', 2, F);
    else if (p.armStyle === 'Rounded') { const r = a / 2; c.path(`M${f1(x)} ${f1(-bot)} V${f1(-(top - r))} A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + a)} ${f1(-(top - r))} V${f1(-bot)} Z`, 'ln', F, [[x, bot], [x + a, top]]); }
    else { const r = a * .62, out = x === 0 ? -a * .18 : a * .18; c.rect(x, bot, a, top - bot - r, 'ln', 2, F); c.circle(x + a / 2 + out, top - r, r, 'ln', F); }
  }
  // dimensions
  c.dim(0, p.H, p.W, p.H, 12, 'W ' + f1(p.W));
  c.dim(0, 0, 0, p.H, -12, 'H ' + f1(p.H));
  c.dim(p.W, 0, p.W, p.seatH, 10, 'Seat ' + f1(p.seatH));
  if (g.arms) { c.dim(p.W, 0, p.W, p.armH, 22, 'Arm ' + f1(p.armH)); c.dim(0, 0, a, 0, -9, f1(a)); }
  c.dim(a, 0, a + g.seatW, 0, g.arms ? -9 : -9, 'Seat ' + f1(g.seatW));
  c.line(-6, 0, p.W + 6, 0, 'floor');
  return c.svg('Front view');
}

function side(p0, hex) {
  const g = M.geo(p0), p = g.p, c = Canvas(), F = hexOk(hex), dk = shade(F, -.14), lt = shade(F, .1);
  const t = Math.tan((p.backPitch - 90) * Math.PI / 180);
  const fz = p.D - g.backFrame;                       // back frame front face at seat deck
  const lean = Math.min(g.backFrame - 5, (p.H - g.deckH) * t);
  // chaise reach, dashed in front
  if (g.chaise) { c.rect(-g.ext, p.legH, g.ext, p.seatH - p.legH, 'ghost', 3); c.text(-g.ext / 2, p.seatH + 3, 'chaise', 'dt small'); }
  // arm behind
  if (g.arms) c.rect(0, p.legH, p.D, p.armH - p.legH, 'ln', p.armStyle === 'Track' ? 2 : 8, shade(F, -.06));
  if (p.legType === 'Hidden plinth') c.rect(4, 0, p.D - 8, p.legH, 'leg'); else legs(c, p, [6, p.D - 7]);
  // back frame (leans back at the pitch)
  c.poly([[fz, g.deckH], [p.D, g.deckH], [p.D, p.H - 6], [p.D - 2, p.H], [fz + lean, p.H]], 'ln', dk);
  c.rect(0, p.legH, p.D, g.deckH - p.legH, 'ln', 2, F);
  c.rect(1, g.deckH, g.cushD, p.seatH - g.deckH, 'ln', 5, F);
  if (p.backStyle === 'Loose cushions') {
    const top = p.H - 2, l2 = (top - p.seatH) * t;
    c.poly([[p.seatD, p.seatH], [fz, p.seatH], [fz + l2, top], [p.seatD + l2, top]], 'ln', lt);
  }
  c.text(fz + lean / 2 - 8, p.seatH + 8, f1(p.backPitch) + '°', 'dt ang');
  c.dim(0, p.H, p.D, p.H, 12, 'D ' + f1(p.D));
  c.dim(0, p.seatH, p.seatD, p.seatH, 6 + (p.H - p.seatH), 'Seat depth ' + f1(p.seatD));
  c.dim(p.D, 0, p.D, p.H, 10, 'H ' + f1(p.H));
  c.dim(0, 0, 0, p.seatH, -10 - (g.chaise ? g.ext : 0), 'Seat ' + f1(p.seatH));
  c.line(-6 - (g.chaise ? g.ext : 0), 0, p.D + 6, 0, 'floor');
  return c.svg('Side view');
}

function top(p0, hex) {
  const g = M.geo(p0), p = g.p, c = Canvas(), F = hexOk(hex), dk = shade(F, -.14), lt = shade(F, .1);
  // plan: y = 0 at the front edge, up = towards the back
  const a = p.armW, right = p.chaiseSide === 'Right';
  c.rect(a, 0, g.iw, p.D, 'ln', 0, F);
  c.rect(a, p.D - g.backFrame, g.iw, g.backFrame, 'ln', 2, dk);
  if (g.chaise) {
    const x = right ? p.W - g.chaiseW : 0;
    c.rect(x, -g.ext, g.chaiseW, g.ext, 'ln', 2, F);
    const cx = right ? p.W - a - g.seatW : a;
    c.rect(cx + .6, -g.ext + 1, g.seatW - 1.2, g.ext + p.D - g.backFrame - 2, 'ln', 4, F);
  }
  const n = p.seatStyle === 'Loose cushions' ? p.seats : 1, w = g.iw / n;
  for (let i = 0; i < n; i++) {
    if (g.chaise && n > 1 && ((right && i === n - 1) || (!right && i === 0))) continue;
    c.rect(a + i * w + .6, 0, w - 1.2, g.cushD, 'ln', 4, F);
  }
  if (p.backStyle === 'Loose cushions') for (let i = 0; i < p.seats; i++) c.rect(a + i * g.seatW + .6, p.D - g.backFrame - p.backCushT, g.seatW - 1.2, p.backCushT, 'ln', 4, lt);
  if (g.arms) for (const x of [0, p.W - a]) {
    const ext = g.chaise && ((right && x > 0) || (!right && x === 0)) ? g.ext : 0;
    c.rect(x, -ext, a, p.D + ext, 'ln', p.armStyle === 'Track' ? 1 : a / 2, F);
  }
  c.dim(0, p.D, p.W, p.D, 10, 'W ' + f1(p.W));
  const yb = -(g.chaise ? g.ext : 0);
  c.dim(right ? 0 : p.W, 0, right ? 0 : p.W, p.D, right ? -10 : 10, 'D ' + f1(p.D));
  if (g.chaise) c.dim(right ? p.W : 0, yb, right ? p.W : 0, p.D, right ? 10 : -10, 'Chaise ' + f1(p.chaiseL));
  c.dim(a, yb, a + g.seatW, yb, -8, 'Seat ' + f1(g.seatW));
  return c.svg('Top view');
}

// ---------- 3D ----------
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
function loadScript(src) { return new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => no(new Error('library did not load')); document.head.appendChild(e); }); }
function rbox(T, w, h, d, r) {
  r = Math.max(.001, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
  const g = new T.BoxGeometry(w, h, d, 6, 6, 6), pos = g.attributes.position, v = new T.Vector3(), c = new T.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); c.set(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z))); v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); pos.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function build(T, p0, fab, back, wood) {
  const G = M.geo(p0), p = G.p, cm = v => v / 100, grp = new T.Group();
  const add = (geo, m, x, y, z, rx) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; o.castShadow = o.receiveShadow = true; grp.add(o); return o; };
  const W = cm(p.W), D = cm(p.D), a = cm(p.armW), iw = cm(G.iw), legH = cm(p.legH), deck = cm(G.deckH), seatH = cm(p.seatH), H = cm(p.H), bf = cm(G.backFrame);
  // z: front is +D/2, back is -D/2
  add(rbox(T, iw, deck - legH, D, .02), fab, 0, legH + (deck - legH) / 2, 0);
  const tilt = -(p.backPitch - 90) * Math.PI / 180, bh = H - deck;
  const bk = add(rbox(T, iw, bh, bf, p.backStyle === 'Loose cushions' ? .03 : .06), back, 0, 0, 0);
  bk.geometry.translate(0, bh / 2, 0); bk.position.set(0, deck, -D / 2 + bf / 2); bk.rotation.x = tilt * .6;
  const sw = cm(G.seatW), ct = seatH - deck, cd = cm(G.cushD);
  const n = p.seatStyle === 'Loose cushions' ? p.seats : 1, w = iw / n;
  for (let i = 0; i < n; i++) add(rbox(T, w - .012, ct, cd, .05), fab, -iw / 2 + w * (i + .5), deck + ct / 2, D / 2 - cd / 2);
  if (p.backStyle === 'Loose cushions') for (let i = 0; i < p.seats; i++) {
    const h = cm(G.backAbove - 2), t = cm(p.backCushT), m = add(rbox(T, sw - .015, h, t, .06), fab, 0, 0, 0);
    m.geometry.translate(0, h / 2, 0); m.position.set(-iw / 2 + sw * (i + .5), seatH, -D / 2 + bf + t / 2); m.rotation.x = tilt;
  }
  if (p.backStyle === 'Tufted tight back') {
    const bm = new T.MeshStandardMaterial({ color: 0x111111, roughness: .6 });
    for (let i = 0; i < p.seats * 2; i++) for (const f of [.4, .72]) add(new T.SphereGeometry(.008, 8, 8), bm, -iw / 2 + iw / (p.seats * 2) * (i + .5), seatH + (H - seatH) * f, -D / 2 + bf + .002 + Math.sin(-tilt * .6) * (H - seatH) * f);
  }
  if (G.arms) for (const s of [-1, 1]) {
    const x = s * (W / 2 - a / 2), ah = cm(p.armH) - legH;
    if (p.armStyle === 'Track') add(rbox(T, a, ah, D, .015), fab, x, legH + ah / 2, 0);
    else if (p.armStyle === 'Rounded') add(rbox(T, a, ah, D, a / 2 * .95), fab, x, legH + ah / 2, 0);
    else { const r = a * .62; add(rbox(T, a, ah - r, D, .02), fab, x, legH + (ah - r) / 2, 0); const cy = new T.Mesh(new T.CylinderGeometry(r, r, D, 24), fab); cy.rotation.x = Math.PI / 2; cy.position.set(x + s * a * .18, legH + ah - r, 0); cy.castShadow = true; grp.add(cy); }
  }
  if (G.chaise) {
    const s = p.chaiseSide === 'Right' ? 1 : -1, ext = cm(G.ext), cw = cm(G.chaiseW), cx = s * (W / 2 - cw / 2);
    add(rbox(T, cw, deck - legH, ext, .02), fab, cx, legH + (deck - legH) / 2, D / 2 + ext / 2);
    add(rbox(T, sw - .012, ct, ext + .02, .05), fab, s * (iw / 2 - sw / 2), deck + ct / 2, D / 2 + ext / 2 - .01);
    if (G.arms) add(rbox(T, a, cm(p.armH) - legH, ext, .015), fab, s * (W / 2 - a / 2), legH + (cm(p.armH) - legH) / 2, D / 2 + ext / 2);
  }
  const zf = G.chaise ? D / 2 + cm(G.ext) : D / 2;
  if (p.legType === 'Hidden plinth') add(new T.BoxGeometry(W - .08, legH, D - .08), wood, 0, legH / 2, 0);
  else {
    const lg = p.legType === 'Bun feet' ? new T.SphereGeometry(Math.max(.03, legH / 2), 16, 12) : p.legType === 'Metal block' ? new T.BoxGeometry(.04, legH, .04) : p.legType === 'Metal hairpin' ? new T.CylinderGeometry(.006, .006, legH, 8) : new T.CylinderGeometry(.018, .011, legH, 12);
    const xs = [-W / 2 + .06, W / 2 - .06];
    for (const x of xs) for (const z of [-D / 2 + .06, (G.chaise && Math.sign(x) === (p.chaiseSide === 'Right' ? 1 : -1)) ? zf - .06 : D / 2 - .06]) add(lg, wood, x, legH / 2, z);
    if (p.W > 200) { add(lg, wood, 0, legH / 2, -D / 2 + .06); add(lg, wood, 0, legH / 2, D / 2 - .06); }
  }
  const box = new T.Box3().setFromObject(grp), ctr = box.getCenter(new T.Vector3());
  grp.children.forEach(o => { o.position.x -= ctr.x; o.position.z -= ctr.z; });
  return { grp, size: box.getSize(new T.Vector3()) };
}
function fabricTex(T, hex) {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = hexOk(hex); x.fillRect(0, 0, N, N);
  const d = x.getImageData(0, 0, N, N); for (let i = 0; i < d.data.length; i += 4) { const k = (Math.random() - .5) * 18 + ((i / 4 % N) % 2 ? 5 : -5); for (let j = 0; j < 3; j++) d.data[i + j] = Math.max(0, Math.min(255, d.data[i + j] + k)); }
  x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 8); t.encoding = T.sRGBEncoding; return t;
}
let V = null;
async function open3D(el, p, hex, legHex) {
  close3D();
  el.innerHTML = '<p class="note">Loading 3D…</p>';
  let T = window.THREE; if (!T) { try { await loadScript(THREE_URL); T = window.THREE; } catch (e) {} }
  if (!T) { el.innerHTML = '<p class="note warn">The 3D view could not load. Check the internet connection.</p>'; return; }
  let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { el.innerHTML = '<p class="note warn">This device cannot show 3D.</p>'; return; }
  el.innerHTML = ''; R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  el.appendChild(R.domElement);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .05, 50);
  sc.add(new T.HemisphereLight(0xffffff, 0x3a3a5a, .75));
  const dl = new T.DirectionalLight(0xffffff, 1.1); dl.position.set(2.5, 4, 3); dl.castShadow = true; dl.shadow.mapSize.set(1024, 1024); Object.assign(dl.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sc.add(dl);
  const fl = new T.DirectionalLight(0xbfc8ff, .35); fl.position.set(-3, 2, -2); sc.add(fl);
  const floor = new T.Mesh(new T.CircleGeometry(3, 64), new T.ShadowMaterial({ opacity: .45 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  const tex = fabricTex(T, hex);
  const fab = new T.MeshStandardMaterial({ map: tex, roughness: .92 }), back = new T.MeshStandardMaterial({ map: tex, roughness: .92, color: 0xdddddd });
  const wood = new T.MeshStandardMaterial({ color: new T.Color(legHex || (/Metal/.test(p.legType) ? '#222222' : '#5a3b24')), roughness: .5, metalness: /Metal/.test(p.legType) ? .6 : 0 });
  const { grp, size } = build(T, p, fab, back, wood); sc.add(grp);
  V = { R, sc, cam, el, dist: Math.max(size.x, size.z) * 1.9 + .8, ry: -.55, rx: .32, spin: true, raf: 0, tex };
  const fit = () => { const w = el.clientWidth, h = el.clientHeight || 1; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  fit(); V.dist *= Math.max(1, .85 / Math.max(.4, cam.aspect)); V.ro = new ResizeObserver(fit); V.ro.observe(el);
  const ptr = new Map(); let last = null, pd = 0; const cvs = R.domElement;
  cvs.addEventListener('pointerdown', e => { cvs.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); V.spin = false; last = [e.clientX, e.clientY]; pd = 0; });
  cvs.addEventListener('pointermove', e => { if (!V || !ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) V.dist = Math.max(1.2, Math.min(9, V.dist * pd / d)); pd = d; return; }
    V.ry += (e.clientX - last[0]) * .01; V.rx = Math.max(.05, Math.min(1.2, V.rx + (e.clientY - last[1]) * .006)); last = [e.clientX, e.clientY]; });
  const up = e => { ptr.delete(e.pointerId); pd = 0; if (ptr.size === 1) last = [...ptr.values()][0]; }; cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('wheel', e => { e.preventDefault(); V.dist = Math.max(1.2, Math.min(9, V.dist * (1 + Math.sign(e.deltaY) * .08))); }, { passive: false });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loop = () => { if (!V || !el.isConnected) { close3D(); return; } if (V.spin && !still) V.ry += .004; const y = .42; cam.position.set(Math.sin(V.ry) * Math.cos(V.rx) * V.dist, y + Math.sin(V.rx) * V.dist, Math.cos(V.ry) * Math.cos(V.rx) * V.dist); cam.lookAt(0, y * .8, 0); R.render(sc, cam); V.raf = requestAnimationFrame(loop); };
  loop();
}
function close3D() { if (!V) return; cancelAnimationFrame(V.raf); V.ro && V.ro.disconnect(); V.tex.dispose(); V.R.dispose(); V.R.forceContextLoss && V.R.forceContextLoss(); V = null; }

window.MDdraw = { front, side, top, open3D, close3D, shade, hexOk };
})();
