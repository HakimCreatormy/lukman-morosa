/* =========================================================================
   Morosa Designer: core.js
   Namespace, helpers, language system, light preferences, icons,
   toast / modal / confirm, hash router. No sofa logic in here.
   Safe to load in Node (tests): nothing touches the DOM at load time.
   ========================================================================= */
(function (G) {
  'use strict';
  const MD = (G.MD = G.MD || {});

  MD.APP_VERSION = '1.0.0';
  /* Bump SCHEMA_VERSION only together with a new entry in MD.migrations (db.js). */
  MD.SCHEMA_VERSION = 1;

  /* ---------- helpers ---------- */
  MD.$ = (s, r) => (r || document).querySelector(s);
  MD.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  MD.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  MD.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  MD.num = (v) => {
    if (v === '' || v == null) return null;
    const n = typeof v === 'number' ? v : parseFloat(String(v).trim().replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };
  MD.clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  MD.get = (o, path) => String(path).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  MD.set = (o, path, v) => {
    const ks = String(path).split('.');
    let a = o;
    for (let i = 0; i < ks.length - 1; i++) {
      if (a[ks[i]] == null || typeof a[ks[i]] !== 'object') a[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {};
      a = a[ks[i]];
    }
    a[ks[ks.length - 1]] = v;
  };
  MD.isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
  MD.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  MD.today = () => new Date().toISOString().slice(0, 10);

  /* ---------- light preferences (localStorage) ----------
     Only small UI settings live here. Design data lives in IndexedDB. */
  const PREFIX = 'md-';
  const PREF_KEYS = ['lang', 'theme', 'text', 'backupDays'];
  MD.prefs = {
    get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    dump() { const o = {}; PREF_KEYS.forEach((k) => { const v = this.get(k, undefined); if (v !== undefined) o[k] = v; }); return o; },
    load(o) { PREF_KEYS.forEach((k) => { if (o && o[k] !== undefined) this.set(k, o[k]); }); }
  };

  /* ---------- language packs ----------
     Each file in /lang calls MD.i18n.register(code, { name, locale, strings }).
     Missing keys fall back to English, then to the key itself. */
  const packs = {};
  MD.i18n = {
    packs,
    lang: 'ms',
    register(code, pack) { packs[code] = pack; },
    list() { return Object.keys(packs).map((code) => ({ code, name: packs[code].name })); },
    use(code) {
      if (!packs[code]) code = packs.ms ? 'ms' : 'en';
      this.lang = code;
      MD.prefs.set('lang', code);
      if (typeof document !== 'undefined') document.documentElement.lang = packs[code].htmlLang || code;
    },
    has(key) { return !!((packs[this.lang] && packs[this.lang].strings[key] != null) || (packs.en && packs.en.strings[key] != null)); }
  };
  MD.t = (key, vars) => {
    const p = packs[MD.i18n.lang];
    let s = p && p.strings[key];
    if (s == null && packs.en) s = packs.en.strings[key];
    if (s == null) s = key;
    if (vars) s = String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return s;
  };
  MD.locale = () => (packs[MD.i18n.lang] && packs[MD.i18n.lang].locale) || 'en-GB';

  /* ---------- formatting ---------- */
  MD.fmt = (n, d = 1) => {
    if (n == null || !Number.isFinite(+n)) return '—';
    return (+n).toLocaleString(MD.locale(), { maximumFractionDigits: d, minimumFractionDigits: 0 });
  };
  MD.fmt2 = (n) => (n == null || !Number.isFinite(+n) ? '—' : (+n).toLocaleString(MD.locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  MD.fmtDate = (ts) => (ts ? new Date(ts).toLocaleDateString(MD.locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  MD.fmtDateTime = (ts) => (ts ? new Date(ts).toLocaleString(MD.locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
  /* Money in RM, with USD beside it when switched on in My Standards. */
  MD.money = (rm, opt) => {
    if (rm == null || !Number.isFinite(+rm)) return '—';
    const s = 'RM ' + MD.fmt2(rm);
    const c = MD.store && MD.store.standards && MD.store.standards.currency;
    if ((!opt || opt.usd !== false) && c && c.showUsd && MD.num(c.usdRate)) return s + ' · USD ' + MD.fmt2(rm / MD.num(c.usdRate));
    return s;
  };
  MD.usd = (rm) => {
    const c = MD.store && MD.store.standards && MD.store.standards.currency;
    return c && c.showUsd && MD.num(c.usdRate) && rm != null ? 'USD ' + MD.fmt2(rm / MD.num(c.usdRate)) : '';
  };

  /* ---------- icons (one consistent 24px stroke set) ---------- */
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    sofa: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 12.5a1.5 1.5 0 0 1 3 0V15h12v-2.5a1.5 1.5 0 0 1 3 0V18H3z"/><path d="M5 18v2M19 18v2"/>',
    note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5V18M8.5 18h.01M12 18h.01"/>',
    more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    compare: '<path d="M12 3v18"/><rect x="3" y="6" width="6" height="12" rx="1"/><rect x="15" y="6" width="6" height="12" rx="1"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    pin: '<path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    camera: '<path d="M4 7h4l2-3h4l2 3h4v12H4z"/><circle cx="12" cy="13" r="4"/>',
    pen: '<path d="M3 21l3.5-1L20 6.5 17.5 4 4 17.5z"/><path d="M15 6.5l2.5 2.5"/>',
    marker: '<path d="M9 15l-4 4h5l2-2"/><path d="M9 15l9-9 3 3-9 9z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    grid: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
    eraser: '<path d="M7 21h13"/><path d="M3 15l9-9 7 7-7 7H8z"/>',
    line: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    frame: '<path d="M3 6h18M3 18h18M5 6v12M19 6v12M5 12h14"/>',
    spring: '<path d="M2 12c1.5-4 3 4 4.5 0s3 4 4.5 0 3 4 4.5 0 3 4 4.5 0"/>',
    cushion: '<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 12h10" opacity=".5"/>',
    fabric: '<path d="M4 20V6l4-2 4 2 4-2 4 2v14z"/><path d="M8 4v16M16 4v16" opacity=".5"/>',
    leg: '<path d="M7 3h10v4H7zM10 7l-1 14M14 7l1 14"/>',
    mech: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9v6M17 9v6"/>',
    book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
    text: '<path d="M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 17h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    file: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
  };
  MD.icon = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

  /* ---------- toast ---------- */
  MD.toast = (msg, kind) => {
    const el = MD.$('#toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast on ' + (kind || '');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('on'), kind === 'err' ? 5000 : 2600);
  };

  /* ---------- modal ----------
     actions: [{ label, kind, value, submit }]. `value` may be a function(form).
     Resolves with the chosen value, the form data (submit with no value), or null. */
  MD.modal = ({ title, body, actions, wide, onMount }) => new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    actions = actions || [{ label: MD.t('ui.close'), kind: 'ghost', value: null }];
    wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${MD.esc(title || '')}">
      ${title ? `<h2>${MD.esc(title)}</h2>` : ''}<form class="modal-body" novalidate>${body || ''}
      <div class="modal-actions">${actions.map((a, i) => `<button type="${a.submit ? 'submit' : 'button'}" class="btn ${a.kind || ''}" data-i="${i}">${a.label}</button>`).join('')}</div></form></div>`;
    document.body.appendChild(wrap);
    document.body.classList.add('noscroll');
    const form = wrap.querySelector('form');
    const close = (v) => {
      wrap.remove();
      if (!MD.$('.modal-wrap')) document.body.classList.remove('noscroll');
      resolve(v === undefined ? null : v);
    };
    const formData = () => {
      const o = {};
      MD.$$('input,select,textarea', form).forEach((el) => {
        if (!el.name) return;
        if (el.type === 'checkbox') o[el.name] = el.checked;
        else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else o[el.name] = el.value;
      });
      return o;
    };
    const pick = (a) => close(typeof a.value === 'function' ? a.value(form, formData()) : a.value !== undefined ? a.value : formData());
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const a = actions.find((x) => x.submit);
      if (!a) return;
      const bad = MD.$$('[required]', form).find((el) => !String(el.value).trim());
      if (bad) { bad.focus(); return; }
      pick(a);
    });
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (b && b.type !== 'submit') pick(actions[+b.dataset.i]);
      else if (e.target === wrap) close(null);
    });
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(null); });
    if (onMount) onMount(wrap.querySelector('.modal'), close);
    const f = form.querySelector('input:not([type=hidden]),select,textarea') || form.querySelector('button');
    if (f) f.focus({ preventScroll: true });
  });
  MD.confirm = (msg, opt) => MD.modal({
    body: `<p class="lead">${MD.esc(msg)}</p>`,
    actions: [{ label: MD.t('ui.cancel'), kind: 'ghost', value: false }, { label: (opt && opt.ok) || MD.t('ui.ok'), kind: opt && opt.danger ? 'danger pri' : 'pri', value: true, submit: true }]
  }).then(Boolean);

  /* ---------- theme + text size ---------- */
  MD.applyTheme = () => {
    const p = MD.prefs.get('theme', 'auto');
    const dark = p === 'dark' || (p === 'auto' && G.matchMedia && G.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const m = MD.$('meta[name=theme-color]');
    if (m) m.content = dark ? '#1a1612' : '#f4eee5';
  };
  MD.applyText = () => { document.documentElement.style.fontSize = (MD.prefs.get('text', 100) / 100) * 16 + 'px'; };

  /* ---------- photos / sketches: object URLs from IndexedDB blobs ---------- */
  const urls = new Map();
  MD.mediaURL = async (id) => {
    if (!id) return '';
    if (urls.has(id)) return urls.get(id);
    const m = await MD.db.get('media', id);
    if (!m || !m.blob) return '';
    const u = URL.createObjectURL(m.blob);
    urls.set(id, u);
    return u;
  };
  MD.mediaForget = (id) => { const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id); } };
  MD.hydrate = (root) => MD.$$('img[data-media]', root).forEach(async (img) => { const u = await MD.mediaURL(img.dataset.media); if (u) img.src = u; });

  /* ---------- router ----------
     A view is { render(params) → {title, back, actions, html, nav}, mount?(root, params), acts?: {name(el, ev)} }.
     Buttons/links with data-act="name" call view.acts.name (or MD.acts.name). */
  const routes = [];
  MD.acts = {};
  MD.route = (pattern, view) => {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/?]+)'; }) + '/?(?:\\?(.*))?$');
    routes.push({ re, keys, view });
  };
  MD.dirty = false;
  let lastHash = null;
  let skipNext = false;
  MD.go = (h) => { if (location.hash === h) MD.render(); else location.hash = h; };
  MD.render = async () => {
    const hash = location.hash || '#/';
    for (const r of routes) {
      const m = hash.match(r.re);
      if (!m) continue;
      const params = {};
      r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      if (m[r.keys.length + 1]) new URLSearchParams(m[r.keys.length + 1]).forEach((v, k) => { params[k] = v; });
      return show(r.view, params, hash);
    }
    location.hash = '#/';
  };
  async function show(view, params, hash) {
    const prev = MD.current;
    if (prev && prev !== view && prev.leave) prev.leave();
    MD.current = view;
    MD.params = params;
    let out;
    try { out = (await view.render(params)) || {}; } catch (e) { console.error(e); out = { title: MD.t('ui.error'), html: `<div class="empty">${MD.icon('alert')}<h3>${MD.t('ui.error')}</h3><p>${MD.esc(e.message)}</p></div>` }; }
    MD.$('#title').textContent = out.title || 'Morosa Designer';
    const back = MD.$('#back');
    back.hidden = !out.back;
    back.dataset.href = out.back || '';
    MD.$('#topActions').innerHTML = out.actions || '';
    const main = MD.$('#view');
    main.innerHTML = out.html || '';
    const sec = out.nav != null ? out.nav : (hash.split('/')[1] || '').split('?')[0];
    MD.$$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === sec));
    if (lastHash !== hash) G.scrollTo(0, 0);
    lastHash = hash;
    document.title = (out.title ? out.title + ' · ' : '') + 'Morosa Designer';
    MD.hydrate(main);
    if (view.mount) await view.mount(main, params);
  }
  MD.initRouter = () => {
    G.addEventListener('hashchange', async () => {
      if (skipNext) { skipNext = false; return; }
      if (MD.dirty) {
        const ok = await MD.confirm(MD.t('ui.discard'), { ok: MD.t('ui.discardOk'), danger: true });
        if (!ok) { skipNext = true; location.hash = lastHash || '#/'; return; }
        MD.dirty = false;
      }
      MD.render();
    });
    G.addEventListener('beforeunload', (e) => { if (MD.dirty) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const name = el.dataset.act;
      const fn = (MD.current && MD.current.acts && MD.current.acts[name]) || MD.acts[name];
      if (!fn) return;
      e.preventDefault();
      Promise.resolve(fn.call(MD.current, el, e)).catch((err) => { console.error(err); MD.toast(err.message || String(err), 'err'); });
    });
    const delegate = (type) => document.addEventListener(type, (e) => {
      const v = MD.current;
      const h = v && v['on' + type];
      if (h && e.target.closest('#view, .modal')) h.call(v, e.target, e);
    });
    delegate('input');
    delegate('change');
  };
  MD.acts.back = (el) => { if (el.dataset.href) MD.go(el.dataset.href); else history.back(); };
  MD.acts.go = (el) => MD.go(el.dataset.href);
})(typeof window !== 'undefined' ? window : globalThis);
