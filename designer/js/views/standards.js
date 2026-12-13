/* =========================================================================
   Morosa Designer: My Standards
   Your numbers. Every default in the app comes from here and everything
   here is editable. Saved automatically as you type.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc, fmt = MD.fmt;
  let cat = null;
  const numIn = (attrs, v, unit, ph) => `<div class="inp"><input type="text" inputmode="decimal" ${attrs} data-type="num" value="${esc(v == null ? '' : v)}" placeholder="${esc(ph == null ? '' : ph)}">${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</div>`;
  const lab = (s, x, hint, cls) => `<label class="fld ${cls || ''}"><span class="l">${esc(s)}</span>${x}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>`;
  const save = MD.debounce(async () => {
    await MD.store.saveStandards();
    const s = MD.$('#savedInd');
    if (s) { s.classList.add('on'); clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('on'), 1400); }
  }, 400);

  MD.views.standards = {
    render() {
      const s = MD.store.standards;
      if (!cat || !s.categories.includes(cat)) cat = s.categories[0] || '';
      const dimsSec = D.spec.find((x) => x.id === 'dims');
      const mine = s.dims[cat] || {};
      const html = `
        <p class="dim">${esc(t('std.intro'))} <span class="saved-ind" id="savedInd">✓ ${esc(t('std.saved'))}</span></p>

        <section class="card sec">${MD.ui.secHead('ruler', t('std.dims'))}<div class="sec-b">
          <p class="dim small">${esc(t('std.dimsText'))}</p>
          <label class="fld" style="max-width:22rem;margin-bottom:1rem"><span class="l">${esc(t('f.category'))}</span><select data-stdcat>${s.categories.map((c) => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
          <div class="fields">${dimsSec.fields.map((f) => {
            const r = D.typical[f.k];
            return lab(t('f.' + f.k), numIn(`data-dim="${f.k.slice(5)}"`, mine[f.k.slice(5)], f.unit), r ? t('ui.typical', { lo: r[0], hi: r[1], unit: f.unit }) : '');
          }).join('')}</div>
          <h3 style="margin:1.2rem 0 .6rem">${esc(t('std.tolerance'))}</h3>
          <div class="fields">${lab(t('std.tolCm'), numIn('data-k="tolerance.cm"', s.tolerance.cm, 'cm'))}${lab(t('std.tolDeg'), numIn('data-k="tolerance.deg"', s.tolerance.deg, '°'))}</div>
        </div></section>

        <section class="card sec">${MD.ui.secHead('money', t('std.costing'))}<div class="sec-b">
          <h3 style="margin-bottom:.6rem">${esc(t('std.wastage'))}</h3>
          <div class="fields">${D.costGroups.map((g) => lab(t('group.' + g), numIn(`data-k="wastage.${g}"`, s.wastage[g], '%'))).join('')}</div>
          <h3 style="margin:1.2rem 0 .6rem">${esc(t('std.margins'))}</h3>
          <div class="fields">${lab(t('cost.overheadPct'), numIn('data-k="margin.overhead"', s.margin.overhead, '%'), t('std.overheadHint'))}${lab(t('cost.marginPct'), numIn('data-k="margin.target"', s.margin.target, '%'), t('std.marginHint'))}</div>
          <h3 style="margin:1.2rem 0 .6rem">${esc(t('std.currency'))}</h3>
          <div class="fields">${lab(t('std.usdRate'), numIn('data-k="currency.usdRate"', s.currency.usdRate, 'RM'), t('std.usdHint'))}
            <label class="chk"><input type="checkbox" data-k="currency.showUsd" ${s.currency.showUsd ? 'checked' : ''}>${esc(t('std.showUsd'))}</label></div>
        </div></section>

        <section class="card sec">${MD.ui.secHead('cushion', t('std.foams'), `<button class="btn sm" data-act="foamEdit">${MD.icon('plus')}${esc(t('ui.add'))}</button>`)}<div class="sec-b">
          ${s.foams.length ? `<div class="tbl-wrap"><table><thead><tr><th>${esc(t('std.name'))}</th><th>${esc(t('std.type'))}</th><th class="n">kg/m³</th><th>${esc(t('std.hardness'))}</th><th class="n">RM</th><th></th></tr></thead><tbody>
            ${s.foams.map((f) => `<tr><td><b>${esc(f.name)}</b>${f.supplier ? `<div class="dim small">${esc(f.supplier)}</div>` : ''}</td><td class="small">${esc(f.type || '')}</td><td class="n">${fmt(f.density)}</td><td>${esc(f.hardness || '')}</td><td class="n">${f.price == null ? '—' : MD.fmt2(f.price) + ' /' + (f.basis === 'm3' ? 'm³' : 'kg')}</td>
              <td class="del"><button class="ibtn" data-act="foamEdit" data-id="${esc(f.id)}" aria-label="${esc(t('ui.edit'))}">${MD.icon('edit')}</button></td></tr>`).join('')}</tbody></table></div>`
          : `<p class="dim">${esc(t('std.noFoams'))}</p>`}
        </div></section>

        <section class="card sec">${MD.ui.secHead('tag', t('std.materials'), `<button class="btn sm" data-act="matEdit">${MD.icon('plus')}${esc(t('ui.add'))}</button>`)}<div class="sec-b">
          ${s.materials.length ? `<div class="tbl-wrap"><table><thead><tr><th>${esc(t('std.name'))}</th><th>${esc(t('cost.group'))}</th><th class="n">RM / ${esc(t('cost.unit'))}</th><th></th></tr></thead><tbody>
            ${s.materials.map((x) => `<tr><td><b>${esc(x.name)}</b>${x.supplier || x.notes ? `<div class="dim small">${esc([x.supplier, x.notes].filter(Boolean).join(' · '))}</div>` : ''}</td><td>${esc(t('group.' + (x.group || 'other')))}</td><td class="n">${x.unitCost == null ? '—' : MD.fmt2(x.unitCost)} / ${esc(x.unit || '')}</td>
              <td class="del"><button class="ibtn" data-act="matEdit" data-id="${esc(x.id)}" aria-label="${esc(t('ui.edit'))}">${MD.icon('edit')}</button></td></tr>`).join('')}</tbody></table></div>`
          : `<p class="dim">${esc(t('std.noMaterials'))}</p>`}
        </div></section>

        <section class="card sec">${MD.ui.secHead('sofa', t('std.categories'))}<div class="sec-b">
          <div class="row">${s.categories.map((c, i) => `<span class="chip" style="font-size:.95rem;padding:.35rem .5rem .35rem .8rem">${esc(c)}<button class="ibtn" style="width:2rem;height:2rem" data-act="catDel" data-i="${i}" aria-label="${esc(t('ui.delete'))} ${esc(c)}">${MD.icon('close')}</button></span>`).join('')}</div>
          <div class="row" style="margin-top:.8rem"><input type="text" id="newCat" placeholder="${esc(t('std.newCat'))}" style="flex:1 1 14rem"><button class="btn" data-act="catAdd">${MD.icon('plus')}${esc(t('ui.add'))}</button></div>
        </div></section>`;
      return { title: t('nav.standards'), back: '#/more', nav: 'more', html };
    },
    oninput(el) {
      const s = MD.store.standards;
      if (el.dataset.dim) {
        if (!s.dims[cat]) s.dims[cat] = {};
        s.dims[cat][el.dataset.dim] = MD.num(el.value);
        save();
        return;
      }
      if (el.id === 'newCat') return;
      if (MD.ui.bind(el, s)) save();
    },
    onchange(el) {
      if (el.dataset.stdcat != null) { cat = el.value; MD.render(); return; }
      if (el.type === 'checkbox') this.oninput(el);
    },
    acts: {
      async foamEdit(el) {
        const s = MD.store.standards;
        const f = el.dataset.id ? s.foams.find((x) => x.id === el.dataset.id) : { id: MD.uid(), basis: 'kg' };
        const r = await MD.modal({
          title: t('std.foam'),
          body: `<div class="fields">
            <label class="fld full"><span class="l">${esc(t('std.name'))}</span><input type="text" name="name" required value="${esc(f.name || '')}" placeholder="HR 35-140"></label>
            <label class="fld"><span class="l">${esc(t('std.type'))}</span><input type="text" name="type" list="dl-foamTypes" value="${esc(f.type || '')}"></label>
            <label class="fld"><span class="l">${esc(t('cush.density'))}</span><div class="inp"><input type="text" inputmode="decimal" name="density" value="${esc(f.density == null ? '' : f.density)}"><span class="unit">kg/m³</span></div></label>
            <label class="fld"><span class="l">${esc(t('std.hardness'))}</span><input type="text" name="hardness" value="${esc(f.hardness || '')}" placeholder="ILD / N"></label>
            <label class="fld"><span class="l">${esc(t('std.price'))}</span><div class="inp"><input type="text" inputmode="decimal" name="price" value="${esc(f.price == null ? '' : f.price)}"><span class="unit">RM</span></div></label>
            <label class="fld"><span class="l">${esc(t('std.basis'))}</span><select name="basis"><option value="kg" ${f.basis !== 'm3' ? 'selected' : ''}>${esc(t('std.perKg'))}</option><option value="m3" ${f.basis === 'm3' ? 'selected' : ''}>${esc(t('std.perM3'))}</option></select></label>
            <label class="fld"><span class="l">${esc(t('std.supplier'))}</span><input type="text" name="supplier" value="${esc(f.supplier || '')}"></label>
            <label class="fld full"><span class="l">${esc(t('cost.notes'))}</span><textarea name="notes" rows="3">${esc(f.notes || '')}</textarea></label></div>`,
          actions: [el.dataset.id ? { label: t('ui.delete'), kind: 'danger', value: 'del' } : null, { label: t('ui.cancel'), kind: 'ghost', value: null }, { label: t('ui.save'), kind: 'pri', submit: true }].filter(Boolean)
        });
        if (!r) return;
        if (r === 'del') {
          if (!(await MD.confirm(t('std.delFoamAsk', { name: f.name }), { danger: true, ok: t('ui.delete') }))) return;
          s.foams = s.foams.filter((x) => x.id !== f.id);
        } else {
          Object.assign(f, { name: r.name.trim(), type: r.type, density: MD.num(r.density), hardness: r.hardness, price: MD.num(r.price), basis: r.basis, supplier: r.supplier, notes: r.notes });
          if (!el.dataset.id) s.foams.push(f);
        }
        await MD.store.saveStandards();
        MD.render();
      },
      async matEdit(el) {
        const s = MD.store.standards;
        const x = el.dataset.id ? s.materials.find((y) => y.id === el.dataset.id) : { id: MD.uid(), group: 'other' };
        const r = await MD.modal({
          title: t('std.material'),
          body: `<div class="fields">
            <label class="fld full"><span class="l">${esc(t('std.name'))}</span><input type="text" name="name" required value="${esc(x.name || '')}"></label>
            <label class="fld"><span class="l">${esc(t('cost.group'))}</span><select name="group">${D.costGroups.map((g) => `<option value="${g}" ${g === x.group ? 'selected' : ''}>${esc(t('group.' + g))}</option>`).join('')}</select></label>
            <label class="fld"><span class="l">${esc(t('cost.unit'))}</span><input type="text" name="unit" list="dl-units" value="${esc(x.unit || '')}"></label>
            <label class="fld"><span class="l">${esc(t('cost.unitCost'))}</span><div class="inp"><input type="text" inputmode="decimal" name="unitCost" value="${esc(x.unitCost == null ? '' : x.unitCost)}"><span class="unit">RM</span></div></label>
            <label class="fld"><span class="l">${esc(t('std.supplier'))}</span><input type="text" name="supplier" value="${esc(x.supplier || '')}"></label>
            <label class="fld full"><span class="l">${esc(t('cost.notes'))}</span><textarea name="notes" rows="3">${esc(x.notes || '')}</textarea></label></div>`,
          actions: [el.dataset.id ? { label: t('ui.delete'), kind: 'danger', value: 'del' } : null, { label: t('ui.cancel'), kind: 'ghost', value: null }, { label: t('ui.save'), kind: 'pri', submit: true }].filter(Boolean)
        });
        if (!r) return;
        if (r === 'del') {
          if (!(await MD.confirm(t('std.delMatAsk', { name: x.name }), { danger: true, ok: t('ui.delete') }))) return;
          s.materials = s.materials.filter((y) => y.id !== x.id);
        } else {
          Object.assign(x, { name: r.name.trim(), group: r.group, unit: r.unit, unitCost: MD.num(r.unitCost), supplier: r.supplier, notes: r.notes });
          if (!el.dataset.id) s.materials.push(x);
        }
        await MD.store.saveStandards();
        MD.render();
      },
      async catAdd() {
        const v = MD.$('#newCat').value.trim();
        const s = MD.store.standards;
        if (!v || s.categories.includes(v)) return;
        s.categories.push(v);
        cat = v;
        await MD.store.saveStandards();
        MD.render();
      },
      async catDel(el) {
        const s = MD.store.standards;
        const c = s.categories[+el.dataset.i];
        const used = MD.store.models.filter((m) => m.category === c).length;
        if (!(await MD.confirm(used ? t('std.delCatUsed', { c, n: used }) : t('std.delCatAsk', { c }), { danger: true, ok: t('ui.delete') }))) return;
        s.categories.splice(+el.dataset.i, 1);
        await MD.store.saveStandards();
        MD.render();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
