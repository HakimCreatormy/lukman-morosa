/* =========================================================================
   Morosa Designer: More / Settings
   My Standards link, language, theme, text size, backup / import,
   CSV export, import from the catalog app, storage info, What's new.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc;
  const seg = (name, cur, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-act="pref" data-p="${name}" data-v="${esc(v)}" class="${String(cur) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;

  /* ---------- CSV ---------- */
  const allFields = () => D.spec.flatMap((s) => s.fields);
  function modelsCsv() {
    const std = MD.store.standards;
    const fields = allFields();
    const head = fields.map((f) => t('f.' + f.k) + (f.unit ? ` (${f.unit})` : '')).concat(['Rev', t('model.updated'), t('cmp.cushions'), t('cmp.foamVol') + ' (m³)', t('cmp.foamKg') + ' (kg)', t('cmp.costTotal') + ' (RM)', t('cmp.target') + ' (RM)']);
    const rows = MD.store.models.map((m) => {
      const f = MD.engine.modelFoam(m, std.foams), c = MD.engine.costSummary(m.cost, std);
      return fields.map((x) => { const v = MD.get(m, x.k); return x.k === 'status' ? t('status.' + v) : v == null ? '' : v; })
        .concat([m.rev || 0, new Date(m.updated).toISOString().slice(0, 16).replace('T', ' '), m.cushions.length, +f.vol.toFixed(4), +f.kg.toFixed(2), +c.total.toFixed(2), c.target == null ? '' : +c.target.toFixed(2)]);
    });
    return MD.csv([head].concat(rows));
  }
  function costCsv() {
    const std = MD.store.standards;
    const rows = [[t('f.code'), t('f.name'), t('cost.group'), t('cost.item'), t('cost.qty'), t('cost.unit'), t('cost.unitCost') + ' (RM)', t('cost.wastePct'), 'RM']];
    MD.store.models.forEach((m) => (m.cost.lines || []).forEach((L) => {
      const r = MD.engine.lineTotal(L, std);
      rows.push([m.code, m.name, t('group.' + (L.group || 'other')), L.item, L.qty, L.unit, L.unitCost, r.wastePct, +r.total.toFixed(2)]);
    }));
    return MD.csv(rows);
  }
  function notesCsv() {
    const rows = [[t('notes.title'), t('notes.cat'), t('notes.tags'), t('notes.model'), t('notes.pinned'), t('model.updated'), t('notes.body')]];
    MD.store.notes.forEach((n) => { const m = MD.store.model(n.modelId); rows.push([n.title, t('notecat.' + (n.cat || 'other')), n.tags, m ? m.code || m.name : '', n.pinned ? '✓' : '', new Date(n.updated).toISOString().slice(0, 10), n.body]); });
    return MD.csv(rows);
  }

  MD.views.more = {
    async render() {
      const lang = MD.i18n.lang, theme = MD.prefs.get('theme', 'auto'), text = MD.prefs.get('text', 100), bd = MD.prefs.get('backupDays', 14);
      const last = MD.prefs.get('lastBackup', 0);
      let persisted = null, usage = null;
      try { if (navigator.storage) { persisted = navigator.storage.persisted ? await navigator.storage.persisted() : null; usage = navigator.storage.estimate ? await navigator.storage.estimate() : null; } } catch (e) { /* not supported */ }
      const mediaN = await MD.db.count('media');
      const html = `
        <div class="menu">
          <a href="#/standards">${MD.icon('ruler')}<span class="grow">${esc(t('nav.standards'))}<small>${esc(t('set.stdDesc'))}</small></span>${MD.icon('chev')}</a>
          <a href="#/whatsnew">${MD.icon('spark')}<span class="grow">${esc(t('set.whatsnew'))}<small>v${MD.APP_VERSION}</small></span>${MD.icon('chev')}</a>
        </div>

        <section class="card sec">${MD.ui.secHead('globe', t('set.display'))}<div class="sec-b stack">
          <div><div class="dim small" style="margin-bottom:.4rem">${esc(t('set.language'))}</div>${seg('lang', lang, MD.i18n.list().map((l) => [l.code, l.name]))}</div>
          <div><div class="dim small" style="margin-bottom:.4rem">${esc(t('set.theme'))}</div>${seg('theme', theme, [['light', t('set.light')], ['dark', t('set.dark')], ['auto', t('set.auto')]])}</div>
          <div><div class="dim small" style="margin-bottom:.4rem">${esc(t('set.textSize'))}</div>
            <div class="row"><button class="btn" data-act="textSize" data-d="-10" aria-label="−">A−</button><b class="num" style="min-width:4rem;text-align:center">${text}%</b><button class="btn" data-act="textSize" data-d="10" aria-label="+">A+</button></div></div>
        </div></section>

        <section class="card sec">${MD.ui.secHead('shield', t('set.data'))}<div class="sec-b stack">
          <p class="dim small">${esc(t('set.dataText'))}</p>
          <div class="row"><button class="btn pri" data-act="exportAll">${MD.icon('download')}${esc(t('set.export'))}</button><button class="btn" data-act="importAll">${MD.icon('upload')}${esc(t('set.import'))}</button></div>
          <p class="small">${esc(t('set.lastBackup'))}: <b>${last ? esc(MD.fmtDateTime(last)) : esc(t('set.never'))}</b></p>
          <div><div class="dim small" style="margin-bottom:.4rem">${esc(t('set.remind'))}</div>${seg('backupDays', bd, [[7, t('set.days', { n: 7 })], [14, t('set.days', { n: 14 })], [30, t('set.days', { n: 30 })], [0, t('set.off')]])}</div>
          <div><div class="dim small" style="margin-bottom:.4rem">CSV</div><div class="row">
            <button class="btn" data-act="csv" data-k="models">${MD.icon('file')}${esc(t('set.csvModels'))}</button>
            <button class="btn" data-act="csv" data-k="cost">${MD.icon('file')}${esc(t('set.csvCost'))}</button>
            <button class="btn" data-act="csv" data-k="notes">${MD.icon('file')}${esc(t('set.csvNotes'))}</button></div></div>
          <div><div class="dim small" style="margin-bottom:.4rem">${esc(t('set.catalog'))}</div><button class="btn" data-act="catalogImport">${MD.icon('link')}${esc(t('set.catalogBtn'))}</button></div>
        </div></section>

        <section class="card sec">${MD.ui.secHead('info', t('set.about'))}<div class="sec-b">
          <dl class="dl">
            <div><dt>${esc(t('set.version'))}</dt><dd>v${MD.APP_VERSION}</dd></div>
            <div><dt>${esc(t('set.schema'))}</dt><dd>${MD.SCHEMA_VERSION}</dd></div>
            <div><dt>${esc(t('nav.models'))}</dt><dd>${MD.store.models.length}</dd></div>
            <div><dt>${esc(t('nav.notes'))}</dt><dd>${MD.store.notes.length}</dd></div>
            <div><dt>${esc(t('set.media'))}</dt><dd>${mediaN}</dd></div>
            <div><dt>${esc(t('set.storage'))}</dt><dd>${usage && usage.usage != null ? (usage.usage / 1048576).toFixed(1) + ' MB' : '—'}</dd></div>
            <div class="full"><dt>${esc(t('set.persist'))}</dt><dd>${persisted === true ? esc(t('set.persistYes')) : persisted === false ? esc(t('set.persistNo')) : '—'}</dd></div>
          </dl></div></section>`;
      return { title: t('nav.more'), nav: 'more', html };
    },
    acts: {
      pref(el) {
        const p = el.dataset.p, v = el.dataset.v;
        if (p === 'lang') { MD.i18n.use(v); MD.renderNav(); }
        if (p === 'theme') { MD.prefs.set('theme', v); MD.applyTheme(); }
        if (p === 'backupDays') MD.prefs.set('backupDays', +v);
        MD.render();
      },
      textSize(el) {
        const v = Math.max(90, Math.min(150, MD.prefs.get('text', 100) + +el.dataset.d));
        MD.prefs.set('text', v);
        MD.applyText();
        MD.render();
      },
      async exportAll() { await MD.backup.download(); MD.toast(t('set.exported')); MD.render(); },
      async importAll() {
        const file = await MD.pickFile('application/json,.json');
        if (!file) return;
        let parsed;
        try { parsed = MD.backup.parse(await file.text()); } catch (e) { MD.toast(e.message, 'err'); return; }
        if (parsed.catalog) return importCatalog(parsed.catalog);
        const d = parsed.backup;
        const hasData = MD.store.models.length || MD.store.notes.length || MD.store.calcs.length;
        const ok = await MD.confirm(t('set.importAsk', { m: d.stores.models.length, n: d.stores.notes.length, p: d.stores.media.length, date: MD.fmtDateTime(Date.parse(d.exportedAt)) }) + (hasData ? ' ' + t('set.importSafety') : ''), { ok: t('set.import') });
        if (!ok) return;
        if (hasData) await MD.backup.download();
        try {
          const r = await MD.backup.restore(d);
          MD.i18n.use(MD.prefs.get('lang', MD.i18n.lang));
          MD.applyTheme();
          MD.applyText();
          MD.renderNav();
          MD.toast(t('set.imported', { m: r.models, n: r.notes }));
          MD.go('#/');
        } catch (e) { MD.toast(t('set.importFail') + ' ' + e.message, 'err'); }
      },
      async csv(el) {
        const k = el.dataset.k;
        const text = k === 'models' ? modelsCsv() : k === 'cost' ? costCsv() : notesCsv();
        await MD.saveFile(text, `morosa-${k}-${MD.today()}.csv`, 'text/csv');
      },
      async catalogImport() {
        let data = await MD.catalog.readLocal();
        if (!data.sofas.length) { const seed = await MD.catalog.readSeed(); if (seed && seed.sofas && seed.sofas.length) data = seed; }
        if (!data.sofas.length) {
          if (await MD.confirm(t('set.catalogNone'), { ok: t('set.pickFile') })) MD.acts.importFromFile();
          return;
        }
        return importCatalog(data);
      }
    }
  };
  async function importCatalog(data) {
    const r = await MD.catalog.importData(data);
    MD.toast(r.models || r.materials ? t('set.catalogDone', { m: r.models, k: r.materials }) : t('set.catalogNothing'));
    MD.render();
  }
  MD.acts.importFromFile = () => MD.views.more.acts.importAll();

  MD.views.whatsnew = {
    render() {
      const html = D.changelog.map((c) => `<section class="card sec"><div class="sec-h"><h2>v${esc(c.v)}</h2><span class="dim small">${esc(MD.fmtDate(Date.parse(c.date)))}</span></div>
        <div class="sec-b"><ul class="changelog">${(c.items[MD.i18n.lang] || c.items.en || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></section>`).join('');
      return { title: t('set.whatsnew'), back: '#/more', nav: 'more', html };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
