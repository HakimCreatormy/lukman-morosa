/* =========================================================================
   Morosa Designer: Calculations
   Foam (volume / weight / cost), fabric yield (nesting estimate),
   cost → price (margin / markup), unit converter. Saved calculations can
   be linked to a model and reopened.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA, E = () => MD.engine;
  const t = (k, v) => MD.t(k, v), esc = MD.esc, fmt = MD.fmt;
  const TYPES = { foam: 'cushion', fabric: 'fabric', price: 'money', convert: 'ruler' };
  const std = () => MD.store.standards;
  const numIn = (k, v, unit, ph) => `<div class="inp"><input type="text" inputmode="decimal" data-k="${k}" data-type="num" value="${esc(v == null ? '' : v)}" placeholder="${esc(ph == null ? '' : ph)}">${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</div>`;
  const lab = (s, x, cls) => `<label class="fld ${cls || ''}"><span class="l">${esc(s)}</span>${x}</label>`;
  const res = (label, val) => `<div><b class="num">${val}</b><span>${esc(label)}</span></div>`;

  const DEF = {
    foam: () => ({ waste: std().wastage.foam, pieces: [{ name: '', w: null, d: null, t: null, qty: 1, foamId: '' }] }),
    fabric: () => ({ width: null, repeatV: null, rotate: false, waste: std().wastage.fabric, pieces: [{ name: '', w: null, h: null, qty: 1 }] }),
    price: () => ({ cost: null, overhead: std().margin.overhead, margin: std().margin.target, markup: null, price: null })
  };

  /* ---------- results ---------- */
  const R = {
    foam(s) {
      const foams = std().foams;
      let vol = 0, kg = 0, cost = 0, km = false, cm = false;
      const rows = s.pieces.map((p) => {
        const r = E().cushionFoam({ w: p.w, d: p.d, qty: p.qty, layers: [{ foamId: p.foamId, t: p.t, density: p.density, price: p.price }] }, foams);
        vol += r.vol; kg += r.kg; cost += r.cost; km = km || r.kgMissing; cm = cm || r.costMissing;
        return r;
      });
      const w = MD.num(s.waste) || 0;
      return { rows, vol, kg, cost, costW: cost * (1 + w / 100), km, cm, summary: `${fmt(vol, 4)} m³ · ${fmt(kg, 2)} kg · RM ${MD.fmt2(cost * (1 + w / 100))}` };
    },
    fabric(s) {
      const r = E().fabricYield(s);
      r.summary = r.error ? '' : `${fmt(r.metres, 2)} m · ${fmt(r.utilisation, 0)}%`;
      return r;
    },
    price(s) {
      const base = MD.num(s.cost);
      const total = base == null ? null : base * (1 + (MD.num(s.overhead) || 0) / 100);
      const atMargin = E().priceAtMargin(total, s.margin);
      const atMarkup = E().priceAtMarkup(total, s.markup);
      const mFromPrice = E().marginOf(total, s.price);
      const kFromPrice = E().markupOf(total, s.price);
      return { total, atMargin, atMarkup, mFromPrice, kFromPrice, summary: atMargin ? `RM ${MD.fmt2(atMargin)} @ ${fmt(s.margin)}%` : total ? `RM ${MD.fmt2(total)}` : '' };
    }
  };

  /* ---------- input forms ---------- */
  const F = {
    foam(s) {
      const foams = std().foams;
      const opts = (sel) => `<option value="">${esc(t('cush.manual'))}</option>${foams.map((f) => `<option value="${esc(f.id)}" ${f.id === sel ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}`;
      return `${foams.length ? '' : `<div class="banner">${MD.icon('info')}<span class="grow">${esc(t('cush.noLib'))}</span><a class="btn sm" href="#/standards">${esc(t('nav.standards'))}</a></div>`}
        <div class="rows">${s.pieces.map((p, i) => `<div class="rowcard"><div class="rowgrid" style="align-items:end">
          ${lab(t('calc.piece'), `<input type="text" data-k="pieces.${i}.name" value="${esc(p.name || '')}">`, 'w2')}
          ${lab(t('cush.grade'), `<select data-k="pieces.${i}.foamId" data-rerender>${opts(p.foamId)}</select>`, 'w2')}
          ${lab(t('cush.w'), numIn(`pieces.${i}.w`, p.w, 'cm'))}${lab(t('cush.d'), numIn(`pieces.${i}.d`, p.d, 'cm'))}${lab(t('cush.t'), numIn(`pieces.${i}.t`, p.t, 'cm'))}${lab(t('cush.qty'), numIn(`pieces.${i}.qty`, p.qty, '', '1'))}
          ${p.foamId ? '' : lab(t('cush.density'), numIn(`pieces.${i}.density`, p.density, 'kg/m³')) + lab(t('cush.priceKg'), numIn(`pieces.${i}.price`, p.price, 'RM/kg'))}
          <div class="fld"><span class="l">${esc(t('calc.result'))}</span><b class="out small" data-out="p${i}"></b></div>
          <button class="btn sm ghost danger" data-act="rowDel" data-i="${i}">${MD.icon('trash')}</button></div></div>`).join('')}</div>
        <div class="row" style="margin-top:.8rem"><button class="btn" data-act="rowAdd">${MD.icon('plus')}${esc(t('calc.addPiece'))}</button></div>
        <div class="fields" style="margin-top:1rem">${lab(t('calc.wastePct'), numIn('waste', s.waste, '%', '0'))}</div>`;
    },
    fabric(s) {
      const models = MD.store.models.filter((m) => MD.num(m.cover.width));
      return `${models.length ? `<label class="fld" style="margin-bottom:1rem"><span class="l">${esc(t('calc.fromModel'))}</span><select data-loadmodel><option value="">—</option>${models.map((m) => `<option value="${esc(m.id)}">${esc([m.code, m.name].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>` : ''}
        <div class="fields">${lab(t('f.cover.width'), numIn('width', s.width, 'cm'))}${lab(t('f.cover.repeatV'), numIn('repeatV', s.repeatV, 'cm'))}${lab(t('calc.wastePct'), numIn('waste', s.waste, '%', '0'))}
          <label class="chk"><input type="checkbox" data-k="rotate" ${s.rotate ? 'checked' : ''}>${esc(t('calc.rotate'))}</label></div>
        <p class="dim small">${esc(t('calc.fabricHint'))}</p>
        <div class="rows">${s.pieces.map((p, i) => `<div class="rowcard"><div class="rowgrid" style="align-items:end">
          ${lab(t('calc.panel'), `<input type="text" data-k="pieces.${i}.name" value="${esc(p.name || '')}">`, 'w2')}
          ${lab(t('calc.across'), numIn(`pieces.${i}.w`, p.w, 'cm'))}${lab(t('calc.along'), numIn(`pieces.${i}.h`, p.h, 'cm'))}${lab(t('cush.qty'), numIn(`pieces.${i}.qty`, p.qty, '', '1'))}
          <button class="btn sm ghost danger" data-act="rowDel" data-i="${i}">${MD.icon('trash')}</button></div></div>`).join('')}</div>
        <div class="row" style="margin-top:.8rem"><button class="btn" data-act="rowAdd">${MD.icon('plus')}${esc(t('calc.addPanel'))}</button></div>`;
    },
    price(s) {
      return `<div class="fields">${lab(t('calc.cost'), numIn('cost', s.cost, 'RM'))}${lab(t('cost.overheadPct'), numIn('overhead', s.overhead, '%', '0'))}
        ${lab(t('cost.marginPct'), numIn('margin', s.margin, '%'))}${lab(t('calc.markupPct'), numIn('markup', s.markup, '%'))}${lab(t('calc.checkPrice'), numIn('price', s.price, 'RM'))}</div>`;
    },
    convert() {
      const row = (k, a, b) => `<div class="conv"><label class="fld"><span class="l">${a}</span><input type="text" inputmode="decimal" data-conv="${k}" data-dir="f"></label><span class="eq">=</span><label class="fld"><span class="l">${b}</span><input type="text" inputmode="decimal" data-conv="${k}" data-dir="r"></label></div>`;
      return `<div class="stack">${row('cm_in', 'cm', 'inch')}${row('m_yd', 'm', 'yd')}${row('m2_ft2', 'm²', 'sq ft')}${row('kgm3_lbft3', 'kg/m³', 'lb/ft³')}${row('kg_lb', 'kg', 'lb')}</div>`;
    }
  };

  /* ---------- result blocks ---------- */
  const OUT = {
    foam(s, r) {
      return `<div class="result">${res(t('calc.vol'), fmt(r.vol, 4) + ' m³')}${res(t('calc.kg'), (r.km ? '≥ ' : '') + fmt(r.kg, 2) + ' kg')}${res(t('calc.costNet'), (r.cm ? '≥ ' : '') + 'RM ' + MD.fmt2(r.cost))}${res(t('calc.costWaste', { w: fmt(MD.num(s.waste) || 0) }), (r.cm ? '≥ ' : '') + 'RM ' + MD.fmt2(r.costW))}</div>
        ${r.cm ? `<p class="dim small">${esc(t('cush.partial'))}</p>` : ''}`;
    },
    fabric(s, r) {
      if (r.error) return `<p class="dim">${esc(t('calc.needWidth'))}</p>`;
      return `<div class="result">${res(t('calc.metres', { w: fmt(MD.num(s.waste) || 0) }), fmt(r.metres, 2) + ' m')}${res(t('calc.raw'), fmt(r.rawMetres, 2) + ' m')}${res(t('calc.util'), fmt(r.utilisation, 0) + '%')}${res(t('calc.pieces'), r.placed.length)}</div>
        ${r.unplaced.length ? `<div class="banner err" style="margin-top:.8rem">${MD.icon('alert')}<span>${esc(t('calc.unplaced', { n: r.unplaced.length }))}</span></div>` : ''}
        <div class="layout-svg">${MD.draw.layout(r)}</div><p class="dim small">${esc(t('calc.estimate'))}</p>`;
    },
    price(s, r) {
      const pct = (v) => (v == null ? '—' : fmt(v, 1) + '%');
      const m = (v) => (v == null ? '—' : 'RM ' + MD.fmt2(v));
      const u = (v) => (MD.usd(v) ? `<small class="dim">${MD.usd(v)}</small>` : '');
      return `<div class="result">${res(t('calc.totalCost'), m(r.total) + u(r.total))}${res(t('calc.atMargin', { m: pct(MD.num(s.margin)) }), m(r.atMargin) + u(r.atMargin))}
        ${res(t('calc.atMarkup', { m: pct(MD.num(s.markup)) }), m(r.atMarkup) + u(r.atMarkup))}${MD.num(s.price) ? res(t('calc.priceGives'), pct(r.mFromPrice) + ' · ' + esc(t('cost.markup')) + ' ' + pct(r.kFromPrice)) : ''}</div>
        <p class="dim small">${esc(t('calc.marginNote'))}</p>`;
    }
  };

  MD.views.calcs = {
    render() {
      const saved = MD.store.calcs.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
      const html = `<div class="calc-cards">${Object.entries(TYPES).map(([k, icon]) => `<a class="card" href="#/calc/${k}">${MD.icon(icon)}<div><b>${esc(t('calc.' + k))}</b><span>${esc(t('calc.' + k + 'Desc'))}</span></div></a>`).join('')}</div>
        <div class="h-sec"><h2>${esc(t('calc.saved'))}</h2></div>
        ${saved.length ? `<div class="list">${saved.map((c) => { const m = c.modelId && MD.store.model(c.modelId); return `<a class="card li" href="#/calc/${esc(c.type)}/${esc(c.id)}"><div class="th">${MD.icon(TYPES[c.type] || 'calc')}</div><div class="grow"><div class="t">${esc(c.title || t('calc.' + c.type))}</div><div class="s">${esc([c.summary, m && (m.code || m.name), MD.fmtDate(c.updated)].filter(Boolean).join(' · '))}</div></div></a>`; }).join('')}</div>` : `<p class="dim">${esc(t('calc.noneSaved'))}</p>`}`;
      return { title: t('nav.calc'), nav: 'calc', html };
    }
  };

  MD.views.calc = {
    s: null, rec: null, type: null,
    render(p) {
      const type = p.type;
      if (!TYPES[type]) return { title: t('ui.notFound'), back: '#/calc', html: '' };
      if (this.type !== type || (p.id || null) !== (this.rec && this.rec.id) || !this.s || this.fresh) {
        this.rec = p.id ? MD.store.calc(p.id) : null;
        this.s = this.rec ? MD.clone(this.rec.inputs) : DEF[type] ? DEF[type]() : {};
        this.type = type;
        this.fresh = false;
      }
      const canSave = type !== 'convert';
      const html = `<div class="card pad">${F[type](this.s)}<div data-out="res"></div></div>
        ${canSave ? `<div class="editbar">${this.rec ? `<button class="btn danger" data-act="del">${MD.icon('trash')}${esc(t('ui.delete'))}</button>` : ''}<button class="btn pri" data-act="save">${MD.icon('check')}${esc(this.rec ? t('ui.save') : t('calc.save'))}</button></div>` : ''}`;
      return { title: this.rec ? this.rec.title : t('calc.' + type), back: '#/calc', nav: 'calc', html };
    },
    mount() { this.update(); },
    leave() { this.fresh = true; },
    update() {
      const el = MD.$('[data-out=res]');
      if (!el || !R[this.type]) return;
      const r = R[this.type](this.s);
      el.innerHTML = OUT[this.type](this.s, r);
      if (this.type === 'foam') r.rows.forEach((x, i) => { const o = MD.$(`[data-out=p${i}]`); if (o) o.textContent = `${fmt(x.vol, 4)} m³ · ${x.kgMissing ? '—' : fmt(x.kg, 2) + ' kg'} · ${x.costMissing ? '—' : 'RM ' + MD.fmt2(x.cost)}`; });
    },
    oninput(el) {
      if (el.dataset.conv) {
        const u = E().units[el.dataset.conv], v = MD.num(el.value);
        const other = MD.$(`[data-conv="${el.dataset.conv}"][data-dir="${el.dataset.dir === 'f' ? 'r' : 'f'}"]`);
        other.value = v == null ? '' : +(el.dataset.dir === 'f' ? u.f(v) : u.r(v)).toFixed(4);
        return;
      }
      if (MD.ui.bind(el, this.s)) this.update();
    },
    onchange(el) {
      if (el.dataset.loadmodel != null) {
        const m = MD.store.model(el.value);
        if (m) { this.s.width = MD.num(m.cover.width); this.s.repeatV = MD.num(m.cover.repeatV); this.s.rotate = /non-directional/i.test(m.cover.direction || ''); MD.render(); }
        return;
      }
      if (MD.ui.bind(el, this.s)) { if (el.dataset.rerender != null || el.type === 'checkbox') MD.render(); else this.update(); }
    },
    acts: {
      rowAdd() { this.s.pieces.push(this.type === 'foam' ? { name: '', w: null, d: null, t: null, qty: 1, foamId: '' } : { name: '', w: null, h: null, qty: 1 }); MD.render(); },
      rowDel(el) { this.s.pieces.splice(+el.dataset.i, 1); MD.render(); },
      async save() {
        const r = R[this.type](this.s);
        const models = MD.store.models.slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        const cur = this.rec || {};
        const f = await MD.modal({
          title: t('calc.save'),
          body: `<div class="fields"><label class="fld full"><span class="l">${esc(t('notes.title'))}</span><input type="text" name="title" required value="${esc(cur.title || t('calc.' + this.type))}"></label>
            <label class="fld full"><span class="l">${esc(t('notes.model'))}</span><select name="modelId"><option value="">—</option>${models.map((m) => `<option value="${esc(m.id)}" ${m.id === cur.modelId ? 'selected' : ''}>${esc([m.code, m.name].filter(Boolean).join(' · '))}</option>`).join('')}</select></label></div>`,
          actions: [{ label: t('ui.cancel'), kind: 'ghost', value: null }, { label: t('ui.save'), kind: 'pri', submit: true }]
        });
        if (!f) return;
        const rec = Object.assign({}, cur, { id: cur.id || MD.uid(), type: this.type, title: f.title.trim(), modelId: f.modelId, inputs: MD.clone(this.s), summary: r.summary || '', created: cur.created || Date.now() });
        await MD.store.saveCalc(rec);
        this.rec = rec;
        MD.toast(t('calc.savedOk'));
        history.replaceState(null, '', `#/calc/${this.type}/${rec.id}`);
        MD.params = { type: this.type, id: rec.id };
        MD.render();
      },
      async del() {
        if (!(await MD.confirm(t('calc.delAsk'), { danger: true, ok: t('ui.delete') }))) return;
        await MD.store.deleteCalc(this.rec.id);
        this.rec = null;
        this.fresh = true;
        MD.go('#/calc');
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
