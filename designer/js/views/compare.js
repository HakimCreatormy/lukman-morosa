/* =========================================================================
   Morosa Designer: Compare two models side by side (B)
   Profile overlay, every spec field, derived figures (foam, cost),
   numeric deltas, "differences only" filter. Printable.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc, fmt = MD.fmt;
  let onlyDiff = false;

  function derived(m, media) {
    const std = MD.store.standards;
    const f = MD.engine.modelFoam(m, std.foams);
    const c = MD.engine.costSummary(m.cost, std);
    return {
      complete: MD.engine.completeness(m, media).pct,
      cushions: m.cushions.length,
      foamVol: f.vol || null,
      foamKg: f.kg || null,
      costTotal: c.total || null,
      target: c.target,
      price: c.price,
      margin: c.actualMargin,
      rev: m.rev || 0
    };
  }
  const DER = [['complete', '%', 0], ['cushions', '', 0], ['foamVol', 'm³', 4], ['foamKg', 'kg', 2], ['costTotal', 'RM', 2], ['target', 'RM', 2], ['price', 'RM', 2], ['margin', '%', 1], ['rev', '', 0]];

  MD.views.compare = {
    async render(p) {
      const list = MD.store.models.slice().sort((x, y) => (x.code || x.name || '').localeCompare(y.code || y.name || '', undefined, { numeric: true }));
      const a = MD.store.model(p.a), b = MD.store.model(p.b);
      const sel = (side, cur) => `<label class="fld ${side}"><span class="l">${side.toUpperCase()}</span><select data-cmp="${side}"><option value="">${esc(t('cmp.pick'))}</option>${list.map((m) => `<option value="${esc(m.id)}" ${cur && cur.id === m.id ? 'selected' : ''}>${esc([m.code, m.name].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>`;
      let html = `<div class="cmp-pick">${sel('a', a)}${sel('b', b)}</div>`;
      if (!a || !b) {
        html += `<div style="margin-top:1rem">${MD.ui.empty('compare', t('cmp.pickTwo'), list.length < 2 ? t('cmp.needTwo') : '')}</div>`;
        return { title: t('cmp.title'), back: a ? '#/m/' + a.id : '#/models', nav: 'models', html };
      }
      const ma = (await MD.db.byOwner(a.id)).length, mb = (await MD.db.byOwner(b.id)).length;
      const da = derived(a, ma), db = derived(b, mb);
      const overlay = MD.draw.overlay(a.dims, b.dims, a.code || a.name, b.code || b.name);
      const rows = [];
      const cell = (v) => (v === '' || v == null ? '<span class="dim">—</span>' : esc(v));
      const delta = (x, y, unit, dec) => {
        const nx = MD.num(x), ny = MD.num(y);
        if (nx == null || ny == null || nx === ny) return '';
        const dd = ny - nx;
        return `<span class="delta ${dd > 0 ? 'up' : 'down'}">${dd > 0 ? '+' : ''}${fmt(dd, dec == null ? 2 : dec)}${unit ? ' ' + esc(unit) : ''}</span>`;
      };
      for (const sec of D.spec) {
        const group = [];
        for (const f of sec.fields) {
          const x = MD.get(a, f.k), y = MD.get(b, f.k);
          const sx = MD.ui.show(f, x), sy = MD.ui.show(f, y);
          const diff = sx !== sy;
          if (onlyDiff && !diff) continue;
          group.push(`<tr class="${diff ? 'diff' : ''}"><td>${esc(t('f.' + f.k))}</td><td>${cell(sx)}</td><td>${cell(sy)}</td><td class="n">${f.type === 'num' ? delta(x, y, f.unit) : ''}</td></tr>`);
        }
        if (group.length) rows.push(`<tr class="grp"><td colspan="4">${esc(t('sec.' + sec.id))}</td></tr>` + group.join(''));
      }
      const dr = DER.filter(([k]) => !onlyDiff || da[k] !== db[k]).map(([k, u, dec]) => {
        const sx = da[k] == null ? '' : (u === 'RM' ? 'RM ' + MD.fmt2(da[k]) : fmt(da[k], dec) + (u && u !== 'RM' ? ' ' + u : ''));
        const sy = db[k] == null ? '' : (u === 'RM' ? 'RM ' + MD.fmt2(db[k]) : fmt(db[k], dec) + (u && u !== 'RM' ? ' ' + u : ''));
        return `<tr class="${sx !== sy ? 'diff' : ''}"><td>${esc(t('cmp.' + k))}</td><td>${cell(sx)}</td><td>${cell(sy)}</td><td class="n">${delta(da[k], db[k], u, dec)}</td></tr>`;
      });
      if (dr.length) rows.unshift(`<tr class="grp"><td colspan="4">${esc(t('cmp.derived'))}</td></tr>` + dr.join(''));
      html += `
        <div class="row" style="margin:.9rem 0">
          <button class="btn sm" data-act="swap">${MD.icon('swap')}${esc(t('cmp.swap'))}</button>
          <label class="chk"><input type="checkbox" data-only ${onlyDiff ? 'checked' : ''}>${esc(t('cmp.onlyDiff'))}</label>
          <span class="grow"></span>
          <a class="btn sm" href="#/m/${esc(a.id)}">A</a><a class="btn sm" href="#/m/${esc(b.id)}">B</a>
        </div>
        ${overlay ? `<div class="card pad">${overlay}<p class="dim small">${esc(t('model.schematic'))}</p></div>` : ''}
        <div class="card pad" style="margin-top:1rem"><div class="tbl-wrap"><table class="cmp">
          <thead><tr><th>${esc(t('cmp.field'))}</th><th>A · ${esc(a.code || a.name)}</th><th>B · ${esc(b.code || b.name)}</th><th class="n">B − A</th></tr></thead>
          <tbody>${rows.join('') || `<tr><td colspan="4" class="dim">${esc(t('cmp.same'))}</td></tr>`}</tbody></table></div></div>`;
      return {
        title: t('cmp.title'), back: '#/m/' + a.id, nav: 'models', html,
        actions: `<button class="ibtn" data-act="printPage" aria-label="${esc(t('model.print'))}">${MD.icon('print')}</button>`
      };
    },
    onchange(el) {
      if (el.dataset.cmp) {
        const p = Object.assign({}, MD.params, { [el.dataset.cmp]: el.value });
        MD.go('#/compare/' + [p.a || '_', p.b || ''].join('/').replace(/\/$/, ''));
      }
      if (el.dataset.only != null) { onlyDiff = el.checked; MD.render(); }
    },
    acts: {
      swap() { MD.go(`#/compare/${MD.params.b}/${MD.params.a}`); },
      printPage() { G.print(); }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
