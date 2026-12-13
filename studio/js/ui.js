/* =========================================================================
   Morosa Designer: ui.js
   Shared building blocks: form fields from the spec schema, read-mode
   values, status chips, model cards, empty states, photo + sketch block
   (works for models and notes), datalists.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc;
  const ui = (MD.ui = {});

  ui.datalists = () => Object.entries(D.lists).map(([k, arr]) => `<datalist id="dl-${k}">${arr.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`).join('');

  ui.status = (s) => `<span class="chip st st-${esc(s)}">${esc(t('status.' + s))}</span>`;
  ui.empty = (icon, title, text, action) => `<div class="empty">${MD.icon(icon)}<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${action || ''}</div>`;
  ui.secHead = (icon, title, right) => `<div class="sec-h"><h2>${MD.icon(icon)}${esc(title)}</h2>${right || ''}</div>`;

  /* Hint under a field: your own standard for the category wins over the typical range. */
  ui.hint = (f, ctx) => {
    let h = '';
    if (f.k.startsWith('dims.') && ctx && ctx.std) {
      const mine = ctx.std.dims && ctx.std.dims[ctx.cat];
      const v = mine && MD.num(mine[f.k.slice(5)]);
      if (v != null) return `<span class="hint std">${esc(t('ui.yourStd', { v: MD.fmt(v) + ' ' + f.unit, cat: ctx.cat }))}</span>`;
    }
    const r = D.typical[f.k];
    if (r) h += `<span class="hint">${esc(t('ui.typical', { lo: r[0], hi: r[1], unit: f.unit || '' }))}</span>`;
    if (MD.i18n.has('h.' + f.k)) h += `<span class="hint">${esc(t('h.' + f.k))}</span>`;
    return h;
  };

  /* One input built from a spec field. Inputs carry data-k (path into the draft) and data-type. */
  ui.field = (f, val, ctx) => {
    const k = f.k, id = 'f-' + k.replace(/\W/g, '-');
    const lab = `<span class="l">${esc(t('f.' + k))}</span>`;
    const full = f.full || f.type === 'area' ? ' full' : '';
    const v = val == null ? '' : val;
    let inp;
    switch (f.type) {
      case 'num':
        inp = `<div class="inp"><input id="${id}" type="text" inputmode="decimal" autocomplete="off" data-k="${k}" data-type="num" value="${esc(v)}">${f.unit ? `<span class="unit">${esc(f.unit)}</span>` : ''}</div>`;
        break;
      case 'area':
        inp = `<textarea id="${id}" data-k="${k}" rows="4">${esc(v)}</textarea>`;
        break;
      case 'category': {
        const cats = (ctx && ctx.std ? ctx.std.categories : D.standards.categories).slice();
        if (v && !cats.includes(v)) cats.push(v);
        inp = `<select id="${id}" data-k="${k}"><option value="">—</option>${cats.map((c) => `<option ${c === v ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`;
        break;
      }
      case 'status':
        inp = `<select id="${id}" data-k="${k}">${D.statuses.map((s) => `<option value="${s}" ${s === v ? 'selected' : ''}>${esc(t('status.' + s))}</option>`).join('')}</select>`;
        break;
      case 'scale':
        inp = `<div class="scale" role="radiogroup">${[1, 2, 3, 4, 5].map((i) => `<label><input type="radio" name="${id}" data-k="${k}" data-type="num" value="${i}" ${+v === i ? 'checked' : ''}><span>${i}</span></label>`).join('')}</div><div class="scale-ends"><span>${esc(t('ui.soft'))}</span><span>${esc(t('ui.firm'))}</span></div>`;
        return `<div class="fld${full}">${lab}${inp}</div>`;
      default:
        inp = `<input id="${id}" type="text" data-k="${k}" ${f.list ? `list="dl-${f.list}"` : ''} value="${esc(v)}" autocomplete="off">`;
    }
    return `<label class="fld${full}" for="${id}">${lab}${inp}${ui.hint(f, ctx)}</label>`;
  };

  /* Read-mode text for a field value. */
  ui.show = (f, val) => {
    if (MD.isEmpty(val)) return '';
    if (f.type === 'num') return MD.fmt(val, 2) + (f.unit ? ' ' + f.unit : '');
    if (f.type === 'status') return t('status.' + val);
    if (f.type === 'scale') return `${val} / 5 (${t('ui.soft')} → ${t('ui.firm')})`;
    return String(val);
  };
  ui.dl = (fields, obj, flags, hideEmpty) => {
    const filled = [], empty = [];
    fields.forEach((f) => { const s = ui.show(f, MD.get(obj, f.k)); if (s) filled.push([f, s]); else empty.push(f); });
    const rows = (hideEmpty ? filled : fields.map((f) => [f, ui.show(f, MD.get(obj, f.k))])).map(([f, s]) => {
      const fl = flags && flags[f.k];
      return `<div class="${f.type === 'area' || f.full ? 'full' : ''}"><dt>${esc(t('f.' + f.k))}</dt><dd class="${fl ? 'flag-' + fl : ''}">${s ? esc(s) : '<span class="muted-empty">—</span>'}</dd></div>`;
    }).join('');
    const rest = hideEmpty && empty.length ? `<p class="empty-list">${esc(t('model.emptyFields', { list: empty.map((f) => t('f.' + f.k)).join(', ') }))}</p>` : '';
    return (rows ? `<dl class="dl">${rows}</dl>` : '') + rest;
  };

  /* Read input values into a draft object (called from view oninput). */
  ui.bind = (el, draft) => {
    const k = el.dataset.k;
    if (!k) return false;
    let v = el.value;
    if (el.dataset.type === 'num') v = MD.num(v);
    else if (el.type === 'checkbox') v = el.checked;
    MD.set(draft, k, v);
    return true;
  };

  /* Thumbnail for a model: cover photo → side drawing → icon. */
  ui.thumb = (m) => {
    if (m.coverId) return `<img alt="" data-media="${esc(m.coverId)}" loading="lazy">`;
    const s = MD.draw.side(m.dims || {});
    return s || MD.icon('sofa');
  };
  ui.dimsLine = (m) => {
    const d = m.dims || {};
    const v = [d.overallW, d.overallD, d.overallH].map((x) => (MD.num(x) == null ? '–' : MD.fmt(x)));
    return v.every((x) => x === '–') ? '' : `${v.join(' × ')} cm`;
  };
  ui.modelCard = (m, opt) => `<a class="card mcard ${opt && opt.picked ? 'picked' : ''}" href="#/m/${esc(m.id)}" ${opt && opt.pick ? `data-act="pick" data-id="${esc(m.id)}"` : ''}>
      ${opt && opt.pick ? `<span class="pick">${opt.picked ? MD.icon('check') : ''}</span>` : ''}
      <div class="th">${ui.thumb(m)}</div>
      <div class="bd"><span class="code">${esc(m.code || '—')}${m.category ? ' · ' + esc(m.category) : ''}</span>
      <span class="nm">${esc(m.name || t('ui.untitled'))}</span>
      <div class="meta"><span>${esc(ui.dimsLine(m))}</span>${ui.status(m.status)}</div></div></a>`;
  ui.modelRow = (m) => `<a class="card li" href="#/m/${esc(m.id)}"><div class="th">${ui.thumb(m)}</div>
      <div class="grow"><div class="t">${esc(m.name || t('ui.untitled'))}</div><div class="s">${esc([m.code, m.category, MD.fmtDate(m.updated)].filter(Boolean).join(' · '))}</div></div>${ui.status(m.status)}</a>`;
  ui.noteRow = (n) => `<a class="card li" href="#/n/${esc(n.id)}"><div class="th">${MD.icon(n.pinned ? 'pin' : 'note')}</div>
      <div class="grow"><div class="t">${esc(n.title || t('ui.untitled'))}</div><div class="s">${esc([t('notecat.' + (n.cat || 'other')), (n.body || '').slice(0, 90)].filter(Boolean).join(' · '))}</div></div></a>`;

  /* ---------- photos + sketches block (any owner: model or note) ---------- */
  ui.mediaBlock = (ownerId, list, coverId) => {
    const items = list.slice().sort((a, b) => a.created - b.created);
    return `<div class="row" style="margin-bottom:.8rem">
        <button class="btn" data-act="mediaPhoto" data-owner="${esc(ownerId)}">${MD.icon('camera')}${esc(t('media.addPhoto'))}</button>
        <button class="btn" data-act="mediaSketch" data-owner="${esc(ownerId)}">${MD.icon('pen')}${esc(t('media.newSketch'))}</button></div>
      ${items.length ? `<div class="media-grid">${items.map((m) => `<button data-act="mediaOpen" data-id="${esc(m.id)}" aria-label="${esc(m.caption || t('media.' + m.kind))}">
        <img alt="" data-media="${esc(m.id)}" loading="lazy">${m.id === coverId ? `<span class="badge">${esc(t('media.cover'))}</span>` : m.kind === 'sketch' ? `<span class="badge">${esc(t('media.sketch'))}</span>` : ''}</button>`).join('')}</div>`
      : `<p class="dim">${esc(t('media.none'))}</p>`}`;
  };

  async function ownerAfterAdd(ownerId, rec) {
    const m = MD.store.model(ownerId);
    if (m && !m.coverId && rec.kind === 'photo') { m.coverId = rec.id; await MD.store.saveModel(m); }
  }
  MD.acts.mediaPhoto = async (el) => {
    const file = await MD.pickFile('image/*');
    if (!file) return;
    const blob = await MD.sketch.shrinkPhoto(file);
    const rec = await MD.store.addMedia({ owner: el.dataset.owner, kind: 'photo', blob, caption: '' });
    await ownerAfterAdd(el.dataset.owner, rec);
    MD.toast(t('media.added'));
    MD.render();
  };
  MD.acts.mediaSketch = async (el) => {
    const r = await MD.sketch.open({});
    if (!r) return;
    await MD.store.addMedia({ owner: el.dataset.owner, kind: 'sketch', blob: r.blob, strokes: r.strokes, caption: '' });
    MD.toast(t('media.added'));
    MD.render();
  };
  MD.acts.mediaOpen = async (el) => {
    const rec = await MD.db.get('media', el.dataset.id);
    if (!rec) return;
    const url = await MD.mediaURL(rec.id);
    const model = MD.store.model(rec.owner);
    const mk = (icon, label, kind, act, submit) => ({ label: (icon ? MD.icon(icon) : '') + esc(label), kind, submit, value: (form) => ({ act, caption: form.querySelector('[name=caption]').value }) });
    const acts = [mk('trash', t('ui.delete'), 'danger', 'del')];
    if (rec.kind === 'photo') acts.push(mk('pen', t('media.drawOver'), '', 'over'));
    else acts.push(mk('edit', t('media.editSketch'), '', 'edit'));
    if (model && model.coverId !== rec.id) acts.push(mk('star', t('media.setCover'), '', 'cover'));
    acts.push(mk('', t('ui.done'), 'pri', 'done', true));
    const res = await MD.modal({
      title: t('media.' + rec.kind), wide: true,
      body: `<div class="lightbox"><img alt="" src="${url}"></div>
        <label class="fld" style="margin-top:.8rem"><span class="l">${esc(t('media.caption'))}</span><input type="text" name="caption" value="${esc(rec.caption || '')}"></label>
        <p class="dim small">${esc(MD.fmtDateTime(rec.created))}</p>`,
      actions: acts
    });
    if (!res) return;
    if ((res.caption || '') !== (rec.caption || '')) { rec.caption = res.caption; await MD.db.put('media', rec); }
    if (res.act === 'del') {
      if (!(await MD.confirm(t('media.delAsk'), { danger: true, ok: t('ui.delete') }))) return;
      await MD.store.deleteMedia(rec.id);
      if (model && model.coverId === rec.id) {
        const rest = (await MD.db.byOwner(model.id)).filter((x) => x.kind === 'photo');
        model.coverId = rest.length ? rest[0].id : null;
        await MD.store.saveModel(model);
      }
    }
    if (res.act === 'cover' && model) { model.coverId = rec.id; await MD.store.saveModel(model); }
    if (res.act === 'over') {
      const r = await MD.sketch.open({ bgBlob: rec.blob });
      if (r) await MD.store.addMedia({ owner: rec.owner, kind: 'sketch', blob: r.blob, strokes: r.strokes, bgId: rec.id, fade: r.fade, caption: rec.caption || '' });
    }
    if (res.act === 'edit') {
      const bg = rec.bgId ? await MD.db.get('media', rec.bgId) : null;
      const r = await MD.sketch.open({ strokes: rec.strokes || [], bgBlob: bg ? bg.blob : rec.strokes ? null : rec.blob, fade: rec.fade });
      if (r) { rec.blob = r.blob; rec.strokes = r.strokes; rec.fade = r.fade; await MD.db.put('media', rec); MD.mediaForget(rec.id); }
    }
    MD.render();
  };
})(typeof window !== 'undefined' ? window : globalThis);
