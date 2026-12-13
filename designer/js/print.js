/* =========================================================================
   Morosa Designer: print-ready tech pack (A4, via the browser's
   Print → Save as PDF). Layout lives in css/app.css, section 7.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = G.MD, D = G.MD_DATA;
  const t = (k, v) => MD.t(k, v), esc = MD.esc, fmt = MD.fmt;

  function kv(fields, m) {
    const rows = fields.map((f) => [f, MD.ui.show(f, MD.get(m, f.k))]).filter(([, v]) => v);
    return rows.length ? `<table>${rows.map(([f, v]) => `<tr><th>${esc(t('f.' + f.k))}</th><td style="white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>` : '';
  }

  MD.print = {
    async techPack(m, opt) {
      opt = opt || {};
      const std = MD.store.standards;
      const media = (await MD.db.byOwner(m.id)).sort((a, b) => a.created - b.created);
      const pics = [];
      if (opt.photos) {
        const order = media.filter((x) => x.id === m.coverId).concat(media.filter((x) => x.id !== m.coverId));
        for (const x of order.slice(0, 1)) pics.push(`<figure><img src="${await MD.mediaURL(x.id)}" alt=""><figcaption>${esc(x.caption || t('media.' + x.kind))}</figcaption></figure>`);
      }
      const side = MD.draw.side(m.dims), front = MD.draw.front(m.dims);
      if (side) pics.push(`<figure>${side}<figcaption>${esc(t('model.side'))}</figcaption></figure>`);
      if (front) pics.push(`<figure>${front}<figcaption>${esc(t('model.front'))}</figcaption></figure>`);
      if (opt.photos) for (const x of media.filter((y) => y.id !== m.coverId).slice(0, Math.max(0, 3 - pics.length))) pics.push(`<figure><img src="${await MD.mediaURL(x.id)}" alt=""><figcaption>${esc(x.caption || t('media.' + x.kind))}</figcaption></figure>`);

      const secs = [];
      for (const s of D.spec) {
        if (s.id === 'identity') continue;
        let body = '';
        if (s.id === 'cushions') {
          if (m.cushions.length) {
            body = `<table><tr><th>${esc(t('cush.name'))}</th><th>${esc(t('cush.qty'))}</th><th>${esc(t('cush.size'))}</th><th>${esc(t('cush.build'))}</th><th>m³</th></tr>
              ${m.cushions.map((c) => { const r = MD.engine.cushionFoam(c, std.foams); return `<tr><td>${esc(c.name || '')}${c.wrap || c.fill ? '<br><small>' + esc([c.wrap, c.fill].filter(Boolean).join(' · ')) + '</small>' : ''}</td><td>${fmt(r.qty)}</td><td>${fmt(c.w)}×${fmt(c.d)}</td><td>${esc((c.layers || []).map((L) => MD.views.model.layerText(L)).join(' + '))}</td><td>${fmt(r.vol, 4)}</td></tr>`; }).join('')}</table>`;
          }
          body += kv(s.fields, m);
        } else if (s.id === 'hardware') {
          if (m.hardware.length) body = `<table><tr><th>${esc(t('hw.item'))}</th><th>${esc(t('hw.spec'))}</th><th>${esc(t('hw.finish'))}</th><th>${esc(t('hw.qty'))}</th></tr>${m.hardware.map((h) => `<tr><td>${esc(h.item || '')}</td><td>${esc(h.spec || '')}</td><td>${esc(h.finish || '')}</td><td>${fmt(h.qty)}</td></tr>`).join('')}</table>`;
        } else if (s.id === 'cost') {
          if (opt.cost && m.cost.lines.length) {
            const sum = MD.engine.costSummary(m.cost, std);
            body = `<table><tr><th>${esc(t('cost.item'))}</th><th>${esc(t('cost.qty'))}</th><th>RM</th></tr>${m.cost.lines.map((L) => `<tr><td>${esc(L.item || t('group.' + L.group))}</td><td>${fmt(L.qty, 3)} ${esc(L.unit || '')}</td><td>${MD.fmt2(MD.engine.lineTotal(L, std).total)}</td></tr>`).join('')}
              <tr><th>${esc(t('cost.total'))}</th><td></td><th>${MD.fmt2(sum.total)}</th></tr>${sum.target ? `<tr><th>${esc(t('cost.target', { m: fmt(sum.mPct) + '%' }))}</th><td></td><th>${MD.fmt2(sum.target)}</th></tr>` : ''}</table>`;
          }
        } else body = kv(s.fields, m);
        if (body) secs.push(`<div class="tp-sec ${s.id === 'cost' || s.id === 'cushions' ? 'full' : ''}"><h2>${esc(t('sec.' + s.id))}</h2>${body}</div>`);
      }
      const issues = MD.engine.checks(m, std, D.typical).filter((c) => c.level !== 'info');
      if (issues.length) secs.push(`<div class="tp-sec full"><h2>${esc(t('model.checks'))}</h2><ul>${issues.map((c) => `<li>${esc(MD.checkText(c))}</li>`).join('')}</ul></div>`);
      if (opt.history && m.revisions.length) {
        secs.push(`<div class="tp-sec full"><h2>${esc(t('sec.history'))}</h2><table><tr><th>Rev</th><th>${esc(t('ui.date'))}</th><th>${esc(t('rev.why'))}</th><th>${esc(t('rev.changes'))}</th></tr>
          ${m.revisions.slice(-12).reverse().map((r) => `<tr><td>R${r.no}</td><td>${esc(MD.fmtDate(r.at))}</td><td>${esc(r.why || t('rev.' + (r.kind || 'edit')))}</td><td>${esc((r.changes || []).map((c) => MD.fieldLabel(c.k)).join(', '))}</td></tr>`).join('')}</table></div>`);
      }
      const html = `<div class="tp">
        <div class="tp-head"><div><div style="font-size:9pt">${esc([m.code, m.category, m.collection].filter(Boolean).join(' · '))}</div><h1>${esc(m.name || '')}</h1></div>
          <div class="meta"><b>${esc(t('status.' + m.status))} · R${m.rev || 0}</b><br>${esc(MD.fmtDate(m.updated))}<br>${esc(t('print.techPack'))}</div></div>
        ${m.brief ? `<p style="margin:0 0 6pt">${esc(m.brief)}</p>` : ''}
        ${pics.length ? `<div class="tp-imgs">${pics.slice(0, 3).join('')}</div>` : ''}
        <div class="tp-cols">${secs.join('')}</div>
        <div class="tp-foot"><span>Morosa Designer v${MD.APP_VERSION}</span><span>${esc(t('print.printed'))} ${esc(MD.fmtDateTime(Date.now()))}</span></div></div>`;
      const host = MD.$('#print');
      host.innerHTML = html;
      await Promise.all(MD.$$('img', host).map((i) => (i.decode ? i.decode().catch(() => {}) : null)));
      document.body.classList.add('printing-pack');
      const done = () => { document.body.classList.remove('printing-pack'); host.innerHTML = ''; G.removeEventListener('afterprint', done); };
      G.addEventListener('afterprint', done);
      G.print();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
