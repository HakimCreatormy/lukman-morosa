/* =========================================================================
   Morosa Designer: Model page (B)
   Overview (drawings, key dims, completeness, design checks), every spec
   section with its own Edit → Save (each save = one revision with "why"),
   cushions & foam, hardware, costing, photos & sketches, linked notes,
   revision history. Duplicate, compare, print, pin, delete.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA, E = () => MD.engine;
  const t = (k, v) => MD.t(k, v), esc = MD.esc, fmt = MD.fmt;
  const SEC = (id) => D.spec.find((s) => s.id === id);
  /* which dimension field a check points at (for highlighting in the dims section) */
  const CHECK_FIELD = { 'chk.armBelowSeat': 'dims.armH', 'chk.legAboveSeat': 'dims.legH', 'chk.heightBelowSeat': 'dims.overallH', 'chk.seatDeeper': 'dims.seatD', 'chk.seatWider': 'dims.seatW', 'chk.armAboveTop': 'dims.armH', 'chk.backAngle': 'dims.backAngle', 'chk.pitchForward': 'dims.seatPitch', 'chk.widthChain': 'dims.overallW', 'chk.rakeDepth': 'dims.overallD' };
  const LEVEL_ICON = { error: 'error', warn: 'alert', info: 'info' };

  /* Check message with field names translated. */
  MD.checkText = (c) => {
    const v = Object.assign({}, c.vars);
    if (v.field) v.field = t('f.' + v.field);
    ['arm', 'seat', 'leg', 'h', 'overall', 'calc', 'need', 'std', 'lo', 'hi'].forEach((k) => { if (typeof v[k] === 'number') v[k] = fmt(v[k]); });
    return t(c.key, v);
  };
  MD.fieldLabel = (k) => (MD.i18n.has('f.' + k) ? t('f.' + k) : MD.i18n.has('sec.' + k) ? t('sec.' + k) : k);
  const showVal = (k, v) => {
    if (v == null || v === '') return '—';
    if (k === 'status') return t('status.' + v);
    const f = D.spec.flatMap((s) => s.fields).find((x) => x.k === k);
    return f ? MD.ui.show(f, v) : String(v);
  };

  MD.views.model = {
    m: null, media: [], editing: null, draft: null, why: '',

    async render(p) {
      const m = MD.store.model(p.id);
      if (!m) return { title: t('ui.notFound'), back: '#/models', nav: 'models', html: MD.ui.empty('alert', t('ui.notFound'), '') };
      if (!this.m || this.m.id !== m.id) { this.editing = null; this.draft = null; this.why = ''; MD.dirty = false; }
      this.m = m;
      this.media = await MD.db.byOwner(m.id);
      const specs = D.spec.filter((s) => s.id !== 'notes');
      const order = ['overview'].concat(specs.map((s) => s.id), ['media', 'notes', 'history']);
      const html = `
        <nav class="jump"><div class="chips">${order.map((id) => `<button class="fchip" data-act="jump" data-to="sec-${id}">${esc(t('sec.' + id))}</button>`).join('')}</div></nav>
        ${this.overview()}
        ${specs.map((s) => this.section(s)).join('')}
        ${this.mediaSec()}
        ${this.section(SEC('notes'))}
        ${this.historySec()}`;
      return {
        title: m.name || t('ui.untitled'), back: '#/models', nav: 'models', html,
        actions: `<button class="ibtn ${m.pinned ? 'on' : ''}" data-act="pin" title="${esc(t('model.pin'))}" aria-label="${esc(t('model.pin'))}">${MD.icon('pin')}</button>
          <button class="ibtn" data-act="print" title="${esc(t('model.print'))}" aria-label="${esc(t('model.print'))}">${MD.icon('print')}</button>`
      };
    },

    mount(root) {
      if (this.scrollTo) {
        const s = MD.$('#sec-' + this.scrollTo, root);
        if (s) {
          s.scrollIntoView({ block: 'start' });
          if (this.editing === this.scrollTo) { const f = MD.$('input,select,textarea', s); if (f) f.focus({ preventScroll: true }); }
        }
        this.scrollTo = null;
      }
      if (this.editing) this.updateOutputs();
    },
    leave() { this.m = null; this.editing = null; this.draft = null; },

    /* ---------- overview ---------- */
    overview() {
      const m = this.m, std = MD.store.standards;
      const checks = E().checks(m, std, D.typical);
      const comp = E().completeness(m, this.media.length);
      const d = m.dims;
      const side = MD.draw.side(d), front = MD.draw.front(d);
      const cover = m.coverId ? `<img alt="" data-media="${esc(m.coverId)}">` : side || `<button class="btn" data-act="mediaPhoto" data-owner="${esc(m.id)}">${MD.icon('camera')}${esc(t('media.addPhoto'))}</button>`;
      const showSide = m.coverId ? side : '';
      const kd = [['overallW', 'W'], ['overallD', 'D'], ['overallH', 'H'], ['seatH', 'SH'], ['seatD', 'SD'], ['backAngle', '∠']]
        .map(([k, s]) => `<div><b class="num">${MD.num(d[k]) == null ? '–' : fmt(d[k])}</b><span>${esc(t('f.dims.' + k))}</span></div>`).join('');
      const missing = comp.missing.map((k) => (k === 'cushions' ? t('sec.cushions') : k === 'media' ? t('sec.media') : MD.fieldLabel(k)));
      const last = m.revisions && m.revisions.length ? m.revisions[m.revisions.length - 1] : null;
      return `<section class="card sec" id="sec-overview"><div class="sec-b ov-grid">
          <div class="cover">${cover}</div>
          <div class="stack">
            <div class="row between"><span class="dim small"><b>${esc(m.code || '—')}</b>${m.category ? ' · ' + esc(m.category) : ''}${m.collection ? ' · ' + esc(m.collection) : ''}</span>${MD.ui.status(m.status)}</div>
            <div><h1>${esc(m.name || t('ui.untitled'))}</h1><p class="dim small">R${m.rev || 0} · ${esc(t('model.updated'))} ${esc(MD.fmtDateTime(m.updated))}${last && last.why ? ' · “' + esc(last.why) + '”' : ''}</p></div>
            <label class="fld"><span class="l">${esc(t('f.status'))}</span><select data-quick="status">${D.statuses.map((s) => `<option value="${s}" ${s === m.status ? 'selected' : ''}>${esc(t('status.' + s))}</option>`).join('')}</select></label>
            <div><div class="row between small"><b>${esc(t('model.complete'))}</b><span class="num">${comp.pct}%</span></div><div class="meter"><i style="width:${comp.pct}%"></i></div>
              ${missing.length ? `<p class="dim small">${esc(t('model.missing'))}: ${esc(missing.join(', '))}</p>` : ''}</div>
            <div class="keydims">${kd}</div>
            <div class="ov-acts">
              <button class="btn sm" data-act="duplicate">${MD.icon('copy')}${esc(t('model.duplicate'))}</button>
              <a class="btn sm" href="#/compare/${esc(m.id)}">${MD.icon('compare')}${esc(t('model.compare'))}</a>
              <button class="btn sm" data-act="print">${MD.icon('print')}${esc(t('model.printShort'))}</button>
              <button class="btn sm danger" data-act="del">${MD.icon('trash')}${esc(t('ui.delete'))}</button>
            </div>
          </div></div>
        ${showSide || front ? `<div class="sec-b"><div class="drawings">${showSide ? `<figure>${side}<figcaption>${esc(t('model.side'))}</figcaption></figure>` : ''}${front ? `<figure>${front}<figcaption>${esc(t('model.front'))}</figcaption></figure>` : ''}</div>
          <p class="dim small">${esc(t('model.schematic'))}</p></div>` : ''}
        <div class="sec-b"><h3>${esc(t('model.checks'))}</h3>
          <ul class="checks">${checks.length ? checks.map((c) => `<li class="${c.level}">${MD.icon(LEVEL_ICON[c.level])}<span>${esc(MD.checkText(c))}</span></li>`).join('') : `<li class="ok">${MD.icon('check')}<span>${esc(t('model.noIssues'))}</span></li>`}</ul></div>
      </section>`;
    },

    /* ---------- generic section ---------- */
    section(sec) {
      const m = this.m, editing = this.editing === sec.id;
      const btn = editing ? '' : `<button class="btn sm" data-act="edit" data-sec="${sec.id}">${MD.icon('edit')}${esc(t('ui.edit'))}</button>`;
      let body;
      if (sec.id === 'cushions') body = editing ? this.cushionsEdit() : this.cushionsView();
      else if (sec.id === 'hardware') body = editing ? this.hardwareEdit() : this.hardwareView();
      else if (sec.id === 'cost') body = editing ? this.costEdit() : this.costView();
      else if (editing) body = `<div class="fields">${sec.fields.map((f) => MD.ui.field(f, MD.get(this.draft, f.k), { std: MD.store.standards, cat: this.draft.category })).join('')}</div>`;
      else body = MD.ui.dl(sec.fields, m, sec.id === 'dims' ? this.flags() : null, true) || `<p class="dim">${esc(t('model.secEmpty'))}</p>`;
      if (sec.id === 'notes' && !editing) body += this.linkedNotes();
      if (editing) body += this.editBar();
      return `<section class="card sec ${editing ? 'editing' : ''}" id="sec-${sec.id}">${MD.ui.secHead(sec.icon, t('sec.' + sec.id), btn)}<div class="sec-b">${body}</div></section>`;
    },
    flags() {
      const out = {};
      for (const c of E().checks(this.m, MD.store.standards, D.typical)) {
        const k = c.vars.field || CHECK_FIELD[c.key];
        if (k && c.level !== 'info' && out[k] !== 'error') out[k] = c.level;
      }
      return out;
    },
    editBar() {
      return `<div class="why"><label class="fld"><span class="l">${esc(t('rev.why'))}</span><input type="text" data-why value="${esc(this.why)}" placeholder="${esc(t('rev.whyPh'))}"></label></div>
        <div class="editbar"><button class="btn ghost" data-act="cancel">${esc(t('ui.cancel'))}</button><button class="btn pri" data-act="save">${MD.icon('check')}${esc(t('ui.save'))}</button></div>`;
    },
    rerender(id) {
      const el = MD.$('#sec-' + id);
      if (!el) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = this.section(SEC(id));
      el.replaceWith(tmp.firstElementChild);
      this.updateOutputs();
    },

    /* ---------- cushions & foam ---------- */
    foams() { return MD.store.standards.foams || []; },
    layerText(L) {
      const f = E().foamById(this.foams(), L.foamId);
      const name = f ? f.name : MD.num(L.density) ? `${fmt(L.density)} kg/m³` : '?';
      return `${name} ${fmt(L.t)}${L.w || L.d ? ` (${fmt(L.w) }×${fmt(L.d)})` : ''}`;
    },
    cushionsView() {
      const m = this.m, foams = this.foams();
      const fn = MD.ui.dl(SEC('cushions').fields, m, null, true);
      if (!m.cushions.length) return `<p class="dim">${esc(t('cush.none'))}</p>${fn}`;
      const tot = E().modelFoam(m, foams);
      return `<div class="tbl-wrap"><table><thead><tr><th>${esc(t('cush.name'))}</th><th class="n">${esc(t('cush.qty'))}</th><th>${esc(t('cush.size'))}</th><th>${esc(t('cush.build'))}</th><th class="n">m³</th><th class="n">kg</th><th class="n">RM</th></tr></thead><tbody>
        ${m.cushions.map((c) => { const r = E().cushionFoam(c, foams); return `<tr><td><b>${esc(c.name || '—')}</b>${c.wrap || c.fill ? `<div class="dim small">${esc([c.wrap, c.fill].filter(Boolean).join(' · '))}</div>` : ''}</td><td class="n">${fmt(r.qty)}</td><td class="num">${fmt(c.w)} × ${fmt(c.d)}</td><td class="small">${esc((c.layers || []).map((L) => this.layerText(L)).join(' + ') || '—')}</td><td class="n">${fmt(r.vol, 4)}</td><td class="n">${r.kgMissing ? '—' : fmt(r.kg, 2)}</td><td class="n">${r.costMissing ? '—' : MD.fmt2(r.cost)}</td></tr>`; }).join('')}
        <tr class="tot"><td>${esc(t('ui.total'))}</td><td></td><td></td><td></td><td class="n">${fmt(tot.vol, 4)}</td><td class="n">${tot.kgMissing ? '≥ ' : ''}${fmt(tot.kg, 2)}</td><td class="n">${tot.costMissing ? '≥ ' : ''}${MD.fmt2(tot.cost)}</td></tr></tbody></table></div>
        ${tot.costMissing ? `<p class="dim small">${esc(t('cush.partial'))}</p>` : ''}${fn}`;
    },
    cushionsEdit() {
      const d = this.draft, foams = this.foams();
      const opts = (sel) => `<option value="">${esc(t('cush.manual'))}</option>${foams.map((f) => `<option value="${esc(f.id)}" ${f.id === sel ? 'selected' : ''}>${esc(f.name)}${f.density ? ` · ${fmt(f.density)} kg/m³` : ''}</option>`).join('')}`;
      const inp = (k, v, ph, unit) => `<div class="inp"><input type="text" inputmode="decimal" data-k="${k}" data-type="num" value="${esc(v == null ? '' : v)}" placeholder="${esc(ph || '')}">${unit ? `<span class="unit">${unit}</span>` : ''}</div>`;
      const lab = (s, x) => `<label class="fld"><span class="l">${esc(s)}</span>${x}</label>`;
      return `${foams.length ? '' : `<div class="banner">${MD.icon('info')}<span class="grow">${esc(t('cush.noLib'))}</span><a class="btn sm" href="#/standards">${esc(t('nav.standards'))}</a></div>`}
        <div class="rows">${d.cushions.map((c, i) => `<div class="rowcard">
          <div class="rc-h"><input type="text" data-k="cushions.${i}.name" list="dl-cushionNames" value="${esc(c.name || '')}" placeholder="${esc(t('cush.name'))}" class="grow">
            <button class="ibtn" data-act="rowDel" data-list="cushions" data-i="${i}" aria-label="${esc(t('ui.delete'))}">${MD.icon('trash')}</button></div>
          <div class="rowgrid">${lab(t('cush.qty'), inp(`cushions.${i}.qty`, c.qty, '1'))}${lab(t('cush.w'), inp(`cushions.${i}.w`, c.w, '', 'cm'))}${lab(t('cush.d'), inp(`cushions.${i}.d`, c.d, '', 'cm'))}
            ${lab(t('cush.wrap'), `<input type="text" list="dl-wraps" data-k="cushions.${i}.wrap" value="${esc(c.wrap || '')}">`)}${lab(t('cush.fill'), `<input type="text" data-k="cushions.${i}.fill" value="${esc(c.fill || '')}">`)}</div>
          <h4 style="margin:.9rem 0 .4rem">${esc(t('cush.layers'))}</h4>
          <div class="rows">${(c.layers || []).map((L, j) => `<div class="rowgrid" style="align-items:end">
            <label class="fld w2"><span class="l">${esc(t('cush.grade'))}</span><select data-k="cushions.${i}.layers.${j}.foamId" data-rerender="cushions">${opts(L.foamId)}</select></label>
            ${lab(t('cush.t'), inp(`cushions.${i}.layers.${j}.t`, L.t, '', 'cm'))}
            ${L.foamId ? '' : lab(t('cush.density'), inp(`cushions.${i}.layers.${j}.density`, L.density, '', 'kg/m³')) + lab(t('cush.priceKg'), inp(`cushions.${i}.layers.${j}.price`, L.price, '', 'RM/kg'))}
            ${lab(t('cush.lw'), inp(`cushions.${i}.layers.${j}.w`, L.w, fmt(c.w), 'cm'))}${lab(t('cush.ld'), inp(`cushions.${i}.layers.${j}.d`, L.d, fmt(c.d), 'cm'))}
            <button class="btn sm ghost danger" data-act="layerDel" data-i="${i}" data-j="${j}">${MD.icon('trash')}</button></div>`).join('')}</div>
          <div class="row between" style="margin-top:.6rem"><button class="btn sm" data-act="layerAdd" data-i="${i}">${MD.icon('plus')}${esc(t('cush.addLayer'))}</button><span class="out small" data-out="cush-${i}"></span></div>
        </div>`).join('')}</div>
        <div class="row" style="margin-top:.8rem"><button class="btn" data-act="rowAdd" data-list="cushions">${MD.icon('plus')}${esc(t('cush.add'))}</button></div>
        <div class="fields" style="margin-top:1rem">${SEC('cushions').fields.map((f) => MD.ui.field(f, MD.get(d, f.k))).join('')}</div>`;
    },

    /* ---------- hardware / legs ---------- */
    hardwareView() {
      const h = this.m.hardware;
      if (!h.length) return `<p class="dim">${esc(t('hw.none'))}</p>`;
      return `<div class="tbl-wrap"><table><thead><tr><th>${esc(t('hw.item'))}</th><th>${esc(t('hw.spec'))}</th><th>${esc(t('hw.finish'))}</th><th class="n">${esc(t('hw.qty'))}</th></tr></thead><tbody>
        ${h.map((x) => `<tr><td><b>${esc(x.item || '—')}</b></td><td>${esc(x.spec || '')}</td><td>${esc(x.finish || '')}</td><td class="n">${fmt(x.qty)}</td></tr>`).join('')}</tbody></table></div>`;
    },
    hardwareEdit() {
      const h = this.draft.hardware;
      return `<div class="rows">${h.map((x, i) => `<div class="rowcard"><div class="rowgrid" style="align-items:end">
          <label class="fld w2"><span class="l">${esc(t('hw.item'))}</span><input type="text" list="dl-hardwareItems" data-k="hardware.${i}.item" value="${esc(x.item || '')}"></label>
          <label class="fld w2"><span class="l">${esc(t('hw.spec'))}</span><input type="text" data-k="hardware.${i}.spec" value="${esc(x.spec || '')}"></label>
          <label class="fld"><span class="l">${esc(t('hw.finish'))}</span><input type="text" data-k="hardware.${i}.finish" value="${esc(x.finish || '')}"></label>
          <label class="fld"><span class="l">${esc(t('hw.qty'))}</span><input type="text" inputmode="decimal" data-k="hardware.${i}.qty" data-type="num" value="${esc(x.qty == null ? '' : x.qty)}"></label>
          <button class="btn sm ghost danger" data-act="rowDel" data-list="hardware" data-i="${i}">${MD.icon('trash')}</button></div></div>`).join('')}</div>
        <div class="row" style="margin-top:.8rem"><button class="btn" data-act="rowAdd" data-list="hardware">${MD.icon('plus')}${esc(t('hw.add'))}</button></div>`;
    },

    /* ---------- costing ---------- */
    summaryHtml(cost) {
      const std = MD.store.standards, s = E().costSummary(cost, std);
      const pct = (v) => (v == null ? '—' : fmt(v, 1) + '%');
      const usd = (v) => (MD.usd(v) ? `<div class="usd">${MD.usd(v)}</div>` : '');
      return `<div class="sum">
        ${groupRows(s.groups)}
        <div><span>${esc(t('cost.materials'))}</span><b class="num">${MD.money(s.base, { usd: false })}</b></div>
        <div><span>${esc(t('cost.waste'))}</span><b class="num">${MD.money(s.waste, { usd: false })}</b></div>
        <div><span>${esc(t('cost.overhead'))} (${pct(s.ohPct)})</span><b class="num">${MD.money(s.overhead, { usd: false })}</b></div>
        <div class="big"><span>${esc(t('cost.total'))}</span><b class="num">${MD.money(s.total, { usd: false })}</b></div>${usd(s.total)}
        <div><span>${esc(t('cost.target', { m: pct(s.mPct) }))}</span><b class="num">${MD.money(s.target, { usd: false })}</b></div>${usd(s.target)}
        ${s.price ? `<div><span>${esc(t('cost.price'))}</span><b class="num">${MD.money(s.price, { usd: false })}</b></div>${usd(s.price)}
        <div><span>${esc(t('cost.actual'))}</span><b class="num" style="color:${s.mPct != null && s.actualMargin < s.mPct ? 'var(--err)' : 'var(--ok)'}">${pct(s.actualMargin)} · ${esc(t('cost.markup'))} ${pct(s.markup)}</b></div>` : ''}
      </div>`;
    },
    costView() {
      const c = this.m.cost, std = MD.store.standards;
      const lines = c.lines || [];
      const table = lines.length ? `<div class="tbl-wrap"><table><thead><tr><th>${esc(t('cost.group'))}</th><th>${esc(t('cost.item'))}</th><th class="n">${esc(t('cost.qty'))}</th><th class="n">${esc(t('cost.unitCost'))}</th><th class="n">${esc(t('cost.wastePct'))}</th><th class="n">RM</th></tr></thead><tbody>
        ${lines.map((L) => { const r = E().lineTotal(L, std); return `<tr><td>${esc(t('group.' + (L.group || 'other')))}</td><td><b>${esc(L.item || '—')}</b></td><td class="n">${fmt(L.qty, 3)} ${esc(L.unit || '')}</td><td class="n">${L.unitCost == null ? '<span class="dim">?</span>' : MD.fmt2(L.unitCost)}</td><td class="n">${fmt(r.wastePct)}%</td><td class="n">${MD.fmt2(r.total)}</td></tr>`; }).join('')}
        </tbody></table></div>` : `<p class="dim">${esc(t('cost.none'))}</p>`;
      return table + this.summaryHtml(c) + (c.notes ? `<p class="small" style="white-space:pre-wrap;margin-top:.8rem">${esc(c.notes)}</p>` : '');
    },
    costEdit() {
      const c = this.draft.cost, std = MD.store.standards;
      const mats = std.materials || [];
      const num = (k, v, ph, unit) => `<div class="inp"><input type="text" inputmode="decimal" data-k="${k}" data-type="num" value="${esc(v == null ? '' : v)}" placeholder="${esc(ph == null ? '' : ph)}">${unit ? `<span class="unit">${unit}</span>` : ''}</div>`;
      const lab = (s, x, cls) => `<label class="fld ${cls || ''}"><span class="l">${esc(s)}</span>${x}</label>`;
      return `<datalist id="dl-mats">${mats.map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>
        <div class="rows">${c.lines.map((L, i) => `<div class="rowcard"><div class="rowgrid" style="align-items:end">
          ${lab(t('cost.group'), `<select data-k="cost.lines.${i}.group">${D.costGroups.map((g) => `<option value="${g}" ${g === L.group ? 'selected' : ''}>${esc(t('group.' + g))}</option>`).join('')}</select>`)}
          ${lab(t('cost.item'), `<input type="text" list="dl-mats" data-k="cost.lines.${i}.item" data-mat="${i}" value="${esc(L.item || '')}">`, 'w2')}
          ${lab(t('cost.qty'), num(`cost.lines.${i}.qty`, L.qty))}
          ${lab(t('cost.unit'), `<input type="text" list="dl-units" data-k="cost.lines.${i}.unit" value="${esc(L.unit || '')}">`)}
          ${lab(t('cost.unitCost'), num(`cost.lines.${i}.unitCost`, L.unitCost, '', 'RM'))}
          ${lab(t('cost.wastePct'), num(`cost.lines.${i}.waste`, L.waste, std.wastage[L.group] == null ? '0' : std.wastage[L.group], '%'))}
          <div class="fld"><span class="l">RM</span><b class="out num" data-out="line-${i}"></b></div>
          <button class="btn sm ghost danger" data-act="rowDel" data-list="cost.lines" data-i="${i}">${MD.icon('trash')}</button></div></div>`).join('')}</div>
        <div class="row" style="margin-top:.8rem"><button class="btn" data-act="rowAdd" data-list="cost.lines">${MD.icon('plus')}${esc(t('cost.add'))}</button>
          <button class="btn" data-act="foamLines">${MD.icon('cushion')}${esc(t('cost.fromFoam'))}</button></div>
        <div class="fields" style="margin-top:1rem">
          ${lab(t('cost.overheadPct'), num('cost.overhead', c.overhead, std.margin.overhead == null ? '0' : std.margin.overhead, '%'))}
          ${lab(t('cost.marginPct'), num('cost.margin', c.margin, std.margin.target == null ? '' : std.margin.target, '%'))}
          ${lab(t('cost.price'), num('cost.price', c.price, '', 'RM'))}
          ${lab(t('cost.notes'), `<textarea data-k="cost.notes" rows="3">${esc(c.notes || '')}</textarea>`, 'full')}
        </div>
        <div data-out="costsum"></div>
        <p class="dim small">${esc(t('cost.stdHint'))}</p>`;
    },
    updateOutputs() {
      if (!this.draft) return;
      const std = MD.store.standards;
      if (this.editing === 'cushions') {
        this.draft.cushions.forEach((c, i) => {
          const el = MD.$(`[data-out="cush-${i}"]`);
          if (!el) return;
          const r = E().cushionFoam(c, this.foams());
          el.textContent = `${fmt(r.vol, 4)} m³ · ${r.kgMissing ? '—' : fmt(r.kg, 2) + ' kg'} · ${r.costMissing ? t('cush.noPrice') : MD.money(r.cost, { usd: false })}`;
        });
      }
      if (this.editing === 'cost') {
        this.draft.cost.lines.forEach((L, i) => { const el = MD.$(`[data-out="line-${i}"]`); if (el) el.textContent = MD.fmt2(E().lineTotal(L, std).total); });
        const s = MD.$('[data-out="costsum"]');
        if (s) s.innerHTML = this.summaryHtml(this.draft.cost);
      }
    },

    /* ---------- media, notes, history ---------- */
    mediaSec() {
      return `<section class="card sec" id="sec-media">${MD.ui.secHead('image', t('sec.media'))}<div class="sec-b">${MD.ui.mediaBlock(this.m.id, this.media, this.m.coverId)}</div></section>`;
    },
    linkedNotes() {
      const ns = MD.store.notes.filter((n) => n.modelId === this.m.id);
      return `<div class="h-sec"><h3>${esc(t('model.linkedNotes'))}</h3><a class="btn sm" href="#/n/new?model=${esc(this.m.id)}">${MD.icon('plus')}${esc(t('home.newNote'))}</a></div>
        ${ns.length ? `<div class="list">${ns.map(MD.ui.noteRow).join('')}</div>` : `<p class="dim small">${esc(t('model.noLinkedNotes'))}</p>`}`;
    },
    historySec() {
      const revs = (this.m.revisions || []).slice().reverse();
      const body = revs.map((r) => `<div class="rev"><div class="rh"><span class="no">R${r.no}</span><span class="dim small">${esc(MD.fmtDateTime(r.at))}</span><span class="chip">${esc(t('rev.' + (r.kind || 'edit')))}${r.sec ? ' · ' + esc(t('sec.' + r.sec)) : ''}</span></div>
          ${r.why ? `<div class="w">“${esc(r.why)}”</div>` : ''}
          ${(r.changes || []).length ? `<ul>${r.changes.map((c) => `<li>${c.list ? esc(t('rev.listChanged', { f: MD.fieldLabel(c.k), a: c.from, b: c.to })) : `<b>${esc(MD.fieldLabel(c.k))}</b>: ${esc(showVal(c.k, c.from))} → ${esc(showVal(c.k, c.to))}`}</li>`).join('')}</ul>` : ''}</div>`).join('');
      return `<section class="card sec" id="sec-history">${MD.ui.secHead('history', t('sec.history'))}<div class="sec-b">${body || `<p class="dim">—</p>`}</div></section>`;
    },

    /* ---------- input ---------- */
    oninput(el) {
      if (el.dataset.why != null) { this.why = el.value; return; }
      if (this.draft && MD.ui.bind(el, this.draft)) { MD.dirty = true; this.updateOutputs(); }
    },
    async onchange(el) {
      if (el.dataset.quick === 'status') return this.quickStatus(el.value);
      if (!this.draft) return;
      MD.ui.bind(el, this.draft);
      MD.dirty = true;
      if (el.dataset.rerender) return this.rerender(el.dataset.rerender);
      if (el.dataset.mat != null) {
        const L = this.draft.cost.lines[+el.dataset.mat];
        const x = (MD.store.standards.materials || []).find((y) => y.name === el.value);
        if (x) { if (x.group) L.group = x.group; if (x.unit) L.unit = x.unit; if (x.unitCost != null) L.unitCost = x.unitCost; this.rerender('cost'); }
      }
      if (el.dataset.k && /^cost\.lines\.\d+\.group$/.test(el.dataset.k)) this.rerender('cost');
      this.updateOutputs();
    },
    async quickStatus(v) {
      const m = this.m;
      if (v === m.status) return;
      const from = m.status;
      m.status = v;
      m.rev = (m.rev || 0) + 1;
      m.revisions.push({ no: m.rev, at: Date.now(), kind: 'status', why: '', changes: [{ k: 'status', from, to: v }] });
      await MD.store.saveModel(m);
      MD.toast(t('rev.saved', { no: m.rev }));
      MD.render();
    },

    acts: {
      jump(el) { const s = MD.$('#' + el.dataset.to); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
      async edit(el) {
        if (this.editing && MD.dirty && !(await MD.confirm(t('ui.discard'), { danger: true, ok: t('ui.discardOk') }))) return;
        this.editing = el.dataset.sec;
        this.draft = MD.clone(this.m);
        MD.engine.normalize(this.draft);
        this.why = '';
        MD.dirty = false;
        this.scrollTo = this.editing;
        MD.render();
      },
      cancel() { this.scrollTo = this.editing; this.editing = null; this.draft = null; this.why = ''; MD.dirty = false; MD.render(); },
      async save() {
        const cur = MD.store.model(this.m.id);
        const d = this.draft;
        d.coverId = cur.coverId;
        d.pinned = cur.pinned;
        ['name', 'code'].forEach((k) => { if (typeof d[k] === 'string') d[k] = d[k].trim(); });
        d.cushions.forEach((c) => { c.layers = (c.layers || []).filter((L) => MD.num(L.t) || L.foamId); });
        d.cost.lines = d.cost.lines.filter((L) => L.item || MD.num(L.qty) || MD.num(L.unitCost));
        d.hardware = d.hardware.filter((h) => h.item || h.spec);
        const changes = MD.engine.diff(cur, d);
        const sec = this.editing;
        this.scrollTo = sec;
        this.editing = null; this.draft = null; MD.dirty = false;
        if (!changes.length) { this.why = ''; MD.toast(t('rev.noChange')); MD.render(); return; }
        d.rev = (cur.rev || 0) + 1;
        d.revisions = (cur.revisions || []).concat([{ no: d.rev, at: Date.now(), kind: 'edit', sec, why: this.why.trim(), changes }]);
        this.why = '';
        await MD.store.saveModel(d);
        MD.toast(t('rev.saved', { no: d.rev }));
        MD.render();
      },
      rowAdd(el) {
        const list = MD.get(this.draft, el.dataset.list);
        if (el.dataset.list === 'cushions') list.push({ id: MD.uid(), name: '', qty: 1, layers: [{ foamId: '', t: null }] });
        else if (el.dataset.list === 'hardware') list.push({ id: MD.uid(), item: '', spec: '', finish: '', qty: null });
        else list.push({ id: MD.uid(), group: 'other', item: '', qty: null, unit: '', unitCost: null, waste: null });
        MD.dirty = true;
        this.rerender(el.dataset.list.split('.')[0]);
      },
      rowDel(el) { MD.get(this.draft, el.dataset.list).splice(+el.dataset.i, 1); MD.dirty = true; this.rerender(el.dataset.list.split('.')[0]); },
      layerAdd(el) { this.draft.cushions[+el.dataset.i].layers.push({ foamId: '', t: null }); MD.dirty = true; this.rerender('cushions'); },
      layerDel(el) { this.draft.cushions[+el.dataset.i].layers.splice(+el.dataset.j, 1); MD.dirty = true; this.rerender('cushions'); },
      foamLines() {
        const foams = this.foams();
        const r = MD.engine.modelFoam(this.draft, foams);
        const lines = this.draft.cost.lines.filter((L) => L.auto !== 'foam');
        Object.entries(r.byGrade).forEach(([id, g]) => {
          const f = MD.engine.foamById(foams, id);
          const m3 = f ? f.basis === 'm3' : false;
          lines.push({ id: MD.uid(), auto: 'foam', group: 'foam', item: f ? f.name : t('cush.manualFoam'), qty: +(f && !m3 ? g.kg : g.vol).toFixed(m3 || !f ? 4 : 2), unit: f && !m3 ? 'kg' : 'm³', unitCost: f && MD.num(f.price) != null ? MD.num(f.price) : null, waste: null });
        });
        if (!Object.keys(r.byGrade).length) { MD.toast(t('cost.noFoam')); return; }
        this.draft.cost.lines = lines;
        MD.dirty = true;
        this.rerender('cost');
        MD.toast(t('cost.foamAdded'));
      },
      async pin() { this.m.pinned = !this.m.pinned; await MD.store.saveModel(this.m, true); MD.render(); },
      async duplicate() {
        const m = this.m;
        const r = await MD.modal({
          title: t('model.duplicate'),
          body: `<p class="dim">${esc(t('model.dupText'))}</p><div class="fields">
            <label class="fld full"><span class="l">${esc(t('f.name'))}</span><input type="text" name="name" required value="${esc((m.name || '') + ' ' + t('model.copySuffix'))}"></label>
            <label class="fld"><span class="l">${esc(t('f.code'))}</span><input type="text" name="code" value="${esc(m.code ? m.code + '-B' : '')}"></label></div>`,
          actions: [{ label: t('ui.cancel'), kind: 'ghost', value: null }, { label: t('model.duplicate'), kind: 'pri', submit: true }]
        });
        if (!r) return;
        const c = MD.clone(m);
        const now = Date.now();
        Object.assign(c, { id: MD.uid(), name: r.name.trim(), code: r.code.trim(), status: 'concept', created: now, updated: now, rev: 0, pinned: false, basedOn: m.id, coverId: null });
        delete c.source;
        c.revisions = [{ no: 0, at: now, kind: 'duplicate', why: t('rev.dupFrom', { code: m.code || m.name, rev: m.rev || 0 }), changes: [] }];
        MD.engine.normalize(c);
        c.cushions.forEach((x) => { x.id = MD.uid(); });
        c.hardware.forEach((x) => { x.id = MD.uid(); });
        c.cost.lines.forEach((x) => { x.id = MD.uid(); });
        const idMap = {};
        for (const md of this.media) {
          const copy = Object.assign({}, md, { id: MD.uid(), owner: c.id });
          idMap[md.id] = copy.id;
          await MD.db.put('media', copy);
        }
        for (const md of this.media) { if (md.bgId && idMap[md.bgId]) { const x = await MD.db.get('media', idMap[md.id]); x.bgId = idMap[md.bgId]; await MD.db.put('media', x); } }
        c.coverId = m.coverId ? idMap[m.coverId] || null : null;
        await MD.store.saveModel(c);
        MD.toast(t('model.duplicated'));
        MD.go('#/m/' + c.id);
      },
      async print() {
        const r = await MD.modal({
          title: t('model.print'),
          body: `<label class="chk"><input type="checkbox" name="photos" checked>${esc(t('print.photos'))}</label>
            <label class="chk"><input type="checkbox" name="cost">${esc(t('print.cost'))}</label>
            <label class="chk"><input type="checkbox" name="history" checked>${esc(t('print.history'))}</label>`,
          actions: [{ label: t('ui.cancel'), kind: 'ghost', value: null }, { label: t('model.print'), kind: 'pri', submit: true }]
        });
        if (r) MD.print.techPack(this.m, r);
      },
      async del() {
        if (!(await MD.confirm(t('model.delAsk', { name: this.m.name || this.m.code }), { danger: true, ok: t('ui.delete') }))) return;
        await MD.store.deleteModel(this.m.id);
        MD.toast(t('model.deleted'));
        MD.go('#/models');
      }
    }
  };

  /* group subtotal rows for the cost summary */
  function groupRows(groups) { return Object.entries(groups).filter(([, v]) => v).map(([g, v]) => `<div class="small dim"><span>${esc(t('group.' + g))}</span><span class="num">${MD.fmt2(v)}</span></div>`).join(''); }

})(typeof window !== 'undefined' ? window : globalThis);
