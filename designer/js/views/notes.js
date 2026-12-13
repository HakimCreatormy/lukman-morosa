/* =========================================================================
   Morosa Designer: Knowledge notes
   Your design knowledge: lessons, supplier facts, references, ideas.
   Category, tags, link to a model, pin to Dashboard, photos & sketches.
   Body supports: "# heading", "- bullet", **bold**.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc;
  const st = { q: '', cat: 'all' };

  MD.mdLite = (s) => {
    let out = '', list = false;
    for (const l of esc(s || '').split('\n')) {
      const b = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^\s*[-*] /.test(l)) { if (!list) { out += '<ul>'; list = true; } out += '<li>' + b.replace(/^\s*[-*] /, '') + '</li>'; continue; }
      if (list) { out += '</ul>'; list = false; }
      out += /^#{1,3} /.test(l) ? '<h3>' + b.replace(/^#{1,3} /, '') + '</h3>' : b + '\n';
    }
    return out + (list ? '</ul>' : '');
  };

  function listHtml() {
    const q = st.q.trim().toLowerCase();
    const ns = MD.store.notes
      .filter((n) => (st.cat === 'all' || n.cat === st.cat) && (!q || [n.title, n.body, n.tags].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updated || 0) - (a.updated || 0));
    if (!MD.store.notes.length) return MD.ui.empty('book', t('notes.empty'), t('notes.emptyText'), `<a class="btn pri" href="#/n/new">${MD.icon('plus')}${esc(t('home.newNote'))}</a>`);
    return ns.length ? `<div class="list">${ns.map(MD.ui.noteRow).join('')}</div>` : `<p class="dim">${esc(t('lib.noMatch'))}</p>`;
  }

  MD.views.notes = {
    render() {
      const N = MD.store.notes;
      const html = `<div class="toolbar"><input type="search" data-f="q" value="${esc(st.q)}" placeholder="${esc(t('notes.search'))}" aria-label="${esc(t('notes.search'))}"></div>
        <div class="chips">${['all'].concat(D.noteCats).map((c) => `<button class="fchip ${st.cat === c ? 'on' : ''}" data-act="cat" data-c="${c}">${esc(c === 'all' ? t('lib.all') : t('notecat.' + c))}${c === 'all' ? '' : ` <span class="cnt">${N.filter((n) => n.cat === c).length}</span>`}</button>`).join('')}</div>
        <div id="noteList">${listHtml()}</div>`;
      return { title: t('nav.notes'), nav: 'notes', html, actions: `<a class="ibtn" href="#/n/new" aria-label="${esc(t('home.newNote'))}">${MD.icon('plus')}</a>` };
    },
    oninput(el) { if (el.dataset.f) { st.q = el.value; MD.$('#noteList').innerHTML = listHtml(); } },
    acts: { cat(el) { st.cat = el.dataset.c; MD.render(); } }
  };

  MD.views.note = {
    async render(p) {
      const n = MD.store.note(p.id);
      if (!n) return { title: t('ui.notFound'), back: '#/notes', nav: 'notes', html: MD.ui.empty('alert', t('ui.notFound'), '') };
      const media = await MD.db.byOwner(n.id);
      const model = n.modelId ? MD.store.model(n.modelId) : null;
      const tags = String(n.tags || '').split(',').map((s) => s.trim()).filter(Boolean);
      const html = `<article class="card pad stack">
          <div class="row"><span class="chip">${esc(t('notecat.' + (n.cat || 'other')))}</span>${tags.map((x) => `<span class="chip">#${esc(x)}</span>`).join('')}${n.pinned ? `<span class="chip">${MD.icon('pin')}${esc(t('notes.pinned'))}</span>` : ''}</div>
          <h1>${esc(n.title || t('ui.untitled'))}</h1>
          ${model ? `<a class="card li" href="#/m/${esc(model.id)}"><div class="th">${MD.ui.thumb(model)}</div><div class="grow"><div class="t">${esc(model.name)}</div><div class="s">${esc(model.code || '')}</div></div>${MD.icon('chev')}</a>` : ''}
          <div class="note-body">${MD.mdLite(n.body)}</div>
          <p class="dim small">${esc(t('model.updated'))} ${esc(MD.fmtDateTime(n.updated))}</p></article>
        <section class="card sec">${MD.ui.secHead('image', t('sec.media'))}<div class="sec-b">${MD.ui.mediaBlock(n.id, media)}</div></section>`;
      return {
        title: n.title || t('ui.untitled'), back: '#/notes', nav: 'notes', html,
        actions: `<button class="ibtn ${n.pinned ? 'on' : ''}" data-act="pin" aria-label="${esc(t('model.pin'))}">${MD.icon('pin')}</button>
          <a class="ibtn" href="#/n/${esc(n.id)}/edit" aria-label="${esc(t('ui.edit'))}">${MD.icon('edit')}</a>
          <button class="ibtn" data-act="printPage" aria-label="${esc(t('model.print'))}">${MD.icon('print')}</button>
          <button class="ibtn" data-act="del" aria-label="${esc(t('ui.delete'))}">${MD.icon('trash')}</button>`
      };
    },
    acts: {
      async pin() { const n = MD.store.note(MD.params.id); n.pinned = !n.pinned; await MD.store.saveNote(n); MD.render(); },
      printPage() { G.print(); },
      async del() {
        const n = MD.store.note(MD.params.id);
        if (!(await MD.confirm(t('notes.delAsk', { name: n.title }), { danger: true, ok: t('ui.delete') }))) return;
        await MD.store.deleteNote(n.id);
        MD.go('#/notes');
      }
    }
  };

  MD.views.noteEdit = {
    draft: null,
    render(p) {
      const isNew = !p.id || p.id === 'new';
      const n = isNew ? { id: MD.uid(), title: '', cat: 'lesson', tags: '', body: '', modelId: p.model || '', pinned: false, created: Date.now() } : MD.clone(MD.store.note(p.id));
      if (!n) return { title: t('ui.notFound'), back: '#/notes', html: '' };
      this.draft = n;
      this.isNew = isNew;
      const models = MD.store.models.slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      const html = `<form class="card pad stack" data-noteform novalidate>
          <label class="fld"><span class="l">${esc(t('notes.title'))}</span><input type="text" data-k="title" value="${esc(n.title)}" required></label>
          <div class="fields">
            <label class="fld"><span class="l">${esc(t('notes.cat'))}</span><select data-k="cat">${D.noteCats.map((c) => `<option value="${c}" ${c === n.cat ? 'selected' : ''}>${esc(t('notecat.' + c))}</option>`).join('')}</select></label>
            <label class="fld"><span class="l">${esc(t('notes.tags'))}</span><input type="text" data-k="tags" value="${esc(n.tags)}" placeholder="${esc(t('notes.tagsPh'))}"></label>
            <label class="fld"><span class="l">${esc(t('notes.model'))}</span><select data-k="modelId"><option value="">—</option>${models.map((m) => `<option value="${esc(m.id)}" ${m.id === n.modelId ? 'selected' : ''}>${esc([m.code, m.name].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>
          </div>
          <label class="chk"><input type="checkbox" data-k="pinned" ${n.pinned ? 'checked' : ''}>${esc(t('notes.pin'))}</label>
          <label class="fld"><span class="l">${esc(t('notes.body'))}</span><textarea data-k="body" rows="14" placeholder="${esc(t('notes.bodyPh'))}">${esc(n.body)}</textarea></label>
          <div class="editbar"><a class="btn ghost" href="${isNew ? '#/notes' : '#/n/' + esc(n.id)}">${esc(t('ui.cancel'))}</a><button class="btn pri" type="submit">${MD.icon('check')}${esc(t('ui.save'))}</button></div>
        </form>`;
      return { title: isNew ? t('home.newNote') : t('ui.edit'), back: isNew ? '#/notes' : '#/n/' + n.id, nav: 'notes', html };
    },
    mount(root) {
      const form = MD.$('[data-noteform]', root);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!String(this.draft.title).trim()) { MD.$('[data-k=title]', form).focus(); return; }
        this.draft.title = this.draft.title.trim();
        await MD.store.saveNote(this.draft);
        MD.dirty = false;
        MD.toast(t('notes.saved'));
        MD.go('#/n/' + this.draft.id);
      });
      if (this.isNew) MD.$('[data-k=title]', form).focus();
    },
    oninput(el) { if (MD.ui.bind(el, this.draft)) MD.dirty = true; },
    onchange(el) { if (MD.ui.bind(el, this.draft)) MD.dirty = true; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
