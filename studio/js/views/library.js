/* =========================================================================
   Morosa Designer: Model Library (B), list
   Search, filter by status / category, sort, pick two to compare.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc;
  const st = { q: '', status: 'all', cat: '', sort: 'updated', pick: false, picked: [] };

  function filtered() {
    const q = st.q.trim().toLowerCase();
    let list = MD.store.models.filter((m) => (st.status === 'all' || m.status === st.status) && (!st.cat || m.category === st.cat));
    if (q) list = list.filter((m) => [m.name, m.code, m.category, m.collection, m.brief, m.cover && m.cover.ref, m.frame && m.frame.primary].join(' ').toLowerCase().includes(q));
    const by = { updated: (a, b) => (b.updated || 0) - (a.updated || 0), name: (a, b) => (a.name || '').localeCompare(b.name || ''), code: (a, b) => (a.code || '').localeCompare(b.code || '', undefined, { numeric: true }), created: (a, b) => (b.created || 0) - (a.created || 0) };
    return list.sort(by[st.sort] || by.updated);
  }
  function grid() {
    const list = filtered();
    if (!MD.store.models.length) return MD.ui.empty('sofa', t('lib.empty'), t('lib.emptyText'), `<button class="btn pri" data-act="newModel">${MD.icon('plus')}${esc(t('home.newModel'))}</button>`);
    if (!list.length) return `<p class="dim">${esc(t('lib.noMatch'))}</p>`;
    return `<div class="grid">${list.map((m) => MD.ui.modelCard(m, { pick: st.pick, picked: st.picked.includes(m.id) })).join('')}</div>`;
  }
  function refreshGrid() { const g = MD.$('#libGrid'); if (g) { g.innerHTML = grid(); MD.hydrate(g); } }

  MD.views.library = {
    render(p) {
      if (p.status && (p.status === 'all' || D.statuses.includes(p.status))) st.status = p.status;
      const M = MD.store.models;
      const cats = [...new Set(MD.store.standards.categories.concat(M.map((m) => m.category).filter(Boolean)))];
      const html = `
        <div class="toolbar">
          <input type="search" data-f="q" value="${esc(st.q)}" placeholder="${esc(t('lib.search'))}" aria-label="${esc(t('lib.search'))}">
          <select data-f="cat" aria-label="${esc(t('f.category'))}"><option value="">${esc(t('lib.allCats'))}</option>${cats.map((c) => `<option ${c === st.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          <select data-f="sort" aria-label="${esc(t('lib.sort'))}">${['updated', 'created', 'name', 'code'].map((s) => `<option value="${s}" ${s === st.sort ? 'selected' : ''}>${esc(t('lib.sort.' + s))}</option>`).join('')}</select>
        </div>
        <div class="chips">${['all'].concat(D.statuses).map((s) => `<button class="fchip ${st.status === s ? 'on' : ''}" data-act="libStatus" data-s="${s}">${esc(s === 'all' ? t('lib.all') : t('status.' + s))} <span class="cnt">${s === 'all' ? M.length : M.filter((m) => m.status === s).length}</span></button>`).join('')}</div>
        ${st.pick ? `<div class="banner">${MD.icon('compare')}<span class="grow">${esc(t('lib.pickTwo', { n: st.picked.length }))}</span><button class="btn sm" data-act="libPick">${esc(t('ui.cancel'))}</button></div>` : ''}
        <div id="libGrid">${grid()}</div>`;
      return {
        title: t('nav.models'), nav: 'models', html,
        actions: `<button class="ibtn ${st.pick ? 'on' : ''}" data-act="libPick" aria-label="${esc(t('lib.compare'))}" title="${esc(t('lib.compare'))}">${MD.icon('compare')}</button>
          <button class="ibtn" data-act="newModel" aria-label="${esc(t('home.newModel'))}" title="${esc(t('home.newModel'))}">${MD.icon('plus')}</button>`
      };
    },
    oninput(el) { if (el.dataset.f) { st[el.dataset.f] = el.value; refreshGrid(); } },
    onchange(el) { if (el.dataset.f) { st[el.dataset.f] = el.value; refreshGrid(); } },
    acts: {
      libStatus(el) { st.status = el.dataset.s; history.replaceState(null, '', '#/models?status=' + st.status); MD.render(); },
      libPick() { st.pick = !st.pick; st.picked = []; MD.render(); },
      pick(el) {
        const id = el.dataset.id;
        st.picked = st.picked.includes(id) ? st.picked.filter((x) => x !== id) : st.picked.concat(id).slice(-2);
        if (st.picked.length === 2) { const [a, b] = st.picked; st.pick = false; st.picked = []; MD.go(`#/compare/${a}/${b}`); return; }
        MD.render();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
