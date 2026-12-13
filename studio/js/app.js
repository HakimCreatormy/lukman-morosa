/* =========================================================================
   Morosa Designer: app.js (start-up)
   Order: preferences → storage + migrations → load data → first-run
   catalog import → routes → render → offline service worker.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD;
  const t = (k, v) => MD.t(k, v);
  MD.state = {};

  MD.renderNav = () => {
    const items = [['', 'home', 'nav.home', '#/'], ['models', 'sofa', 'nav.models', '#/models'], ['notes', 'note', 'nav.notes', '#/notes'], ['calc', 'calc', 'nav.calc', '#/calc'], ['more', 'more', 'nav.more', '#/more']];
    MD.$('#nav').innerHTML = items.map(([k, i, l, h]) => `<a href="${h}" data-nav="${k}">${MD.icon(i)}<span>${MD.esc(t(l))}</span></a>`).join('');
    MD.$('#back').innerHTML = MD.icon('back');
    MD.$('#back').setAttribute('aria-label', t('ui.back'));
  };

  function routes() {
    const V = MD.views;
    MD.route('#/', V.home);
    MD.route('#/models', V.library);
    MD.route('#/m/:id', V.model);
    MD.route('#/compare', V.compare);
    MD.route('#/compare/:a', V.compare);
    MD.route('#/compare/:a/:b', V.compare);
    MD.route('#/notes', V.notes);
    MD.route('#/n/new', V.noteEdit);
    MD.route('#/n/:id/edit', V.noteEdit);
    MD.route('#/n/:id', V.note);
    MD.route('#/calc', V.calcs);
    MD.route('#/calc/:type', V.calc);
    MD.route('#/calc/:type/:id', V.calc);
    MD.route('#/standards', V.standards);
    MD.route('#/more', V.more);
    MD.route('#/whatsnew', V.whatsnew);
  }

  async function firstRunImport() {
    try {
      let data = await MD.catalog.readLocal();
      if (!data.sofas.length) { const seed = await MD.catalog.readSeed(); if (seed && seed.sofas) data = seed; }
      if (!data.sofas || !data.sofas.length) return;
      const r = await MD.catalog.importData(data);
      if (r.models || r.materials) MD.toast(t('set.catalogDone', { m: r.models, k: r.materials }));
    } catch (e) { console.warn('catalog import skipped', e); }
  }

  async function boot() {
    MD.i18n.use(MD.prefs.get('lang', 'ms'));
    MD.applyTheme();
    MD.applyText();
    if (G.matchMedia) G.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', MD.applyTheme);
    MD.renderNav();
    MD.$('#lists').innerHTML = MD.ui.datalists();
    let mig;
    try {
      await MD.db.open();
      mig = await MD.db.migrate();
    } catch (e) {
      console.error(e);
      MD.$('#view').innerHTML = `<div class="empty">${MD.icon('alert')}<h3>${MD.esc(t('db.fail'))}</h3><p>${MD.esc(e.message || e)}</p></div>`;
      return;
    }
    if (mig.newer) MD.state.newer = mig.newer;
    await MD.store.load();
    if (mig.migrated) MD.toast(t('db.migrated', { a: mig.migrated.from, b: mig.migrated.to }));
    if (mig.fresh && !MD.store.models.length) await firstRunImport();
    routes();
    MD.initRouter();
    await MD.render();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch((e) => console.warn('offline cache unavailable', e));
    }
  }
  boot();
})(window);
