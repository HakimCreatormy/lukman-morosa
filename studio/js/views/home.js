/* =========================================================================
   Morosa Designer: Dashboard (A)
   Models by status, in development, recently edited, quick add, pinned.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc;
  const byUpdated = (a, b) => (b.updated || 0) - (a.updated || 0);
  const COLORS = { concept: 'var(--s-concept)', prototype: 'var(--s-prototype)', approved: 'var(--s-approved)', discontinued: 'var(--s-discontinued)' };

  MD.views = MD.views || {};
  MD.views.home = {
    render() {
      const M = MD.store.models, N = MD.store.notes;
      const dev = M.filter((m) => m.status === 'concept' || m.status === 'prototype').sort(byUpdated).slice(0, 6);
      const recent = M.slice().sort(byUpdated).slice(0, 6);
      const pins = N.filter((n) => n.pinned).sort(byUpdated);
      const pinModels = M.filter((m) => m.pinned).sort(byUpdated);
      const days = MD.prefs.get('backupDays', 14);
      const last = MD.prefs.get('lastBackup', 0);
      const overdue = (M.length || N.length) && days > 0 && (!last || Date.now() - last > days * 864e5);
      const ago = last ? Math.floor((Date.now() - last) / 864e5) : null;
      const html = `
        ${MD.state.newer ? `<div class="banner err">${MD.icon('alert')}<span class="grow">${esc(t('db.newer'))}</span></div>` : ''}
        ${overdue ? `<div class="banner">${MD.icon('shield')}<span class="grow">${esc(last ? t('home.backupAgo', { d: ago }) : t('home.backupNever'))}</span>
          <button class="btn pri sm" data-act="backupNow">${MD.icon('download')}${esc(t('set.export'))}</button></div>` : ''}
        <div class="hero"><div><h1>Morosa Designer</h1><p class="dim">${esc(new Date().toLocaleDateString(MD.locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p></div>
          <a class="chip ver" href="#/whatsnew">v${MD.APP_VERSION}</a></div>
        <div class="quick">
          <button class="btn big pri" data-act="newModel">${MD.icon('sofa')}${esc(t('home.newModel'))}</button>
          <a class="btn big" href="#/n/new">${MD.icon('note')}${esc(t('home.newNote'))}</a>
          <a class="btn big" href="#/calc">${MD.icon('calc')}${esc(t('home.newCalc'))}</a>
        </div>
        <div class="tiles">${D.statuses.map((s) => `<a class="tile" style="--c:${COLORS[s]}" href="#/models?status=${s}"><b class="num">${M.filter((m) => m.status === s).length}</b><span>${esc(t('status.' + s))}</span></a>`).join('')}</div>

        <div class="h-sec"><h2>${esc(t('home.inDev'))}</h2><a href="#/models?status=prototype">${esc(t('ui.seeAll'))}</a></div>
        ${dev.length ? `<div class="grid">${dev.map((m) => MD.ui.modelCard(m)).join('')}</div>` : MD.ui.empty('sofa', t('home.noDev'), t('home.noDevText'), `<button class="btn pri" data-act="newModel">${MD.icon('plus')}${esc(t('home.newModel'))}</button>`)}

        <div class="h-sec"><h2>${esc(t('home.recent'))}</h2><a href="#/models">${esc(t('ui.seeAll'))}</a></div>
        ${recent.length ? `<div class="list">${recent.map(MD.ui.modelRow).join('')}</div>` : `<p class="dim">${esc(t('home.noModels'))}</p>`}

        <div class="h-sec"><h2>${esc(t('home.pinned'))}</h2><a href="#/notes">${esc(t('nav.notes'))}</a></div>
        ${pins.length || pinModels.length ? `<div class="list">${pinModels.map(MD.ui.modelRow).join('')}${pins.map(MD.ui.noteRow).join('')}</div>` : `<p class="dim">${esc(t('home.noPins'))}</p>`}
      `;
      return { title: t('nav.home'), html, nav: '' };
    }
  };

  /* Quick-add: new model (used from Dashboard and Library). */
  MD.acts.newModel = async () => {
    const std = MD.store.standards;
    const r = await MD.modal({
      title: t('model.new'),
      body: `<div class="fields">
        <label class="fld full"><span class="l">${esc(t('f.name'))}</span><input type="text" name="name" required autocomplete="off"></label>
        <label class="fld"><span class="l">${esc(t('f.code'))}</span><input type="text" name="code" autocomplete="off"></label>
        <label class="fld"><span class="l">${esc(t('f.category'))}</span><select name="category"><option value="">—</option>${std.categories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>
        <label class="fld"><span class="l">${esc(t('f.status'))}</span><select name="status">${D.statuses.map((s) => `<option value="${s}">${esc(t('status.' + s))}</option>`).join('')}</select></label>
        <label class="chk full"><input type="checkbox" name="fill" checked>${esc(t('model.fillStd'))}</label></div>`,
      actions: [{ label: t('ui.cancel'), kind: 'ghost', value: null }, { label: t('ui.create'), kind: 'pri', submit: true }]
    });
    if (!r) return;
    const m = MD.engine.newModel({ name: r.name.trim(), code: r.code.trim(), category: r.category, status: r.status });
    const mine = std.dims[r.category];
    if (r.fill && mine) Object.keys(mine).forEach((k) => { if (MD.num(mine[k]) != null) m.dims[k] = MD.num(mine[k]); });
    await MD.store.saveModel(m);
    MD.go('#/m/' + m.id);
  };
  MD.acts.backupNow = async () => { await MD.backup.download(); MD.toast(t('set.exported')); MD.render(); };
})(typeof window !== 'undefined' ? window : globalThis);
