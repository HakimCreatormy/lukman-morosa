/* =========================================================================
   Morosa Designer: sketch.js
   Touch-friendly sketch editor. Pen (pressure-aware), straight line,
   marker, eraser; 3 sizes, 5 inks; undo / redo; grid; trace over a photo.
   Strokes are kept as vectors so a sketch can be re-opened and edited.
   Palm rejection: once a stylus is seen, finger touches are ignored.
   MD.sketch.open({ strokes, bgBlob, fade }) → Promise<{ blob, strokes, fade } | null>
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD;
  const W = 2000, H = 1500; // logical canvas size (4:3)
  const INKS = ['#1f1a16', '#8b5a35', '#b3261e', '#1d5fa8', '#3f7a3a'];
  const SIZES = { pen: [3, 6, 12], line: [3, 6, 12], marker: [18, 32, 56], eraser: [20, 40, 80] };

  function open(opt) {
    opt = opt || {};
    return new Promise((resolve) => {
      const st = { tool: 'pen', size: 1, ink: INKS[0], strokes: MD.clone(opt.strokes || []), redo: [], fade: opt.fade !== false, grid: false, cur: null, penSeen: false, bg: null };
      const el = document.createElement('div');
      el.className = 'sk';
      const t = MD.t;
      const tb = (tool, icon) => `<button class="ibtn" data-tool="${tool}" title="${t('sk.' + tool)}" aria-label="${t('sk.' + tool)}">${MD.icon(icon)}</button>`;
      el.innerHTML = `
        <div class="sk-bar">
          <button class="ibtn" data-k="close" aria-label="${t('ui.cancel')}">${MD.icon('close')}</button>
          <b class="grow">${t('sk.title')}</b>
          <button class="ibtn" data-k="undo" aria-label="${t('sk.undo')}">${MD.icon('undo')}</button>
          <button class="ibtn" data-k="redo" aria-label="${t('sk.redo')}">${MD.icon('redo')}</button>
          <button class="ibtn" data-k="grid" aria-label="${t('sk.grid')}">${MD.icon('grid')}</button>
          ${opt.bgBlob ? `<button class="ibtn ${st.fade ? 'on' : ''}" data-k="fade" aria-label="${t('sk.fade')}">${MD.icon('image')}</button>` : ''}
          <button class="ibtn" data-k="clear" aria-label="${t('sk.clear')}" title="${t('sk.clear')}">${MD.icon('trash')}</button>
          <button class="btn sm pri" data-k="save">${MD.icon('check')}${t('ui.save')}</button>
        </div>
        <div class="sk-stage"><div class="sk-paper"><canvas class="bg"></canvas><canvas class="ink"></canvas></div></div>
        <div class="sk-bar bottom">
          ${tb('pen', 'pen')}${tb('line', 'line')}${tb('marker', 'marker')}${tb('eraser', 'eraser')}
          <span class="sep"></span>
          ${[0, 1, 2].map((i) => `<button class="ibtn szb" data-size="${i}" aria-label="${t('sk.size')} ${i + 1}">${['S', 'M', 'L'][i]}</button>`).join('')}
          <span class="sep"></span>
          ${INKS.map((c) => `<button class="sw" data-ink="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}
        </div>`;
      document.body.appendChild(el);
      document.body.classList.add('noscroll');
      const paper = el.querySelector('.sk-paper');
      const bgC = el.querySelector('canvas.bg'), inkC = el.querySelector('canvas.ink');
      [bgC, inkC].forEach((c) => { c.width = W; c.height = H; });
      const bx = bgC.getContext('2d'), ix = inkC.getContext('2d');

      function fit() {
        const stage = el.querySelector('.sk-stage');
        const aw = stage.clientWidth - 16, ah = stage.clientHeight - 16;
        const s = Math.min(aw / W, ah / H);
        paper.style.width = Math.floor(W * s) + 'px';
        paper.style.height = Math.floor(H * s) + 'px';
      }
      function drawBg() {
        bx.clearRect(0, 0, W, H);
        if (!st.bg) return;
        const s = Math.min(W / st.bg.width, H / st.bg.height);
        const w = st.bg.width * s, h = st.bg.height * s;
        bx.globalAlpha = st.fade ? 0.4 : 1;
        bx.drawImage(st.bg, (W - w) / 2, (H - h) / 2, w, h);
        bx.globalAlpha = 1;
      }
      function stroke(ctx, s) {
        const pts = s.pts;
        if (!pts.length) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
        ctx.strokeStyle = s.tool === 'eraser' ? '#000' : s.ink;
        ctx.globalAlpha = s.tool === 'marker' ? 0.35 : 1;
        if (s.tool === 'pen' && pts.some((p) => p[2] !== 0.5)) {
          for (let i = 1; i < pts.length; i++) {
            ctx.lineWidth = s.w * (0.4 + pts[i][2] * 1.2);
            ctx.beginPath();
            ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
            ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.stroke();
          }
        } else {
          ctx.lineWidth = s.w;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
            ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
          }
          if (pts.length > 1) ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
          ctx.stroke();
        }
        ctx.restore();
      }
      function redraw() {
        ix.clearRect(0, 0, W, H);
        st.strokes.forEach((s) => stroke(ix, s));
        if (st.cur) stroke(ix, st.cur);
      }
      function syncBar() {
        MD.$$('[data-tool]', el).forEach((b) => b.classList.toggle('on', b.dataset.tool === st.tool));
        MD.$$('[data-size]', el).forEach((b) => b.classList.toggle('on', +b.dataset.size === st.size));
        MD.$$('[data-ink]', el).forEach((b) => b.classList.toggle('on', b.dataset.ink === st.ink));
        el.querySelector('[data-k=grid]').classList.toggle('on', st.grid);
        paper.classList.toggle('grid', st.grid);
      }
      const pos = (e) => {
        const r = inkC.getBoundingClientRect();
        const p = e.pressure && e.pointerType === 'pen' ? e.pressure : 0.5;
        return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H), Math.round(p * 100) / 100];
      };
      inkC.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'pen') st.penSeen = true;
        if (st.penSeen && e.pointerType === 'touch') return;
        if (st.cur) return;
        inkC.setPointerCapture(e.pointerId);
        st.cur = { tool: st.tool, ink: st.ink, w: SIZES[st.tool][st.size], pts: [pos(e)], pid: e.pointerId };
        redraw();
      });
      inkC.addEventListener('pointermove', (e) => {
        if (!st.cur || e.pointerId !== st.cur.pid) return;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        if (st.cur.tool === 'line') st.cur.pts[1] = pos(e);
        else evs.forEach((ev) => st.cur.pts.push(pos(ev)));
        redraw();
      });
      const end = (e) => {
        if (!st.cur || e.pointerId !== st.cur.pid) return;
        const s = st.cur;
        st.cur = null;
        delete s.pid;
        st.strokes.push(s);
        st.redo = [];
        redraw();
      };
      inkC.addEventListener('pointerup', end);
      inkC.addEventListener('pointercancel', end);

      const close = (v) => {
        G.removeEventListener('resize', fit);
        el.remove();
        if (!MD.$('.modal-wrap')) document.body.classList.remove('noscroll');
        resolve(v);
      };
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.tool) { st.tool = b.dataset.tool; syncBar(); return; }
        if (b.dataset.size) { st.size = +b.dataset.size; syncBar(); return; }
        if (b.dataset.ink) { st.ink = b.dataset.ink; if (st.tool === 'eraser') st.tool = 'pen'; syncBar(); return; }
        const k = b.dataset.k;
        if (k === 'undo' && st.strokes.length) { st.redo.push(st.strokes.pop()); redraw(); }
        if (k === 'redo' && st.redo.length) { st.strokes.push(st.redo.pop()); redraw(); }
        if (k === 'grid') { st.grid = !st.grid; syncBar(); }
        if (k === 'fade') { st.fade = !st.fade; b.classList.toggle('on', st.fade); drawBg(); }
        if (k === 'clear' && st.strokes.length && (await MD.confirm(t('sk.clearAsk'), { danger: true, ok: t('sk.clear') }))) { st.redo = st.strokes.slice().reverse(); st.strokes = []; redraw(); }
        if (k === 'close') {
          if (st.strokes.length !== (opt.strokes || []).length && !(await MD.confirm(t('ui.discard'), { danger: true, ok: t('ui.discardOk') }))) return;
          close(null);
        }
        if (k === 'save') {
          /* PNG encoding a 2000×1500 canvas can take a second or two on a slow phone: lock the button so it is not tapped twice */
          if (b.disabled) return;
          b.disabled = true;
          b.lastChild.textContent = t('ui.saving');
          const out = document.createElement('canvas');
          out.width = W; out.height = H;
          const o = out.getContext('2d');
          o.fillStyle = '#fff';
          o.fillRect(0, 0, W, H);
          o.drawImage(bgC, 0, 0);
          o.drawImage(inkC, 0, 0);
          out.toBlob((blob) => close({ blob, strokes: st.strokes, fade: st.fade }), 'image/png');
        }
      });
      G.addEventListener('resize', fit);
      fit();
      syncBar();
      redraw();
      if (opt.bgBlob) {
        const img = new Image();
        img.onload = () => { st.bg = img; drawBg(); };
        img.src = URL.createObjectURL(opt.bgBlob);
      }
    });
  }

  /* Shrink a picked photo for storage: longest side ≤ 1800 px, JPEG. */
  async function shrinkPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const max = 1800;
      const s = Math.min(1, max / Math.max(img.width, img.height));
      if (s === 1 && file.size < 1.5e6) return file;
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return await new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.86));
    } finally { URL.revokeObjectURL(url); }
  }

  MD.sketch = { open, shrinkPhoto };
})(typeof window !== 'undefined' ? window : globalThis);
