// Morosa Designer app: screens, storage and sync.
(function () {
'use strict';
const M = window.MD, Dr = window.MDdraw;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => v === '' || v == null || isNaN(+v) ? 0 : +v;
const day = t => { const d = new Date(t || Date.now()); return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }); };
const STYLES = ['Modern', 'Minimal', 'Japandi', 'Mid-century', 'Classic', 'Contemporary lounge', 'Scandinavian', 'Industrial', 'Luxury'];

let designs = [], notes = [], rates = M.defaultRates(), cat = { sofas: [], materials: [] };
let mode = 'local', db = null, auth = null, syncMsg = '', view3d = 'front';
let listQ = '', listStatus = 'All', knowQ = '', knowTopic = 'All', packCost = true;

/* ---------- storage ---------- */
function kv(name) {
  let p = null;
  const open = () => p || (p = new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const tx = async (m, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('kv', m), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); };
  return { get: k => tx('readonly', o => o.get(k)).catch(() => undefined), set: (k, v) => tx('readwrite', o => o.put(v, k)) };
}
const KV = kv('morosa-designer'), CATKV = kv('lukman-morosa');
async function keepLocal() {
  try { await KV.set('designs', designs); await KV.set('notes', notes); await KV.set('rates', rates); }
  catch (e) { toast('Device storage is full. Download a backup and remove old photos.'); }
}
const clean = o => JSON.parse(JSON.stringify(o));
async function saveDesign(d, quiet) {
  d.updated = Date.now();
  const i = designs.findIndex(x => x.id === d.id); if (i < 0) designs.unshift(d); else designs[i] = d;
  keepLocal();
  if (mode === 'online') { try { const { id, ...r } = d; await db.doc('designs/' + id).set(clean({ ...r, kind: 'design' })); } catch (e) { if (!quiet) toast('Not saved online: ' + (e.message || 'error')); } }
}
async function removeDesign(id) {
  designs = designs.filter(x => x.id !== id); keepLocal();
  if (mode === 'online') { try { await db.doc('designs/' + id).delete(); } catch (e) { toast('Not removed online: ' + (e.message || 'error')); } }
}
async function saveNote(n) {
  n.updated = Date.now();
  const i = notes.findIndex(x => x.id === n.id); if (i < 0) notes.unshift(n); else notes[i] = n;
  keepLocal();
  if (mode === 'online') { try { const { id, ...r } = n; await db.doc('designs/' + id).set(clean({ ...r, kind: 'note' })); } catch (e) { toast('Not saved online: ' + (e.message || 'error')); } }
}
async function removeNote(id) {
  notes = notes.filter(x => x.id !== id); keepLocal();
  if (mode === 'online') { try { await db.doc('designs/' + id).delete(); } catch (e) {} }
}
async function saveRates() {
  keepLocal();
  if (mode === 'online') { try { await db.doc('designs/_rates').set(clean({ ...rates, kind: 'rates' })); } catch (e) { toast('Rates not saved online: ' + (e.message || 'error')); } }
}
let saveT = null, pending = null;
function saveSoon(d) { pending = d; clearTimeout(saveT); saveT = setTimeout(() => { if (pending) saveDesign(pending, true); pending = null; }, 700); }
window.addEventListener('pagehide', () => { if (pending) saveDesign(pending, true); });

/* ---------- helpers ---------- */
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4500); }
function dialog(html) { $('#ov').innerHTML = `<div class="dlg">${html}</div>`; $('#ov').classList.add('on'); const f = $('#ov input,#ov select,#ov textarea'); if (f) f.focus(); }
function closeDialog() { $('#ov').classList.remove('on'); $('#ov').innerHTML = ''; }
$('#ov').addEventListener('click', e => { if (e.target.id === 'ov' || e.target.closest('[data-close]')) closeDialog(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#ov').classList.contains('on')) closeDialog(); });
const money = (v, c) => (c || rates.currency || 'RM') + ' ' + Number(v || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const opt = (list, v) => list.map(x => `<option${String(x) === String(v) ? ' selected' : ''}>${esc(x)}</option>`).join('');
const matOf = id => cat.materials.find(m => m.id === id);
function fabricPrice(d) { const m = matOf(d.spec.fabricMat); return m && num(m.price) ? num(m.price) : num(d.spec.fabricPrice); }
function newDesign(name, params, spec) {
  return { id: uid(), name: name || 'Untitled design', code: '', status: 'Idea', style: '', market: '', target: '', brief: '', photos: [],
    params: M.norm(params || M.defaultParams('3-seater')), spec: Object.assign(M.defaultSpec(), spec || {}), revisions: [], created: Date.now(), updated: Date.now() };
}
function shrink(file, max) {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(i.src); let u = c.toDataURL('image/webp', .72); if (!u.startsWith('data:image/webp')) u = c.toDataURL('image/jpeg', .75); ok(u); }; i.onerror = no; i.src = URL.createObjectURL(file); });
}
const imgOk = s => typeof s === 'string' && s.startsWith('data:image/');
const noteLink = (id, label) => `<button type="button" class="info" data-note="${id}">${label || 'why?'}</button>`;

/* ---------- routing ---------- */
function route() {
  Dr.close3D();
  const h = location.hash.replace(/^#\/?/, '').split('/');
  const sect = h[0] === 'd' || h[0] === 'print' || h[0] === '' ? 'designs' : h[0];
  document.querySelectorAll('[data-nav]').forEach(a => { if (a.dataset.nav === sect) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#fab').hidden = !(h[0] === '' || h[0] === 'know');
  $('#fab').setAttribute('aria-label', h[0] === 'know' ? 'New note' : 'New design');
  renderSync();
  if (h[0] !== 'd') cur = null;
  if (h[0] === 'd' && h[1]) return renderDesign(h[1], h[2] || 'shape');
  if (h[0] === 'print' && h[1]) return renderPack(h[1]);
  if (h[0] === 'know') return h[1] ? renderNote(h[1], h[2] === 'edit') : renderKnow();
  if (h[0] === 'rates') return renderRates();
  renderList();
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

function renderSync() {
  const el = $('#sync'); if (!el) return;
  el.innerHTML = syncMsg ? `<div class="banner">${syncMsg}</div>` : '';
}

/* ---------- designs list ---------- */
function ergoPill(p) { const s = M.score(M.checks(p)); return `<span class="pill ${s.level}">${s.level === 'ok' ? 'Ergonomics OK' : s.bad ? s.bad + ' to fix' : s.warn + ' to check'}</span>`; }
function renderList() {
  const q = listQ.toLowerCase();
  const list = designs.filter(d => (listStatus === 'All' || d.status === listStatus) && (!q || [d.name, d.code, d.style, d.params.type, d.brief].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (b.updated || 0) - (a.updated || 0));
  $('#app').innerHTML = `
  <div class="bar"><input class="search" id="lq" type="search" placeholder="Search designs, codes, styles…" value="${esc(listQ)}" aria-label="Search designs">
   <div class="chips" role="group" aria-label="Status">${['All', ...M.STATUS].map(s => `<button type="button" class="chip" data-st="${s}" aria-pressed="${s === listStatus}">${s}</button>`).join('')}</div></div>
  ${designs.length ? (list.length ? `<div class="grid">${list.map(d => `<a class="card" href="#/d/${d.id}/shape">
     <div class="pic">${Dr.front(d.params, d.spec.fabricHex)}</div>
     <div class="body"><h3>${esc(d.name)}</h3>
     <div class="meta"><span>${esc(d.code || d.params.type)}</span><span>${Math.round(d.params.W)} × ${Math.round(d.params.D)} × ${Math.round(d.params.H)} cm</span></div>
     <div class="meta"><span class="pill">${esc(d.status)}</span>${d.style ? `<span class="pill">${esc(d.style)}</span>` : ''}${ergoPill(d.params)}</div></div></a>`).join('')}</div>`
    : '<p class="note">No design matches.</p>')
  : `<div class="empty"><h2>Start your first design</h2><p>Set the shape and sizes, see the drawings and 3D update live, then specify the build, get the cut lists and cost it.</p>
     <button class="btn main" type="button" data-a="new">New design</button></div>`}`;
}
document.addEventListener('input', e => {
  if (e.target.id === 'lq') { listQ = e.target.value; const pos = e.target.selectionStart; renderList(); const i = $('#lq'); i.focus(); i.setSelectionRange(pos, pos); }
  if (e.target.id === 'kq') { knowQ = e.target.value; const pos = e.target.selectionStart; renderKnow(); const i = $('#kq'); i.focus(); i.setSelectionRange(pos, pos); }
});

function openNew() {
  dialog(`<h2>New design</h2><form id="newf" class="form">
   <label class="f wide">Name<input id="nn" required placeholder="e.g. Aiko lounge"></label>
   <label class="f wide">Start from<select id="nfrom"><option value="blank">Blank, by type</option>
    ${designs.length ? `<optgroup label="Copy a design">${designs.map(d => `<option value="d:${d.id}">${esc(d.name)}</option>`).join('')}</optgroup>` : ''}
    ${cat.sofas.length ? `<optgroup label="From the catalog">${cat.sofas.map(s => `<option value="s:${esc(s.id)}">${esc(s.name)}${s.code ? ' · ' + esc(s.code) : ''}</option>`).join('')}</optgroup>` : ''}</select></label>
   <label class="f wide" id="ntype">Type<select id="nt">${opt(M.TYPES, '3-seater')}</select></label>
   <div class="foot wide"><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn main" type="submit">Create</button></div></form>`);
}
document.addEventListener('change', e => { if (e.target.id === 'nfrom') $('#ntype').hidden = e.target.value !== 'blank'; });
document.addEventListener('submit', e => {
  if (e.target.id !== 'newf') return; e.preventDefault();
  const name = $('#nn').value.trim() || 'Untitled design', from = $('#nfrom').value; let d;
  if (from.startsWith('d:')) { const src = designs.find(x => x.id === from.slice(2)); d = newDesign(name, src.params, src.spec); Object.assign(d, { style: src.style, market: src.market, target: src.target, brief: src.brief }); }
  else if (from.startsWith('s:')) d = fromCatalog(cat.sofas.find(s => s.id === from.slice(2)), name);
  else d = newDesign(name, M.defaultParams($('#nt').value));
  saveDesign(d); closeDialog(); location.hash = '#/d/' + d.id + '/shape';
});
function fromCatalog(s, name) {
  const type = M.TYPES.includes(s.category) ? s.category : (s.category === 'Recliner' ? '1-seater' : '3-seater');
  const p = M.defaultParams(type);
  if (num(s.seats)) p.seats = num(s.seats);
  // Only take sizes that look like real sofa sizes in cm.
  if (num(s.w) >= 60) p.W = num(s.w); if (num(s.d) >= 60) p.D = num(s.d); if (num(s.h) >= 50) p.H = num(s.h); if (num(s.seatH) >= 30) p.seatH = num(s.seatH);
  const sp = M.defaultSpec();
  if (s.frame) sp.timber = s.frame; if (/\d+\s*D/i.test(s.foam || '')) sp.seatFoam = (s.foam.match(/\d+\s*D/i)[0].replace(/\s/g, '').toUpperCase());
  if (Array.isArray(s.mats) && s.mats[0] && matOf(s.mats[0])) { const m = matOf(s.mats[0]); sp.fabricMat = m.id; const c = (m.colors || [])[0]; if (c) { sp.fabricColour = c.n; sp.fabricHex = c.h; } }
  else if (/^#[0-9a-f]{6}$/i.test(s.color || '')) sp.fabricHex = s.color;
  const d = newDesign(name || s.name, p, sp);
  d.code = s.code || ''; d.brief = s.desc || ''; d.fromSofa = s.id;
  if (imgOk(s.img) && s.img.length < 250000) d.photos = [s.img];
  return d;
}

/* ---------- design editor ---------- */
const TABS = [['brief', 'Brief'], ['shape', 'Shape'], ['spec', 'Spec'], ['eng', 'Engineering'], ['cost', 'Cost'], ['rev', 'Revisions']];
let cur = null, curTab = 'shape';
function renderDesign(id, tab) {
  const d = designs.find(x => x.id === id);
  if (!d) { $('#app').innerHTML = `<div class="empty"><h2>Design not found</h2><p>It may have been removed, or it is still loading.</p><a class="btn" href="#/">All designs</a></div>`; return; }
  cur = d; curTab = TABS.some(t => t[0] === tab) ? tab : 'shape';
  $('#app').innerHTML = `
  <div class="dhead"><a class="btn ghost sm" href="#/" aria-label="All designs">←</a>
   <h1><span class="code">${esc(d.code || d.params.type)} · ${esc(d.status)}</span>${esc(d.name)}</h1>
   <button class="btn sm" type="button" data-a="snap">Save revision</button>
   <a class="btn sm" href="#/print/${d.id}">Tech pack</a>
   <button class="btn ghost sm" type="button" data-a="dmore">More</button></div>
  <div class="ed">
   <section class="viewer" aria-label="Drawings">
    <div class="vtabs" role="group" aria-label="View">${[['front', 'Front'], ['side', 'Side'], ['top', 'Top'], ['all', 'All views'], ['3d', '3D']].map(([k, l]) => `<button type="button" class="chip" data-view="${k}" aria-pressed="${view3d === k}">${l}</button>`).join('')}</div>
    <div id="vw"></div><div class="ergo" id="ergo"></div>
   </section>
   <section class="panel"><nav class="ptabs" aria-label="Design sections">${TABS.map(([k, l]) => `<a href="#/d/${d.id}/${k}"${k === curTab ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
    <div class="pbody" id="pb"></div></section>
  </div>`;
  drawViews(true); renderTab();
}
function drawViews(force) {
  const d = cur, el = $('#vw'); if (!d || !el) return;
  const hex = d.spec.fabricHex;
  if (view3d === '3d') { if (force || !el.querySelector('canvas')) { el.innerHTML = '<div class="vbox" id="v3"></div><p class="note">Drag to turn, pinch or scroll to zoom. A simple block model for proportions, not a render.</p>'; Dr.open3D($('#v3'), d.params, hex); } }
  else if (view3d === 'all') el.innerHTML = `<div class="three"><div class="vbox">${Dr.front(d.params, hex)}</div><div class="vbox">${Dr.side(d.params, hex)}</div><div class="vbox">${Dr.top(d.params, hex)}</div></div>`;
  else el.innerHTML = `<div class="vbox">${Dr[view3d](d.params, hex)}</div>`;
  const s = M.score(M.checks(d.params));
  $('#ergo').innerHTML = `${ergoPill(d.params)}<span class="note">${s.ok} of ${s.ok + s.warn + s.bad} checks in range</span> <a class="info" href="#/d/${d.id}/shape">see checks</a>`;
}
let redraw3d = null;
function paramsChanged() {
  if (view3d === '3d') { clearTimeout(redraw3d); redraw3d = setTimeout(() => drawViews(true), 400); } else drawViews();
  if (curTab === 'shape') { const c = $('#checks'); if (c) c.innerHTML = checksHTML(cur.params); }
  saveSoon(cur);
}
function renderTab() {
  const d = cur, pb = $('#pb'); if (!pb) return;
  pb.innerHTML = ({ brief: briefHTML, shape: shapeHTML, spec: specHTML, eng: engHTML, cost: costHTML, rev: revHTML })[curTab](d);
}

function field(label, key, val, type, extra, src) {
  const attr = `data-${src || 'p'}="${key}"`;
  if (Array.isArray(type)) return `<label class="f${extra && extra.wide ? ' wide' : ''}">${label}<select ${attr}>${opt(type, val)}</select></label>`;
  if (type === 'area') return `<label class="f wide">${label}<textarea ${attr}>${esc(val)}</textarea></label>`;
  return `<label class="f${extra && extra.wide ? ' wide' : ''}">${label}${extra && extra.info ? ' ' + extra.info : ''}<input ${attr} type="${type || 'number'}" value="${esc(val)}"${type === 'text' || type === 'color' ? '' : ' inputmode="decimal" step="any"'}${extra && extra.ph ? ` placeholder="${esc(extra.ph)}"` : ''}></label>`;
}

function briefHTML(d) {
  return `<h3>Brief</h3><div class="form">
   ${field('Design name', 'name', d.name, 'text', { wide: true }, 'b')}
   ${field('Model code', 'code', d.code, 'text', null, 'b')}
   ${field('Status', 'status', d.status, M.STATUS, null, 'b')}
   <label class="f">Style<input data-b="style" list="styles" value="${esc(d.style)}"><datalist id="styles">${STYLES.map(s => `<option value="${s}">`).join('')}</datalist></label>
   ${field('Target price (' + esc(rates.currency) + ')', 'target', d.target, 'number', null, 'b')}
   ${field('Who it is for', 'market', d.market, 'text', { wide: true, ph: 'e.g. young couples in condos, hotel lobby, export' }, 'b')}
   ${field('Design intent and notes', 'brief', d.brief, 'area', null, 'b')}</div>
   <h3>Inspiration and sketches</h3>
   <div class="photos">${(d.photos || []).map((p, i) => `<figure><img src="${p}" alt="Inspiration ${i + 1}"><button type="button" data-delphoto="${i}" aria-label="Remove photo">×</button></figure>`).join('')}
    ${(d.photos || []).length < 6 ? `<label>+ Add photo<input type="file" id="addphoto" accept="image/*" hidden></label>` : ''}</div>
   <p class="note">Up to 6 photos, shrunk to save space. Sketches from paper work well: snap a photo.</p>`;
}

function checksHTML(p) {
  const tips = { seatH: 'k-ergo', seatD: 'k-ergo', pitch: 'k-ergo', back: 'k-ergo', arm: 'k-ergo', width: 'k-ergo', cush: 'k-cush', backframe: 'k-frame', door: 'k-ergo' };
  return M.checks(p).map(c => `<div class="chk ${c.level}"><span class="dot" aria-hidden="true"></span><b>${esc(c.label)}: ${c.value} ${c.unit}</b><span class="note">guide ${esc(c.guide)}</span><small>${c.level === 'ok' ? '' : c.level === 'warn' ? 'Check: ' : 'Fix: '}${esc(c.tip)} ${noteLink(tips[c.id], 'more')}</small></div>`).join('');
}
function shapeHTML(d) {
  const p = d.params, chaise = p.type === 'L-shape' || p.type === 'Chaise sofa';
  return `<h3>Type and layout</h3><div class="form">
   ${field('Type', 'type', p.type, M.TYPES)}${field('Seats', 'seats', p.seats)}
   ${chaise ? field('Chaise side', 'chaiseSide', p.chaiseSide, ['Right', 'Left']) + field('Chaise length (cm)', 'chaiseL', p.chaiseL) : ''}</div>
   <h3>Overall size (cm)</h3><div class="form">${field('Width', 'W', p.W)}${field('Depth', 'D', p.D)}${field('Height', 'H', p.H)}</div>
   <h3>Seat</h3><div class="form">${field('Seat height', 'seatH', p.seatH)}${field('Usable seat depth', 'seatD', p.seatD)}${field('Seat style', 'seatStyle', p.seatStyle, M.SEATS)}${field('Seat cushion thickness', 'seatCushT', p.seatCushT)}</div>
   <h3>Back</h3><div class="form">${field('Back style', 'backStyle', p.backStyle, M.BACKS)}${field('Back angle (°)', 'backPitch', p.backPitch)}${field('Back cushion thickness', 'backCushT', p.backCushT)}</div>
   <h3>Arms and legs</h3><div class="form">${field('Arm style', 'armStyle', p.armStyle, M.ARMS)}${p.armStyle !== 'Armless' ? field('Arm width', 'armW', p.armW) + field('Arm height (from floor)', 'armH', p.armH) : ''}
   ${field('Legs', 'legType', p.legType, M.LEGS)}${field(p.legType === 'Hidden plinth' ? 'Plinth height' : 'Leg height', 'legH', p.legH)}${field('Narrowest door to pass (cm)', 'door', p.door)}</div>
   <h3>Ergonomics checks</h3><div class="checks" id="checks">${checksHTML(p)}</div>`;
}

function specHTML(d) {
  const s = d.spec, m = matOf(s.fabricMat);
  const mats = cat.materials.filter(x => !/foam|wood|legs/i.test(x.type || ''));
  return `<h3>Frame ${noteLink('k-frame')}</h3><div class="form">
   ${field('Timber', 'timber', s.timber, 'text', null, 's')}${field('Rail section', 'section', s.section, 'text', null, 's')}${field('Panels', 'ply', s.ply, 'text', null, 's')}
   ${field('Joinery', 'joinery', s.joinery, 'text', { wide: true }, 's')}</div>
   <h3>Suspension and foam ${noteLink('k-susp', 'suspension')} ${noteLink('k-foam', 'foam')}</h3><div class="form">
   ${field('Seat suspension', 'suspension', s.suspension, M.SUSP, null, 's')}${field('Seat foam', 'seatFoam', s.seatFoam, M.DENS, null, 's')}${field('Back foam', 'backFoam', s.backFoam, M.DENS, null, 's')}${field('Arm and panel foam', 'armFoam', s.armFoam, M.DENS, null, 's')}
   ${field('Seat topper layer', 'topper', s.topper, ['', ...M.DENS], null, 's')}${field('Wrap', 'wrap', s.wrap, 'text', null, 's')}${field('Back fill', 'backFill', s.backFill, 'text', { wide: true }, 's')}</div>
   <h3>Cover ${noteLink('k-fabric', 'durability')} ${noteLink('k-yard', 'metres')}</h3><div class="form">
   <label class="f wide">Fabric from your materials<select data-s="fabricMat"><option value="">Not linked (type a price below)</option>${mats.map(x => `<option value="${esc(x.id)}"${x.id === s.fabricMat ? ' selected' : ''}>${esc(x.name)}${x.type ? ' · ' + esc(x.type) : ''}${num(x.price) ? ' · ' + money(x.price) + '/m' : ''}</option>`).join('')}</select></label>
   ${m && (m.colors || []).length ? `<label class="f wide">Colour<select data-s="fabricPick">${m.colors.map((c, i) => `<option value="${i}"${c.n === s.fabricColour ? ' selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label>` : `${field('Colour name', 'fabricColour', s.fabricColour, 'text', null, 's')}`}
   ${field('Drawing colour', 'fabricHex', s.fabricHex, 'color', null, 's')}
   ${m && num(m.price) ? `<p class="note wide">Price from materials: ${money(m.price)} per metre.</p>` : field('Fabric price per metre', 'fabricPrice', s.fabricPrice, 'number', null, 's')}
   ${field('Roll width (cm)', 'rollW', s.rollW, 'number', null, 's')}${field('Pattern repeat (cm, 0 = plain)', 'repeat', s.repeat, 'number', null, 's')}${field('Wastage (%)', 'fabricWaste', s.fabricWaste, 'number', null, 's')}
   <label class="f">Railroaded<select data-s="railroad"><option value="">No</option><option value="1"${s.railroad ? ' selected' : ''}>Yes</option></select></label>
   ${field('Lining / deck cloth', 'lining', s.lining, 'text', null, 's')}</div>
   ${m && m.feats && m.feats.length ? `<p class="note">${esc(m.name)}: ${m.feats.map(esc).join(', ')}${m.desc ? '. ' + esc(m.desc) : ''}</p>` : ''}
   <h3>Finish</h3><div class="form">${field('Leg finish', 'legFinish', s.legFinish, 'text', { ph: 'e.g. walnut stain, matte black' }, 's')}${field('Stitching and details', 'stitching', s.stitching, 'text', { wide: true }, 's')}
   ${field('Other spec notes', 'notes', s.notes, 'area', null, 's')}</div>`;
}

function engTables(d) {
  const fr = M.frameList(d.params, d.spec), su = M.suspension(d.params, d.spec), fo = M.foamList(d.params, d.spec), fa = M.fabric(d.params, d.spec);
  return { fr, su, fo, fa, html: `
   <h3>Frame cut list ${noteLink('k-frame')}</h3><div class="tscroll"><table class="t"><thead><tr><th>Part</th><th class="n">Qty</th><th class="n">Length cm</th><th>Section</th><th>Note</th></tr></thead><tbody>
   ${fr.rows.map(r => `<tr><td>${esc(r.part)}</td><td class="n">${r.qty}</td><td class="n">${r.len}</td><td>${esc(r.section)}</td><td>${esc(r.note)}</td></tr>`).join('')}
   <tr class="tot"><td colspan="2">Timber to buy (+10%)</td><td class="n">${fr.totalM} m</td><td colspan="2">Legs: ${fr.legs}</td></tr></tbody></table></div>
   <h3>Panels</h3><div class="tscroll"><table class="t"><thead><tr><th>Panel</th><th class="n">Qty</th><th class="n">W × H cm</th></tr></thead><tbody>
   ${fr.ply.map(r => `<tr><td>${esc(r.part)}</td><td class="n">${r.qty}</td><td class="n">${r.w} × ${r.h}</td></tr>`).join('')}
   <tr class="tot"><td>Total ${fr.plyM2} m² of ${esc(d.spec.ply)}</td><td class="n" colspan="2">${fr.sheets} sheet${fr.sheets === 1 ? '' : 's'}</td></tr></tbody></table></div>
   <h3>Suspension ${noteLink('k-susp')}</h3><div class="tscroll"><table class="t"><thead><tr><th>Item</th><th class="n">Qty</th><th class="n">Length cm</th></tr></thead><tbody>
   ${su.rows.map(r => `<tr><td>${esc(r.part)}</td><td class="n">${r.qty}</td><td class="n">${r.len || '—'}</td></tr>`).join('')}
   <tr class="tot"><td colspan="3">${su.springM ? 'Zigzag spring ' + su.springM + ' m · ' : ''}${su.webM ? 'Webbing ' + su.webM + ' m' : ''}${su.pockets ? ' · ' + su.pockets + ' pocket units' : ''}</td></tr></tbody></table></div>
   <h3>Foam cut list ${noteLink('k-foam')}</h3><div class="tscroll"><table class="t"><thead><tr><th>Part</th><th class="n">Qty</th><th class="n">L × W × T cm</th><th>Foam</th></tr></thead><tbody>
   ${fo.rows.map(r => `<tr><td>${esc(r.part)}</td><td class="n">${r.qty}</td><td class="n">${r.L} × ${r.W} × ${r.T}</td><td>${esc(r.dens)}</td></tr>`).join('')}
   <tr class="tot"><td colspan="4">${Object.entries(fo.vol).map(([k, v]) => k + ': ' + v + ' m³').join(' · ')} (incl. 8% cutting loss) · wrap ${fo.wrapM2} m²</td></tr></tbody></table></div>
   <h3>Fabric ${noteLink('k-yard')}</h3>
   <div class="big"><div class="hl"><b>${fa.metres} m</b><span>main fabric, ${fa.rollW} cm roll, incl. ${fa.waste}% wastage</span></div><div><b>${fa.netM} m</b><span>net layout length</span></div><div><b>${fa.liningM2} m²</b><span>lining and dust cover</span></div></div>
   ${fa.seams.length ? `<p class="note warn">Needs a join on: ${fa.seams.map(esc).join(', ')}. ${d.spec.railroad ? 'Panel is wider than the roll.' : 'Railroaded fabric would avoid these seams.'}</p>` : ''}
   ${fa.repeat ? `<p class="note">Every cutting row is rounded up to the ${fa.repeat} cm pattern repeat.</p>` : ''}
   <div class="tscroll"><table class="t"><thead><tr><th>Panel</th><th class="n">Qty</th><th class="n">W × H cm (with allowance)</th><th>Type</th></tr></thead><tbody>
   ${fa.panels.map(r => `<tr><td>${esc(r.part)}</td><td class="n">${r.qty}</td><td class="n">${r.w} × ${r.h}</td><td>${r.kind === 'lining' ? 'lining' : r.kind === 'strip' ? 'strip, can be joined' : 'main'}</td></tr>`).join('')}</tbody></table></div>
   <p class="note">Estimates from the shape and spec, for planning and costing. Check them against your first prototype and adjust.</p>` };
}
function engHTML(d) { return engTables(d).html; }

function costTables(d) {
  const b = M.bom(d.params, d.spec, rates, fabricPrice(d)), c = b.currency;
  const target = num(d.target), tm = target > 0 && b.cost > 0 ? (target - b.cost) / target * 100 : null;
  return { b, html: `
   <div class="big"><div><b>${money(b.cost, c)}</b><span>cost per unit</span></div><div class="hl"><b>${money(b.price, c)}</b><span>price at ${b.margin}% margin</span></div>
   ${target ? `<div><b class="${tm < 15 ? 'bad' : tm < b.margin ? 'warn' : 'okc'}">${tm.toFixed(1)}%</b><span>margin at your target ${money(target, c)}</span></div>` : ''}</div>
   ${b.missing.length ? `<p class="note warn">No price yet for: ${b.missing.map(esc).join(', ')}. These count as zero. <a class="info" href="#/rates">Set rates</a></p>` : ''}
   <div class="tscroll"><table class="t"><thead><tr><th>Item</th><th class="n">Qty</th><th class="n">Unit price</th><th class="n">Total</th></tr></thead><tbody>
   ${b.lines.map(l => `<tr><td>${esc(l.item)}</td><td class="n">${l.qty} ${l.unit}</td><td class="n">${l.price === null ? '<span class="warn">not set</span>' : money(l.price, c)}</td><td class="n">${money(l.total, c)}</td></tr>`).join('')}
   <tr class="tot"><td colspan="3">Materials</td><td class="n">${money(b.materialsTotal, c)}</td></tr>
   ${b.lab.map(l => `<tr><td>${esc(l.label)}</td><td class="n">${l.mins} min</td><td></td><td></td></tr>`).join('')}
   <tr class="tot"><td colspan="3">Labour, ${Math.round(b.mins / 6) / 10} h${rates.labourHr !== '' ? ' at ' + money(rates.labourHr, c) + '/h' : ''}</td><td class="n">${money(b.labour, c)}</td></tr>
   <tr><td colspan="3">Overhead ${num(rates.overhead)}%</td><td class="n">${money(b.overhead, c)}</td></tr>
   <tr class="tot"><td colspan="3">Cost per unit</td><td class="n">${money(b.cost, c)}</td></tr></tbody></table></div>` };
}
function costHTML(d) {
  const { html } = costTables(d);
  const priced = cat.materials.filter(m => num(m.price) > 0 && !/foam|wood|legs/i.test(m.type || ''));
  let range = '';
  if (priced.length > 1) {
    const lo = priced.reduce((a, m) => num(m.price) < num(a.price) ? m : a), hi = priced.reduce((a, m) => num(m.price) > num(a.price) ? m : a);
    const cl = M.bom(d.params, d.spec, rates, lo.price).cost, ch = M.bom(d.params, d.spec, rates, hi.price).cost;
    range = `<h3>Fabric range</h3><p class="note">Cheapest fabric (${esc(lo.name)}): cost ${money(cl)}. Dearest (${esc(hi.name)}): cost ${money(ch)}.</p>`;
  }
  return `<h3>Cost ${noteLink('k-cost')}</h3>${html}${range}<p class="note">Labour minutes, rates, overhead and margin are set on the <a class="info" href="#/rates">Rates</a> page and apply to every design.</p>`;
}

function revHTML(d) {
  const revs = (d.revisions || []).slice().reverse();
  return `<h3>Revisions</h3><p class="note">Save a revision before a big change so you can compare or go back.</p>
   <div class="bar"><input class="search" id="revnote" placeholder="What changed? e.g. deeper seat for lounge feel"><button class="btn main" type="button" data-a="snap2">Save revision</button></div>
   ${revs.length ? revs.map(r => { const ch = M.diff(r, d); return `<div class="rev"><div class="meta"><b>${esc(r.label || 'Revision')}</b><span>${day(r.at)}</span></div>
    ${r.note ? `<p style="margin:0">${esc(r.note)}</p>` : ''}
    ${ch.length ? `<ul class="diff">${ch.slice(0, 12).map(x => `<li>${esc(x.label)}: <b>${esc(x.from)}</b> now ${esc(x.to)}</li>`).join('')}${ch.length > 12 ? `<li>and ${ch.length - 12} more</li>` : ''}</ul>` : '<p class="note">Same as the current design.</p>'}
    <div class="bar" style="margin:8px 0 0"><button class="btn sm" type="button" data-restore="${r.id}">Restore this</button><button class="btn ghost sm" type="button" data-delrev="${r.id}">Remove</button></div></div>`; }).join('') : '<p class="note">No revisions yet.</p>'}`;
}
function snapshot(d, note) {
  d.revisions = d.revisions || [];
  d.revisions.push({ id: uid(), at: Date.now(), label: 'R' + (d.revisions.length + 1), note: note || '', params: clean(d.params), spec: clean(d.spec) });
  if (d.revisions.length > 30) d.revisions.shift();
  saveDesign(d); toast('Revision ' + d.revisions[d.revisions.length - 1].label + ' saved');
}

// live edits
document.addEventListener('input', e => {
  const t = e.target; if (!cur) return;
  if (t.dataset.p) {
    const k = t.dataset.p; if (t.tagName === 'SELECT') return;
    if (t.value === '' || isNaN(+t.value)) return;
    cur.params[k] = +t.value;  // kept as typed; drawings and maths use a range-checked copy
    paramsChanged();
  } else if (t.dataset.s && t.tagName !== 'SELECT') {
    const k = t.dataset.s; cur.spec[k] = t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value;
    if (k === 'fabricHex') drawViews(view3d === '3d');
    saveSoon(cur);
  } else if (t.dataset.b && t.tagName !== 'SELECT') {
    cur[t.dataset.b] = t.value; saveSoon(cur);
    if (t.dataset.b === 'name' || t.dataset.b === 'code') { const h = $('.dhead h1'); if (h) h.innerHTML = `<span class="code">${esc(cur.code || cur.params.type)} · ${esc(cur.status)}</span>${esc(cur.name)}`; }
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (cur && t.dataset.p) {
    const k = t.dataset.p;
    if (t.tagName === 'SELECT') {
      cur.params[k] = t.value;
      if (k === 'type') { const d0 = M.defaultParams(t.value); cur.params.seats = d0.seats; cur.params.W = d0.W; }
      cur.params = M.norm(cur.params); paramsChanged(); renderTab();
    } else { cur.params[k] = M.norm(cur.params)[k]; t.value = cur.params[k]; paramsChanged(); }
  } else if (cur && t.dataset.s && t.tagName === 'SELECT') {
    const k = t.dataset.s;
    if (k === 'fabricPick') { const m = matOf(cur.spec.fabricMat), c = m && m.colors[+t.value]; if (c) { cur.spec.fabricColour = c.n; cur.spec.fabricHex = c.h; } }
    else if (k === 'railroad') cur.spec.railroad = !!t.value;
    else {
      cur.spec[k] = t.value;
      if (k === 'fabricMat') { const m = matOf(t.value), c = m && (m.colors || [])[0]; if (c) { cur.spec.fabricColour = c.n; cur.spec.fabricHex = c.h; } }
    }
    saveSoon(cur); renderTab(); drawViews(view3d === '3d');
  } else if (cur && t.dataset.b && t.tagName === 'SELECT') { cur[t.dataset.b] = t.value; saveSoon(cur); const h = $('.dhead .code'); if (h) h.textContent = (cur.code || cur.params.type) + ' · ' + cur.status; }
  else if (cur && t.id === 'addphoto' && t.files[0]) {
    try { const u = await shrink(t.files[0], 720); cur.photos = [...(cur.photos || []), u].slice(0, 6); await saveDesign(cur); renderTab(); } catch (err) { toast('That photo could not be read'); }
  }
});

/* ---------- tech pack ---------- */
function renderPack(id) {
  const d = designs.find(x => x.id === id); if (!d) { location.hash = '#/'; return; }
  const p = M.norm(d.params), s = d.spec, hex = s.fabricHex, m = matOf(s.fabricMat), eng = engTables(d), cost = costTables(d);
  const row = (k, v) => v === '' || v == null ? '' : `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
  $('#app').innerHTML = `
  <div class="bar noprint"><a class="btn ghost" href="#/d/${d.id}/shape">← Back to design</a><button class="btn main" type="button" data-a="print">Print or save PDF</button>
   <label class="chip" style="display:inline-flex;align-items:center;gap:6px"><input type="checkbox" id="pcost"${packCost ? ' checked' : ''}> Include cost</label></div>
  <article class="pack">
   <div class="hd"><div><h1>${esc(d.name)}</h1><p>${esc(d.code || '')} ${esc(p.type)} · ${esc(d.style || '')}</p></div>
    <div><p><b>Status:</b> ${esc(d.status)}</p><p><b>Revision:</b> ${esc((d.revisions || []).length ? d.revisions[d.revisions.length - 1].label : 'R0')}</p><p><b>Date:</b> ${day()}</p></div></div>
   ${d.brief || d.market ? `<h2>Design intent</h2>${d.market ? `<p><b>For:</b> ${esc(d.market)}</p>` : ''}<p style="white-space:pre-wrap">${esc(d.brief)}</p>` : ''}
   <h2>Drawings (cm)</h2><div class="dr"><div>${Dr.front(p, hex)}</div><div>${Dr.side(p, hex)}</div><div>${Dr.top(p, hex)}</div></div>
   <div class="cols"><div><h2>Key dimensions</h2><table class="t"><tbody>
    ${row('Overall W × D × H', `${p.W} × ${p.D} × ${p.H} cm`)}${row('Seat height / usable depth', `${p.seatH} / ${p.seatD} cm`)}${row('Back angle', p.backPitch + '°')}
    ${p.armStyle !== 'Armless' ? row('Arm', `${p.armStyle}, ${p.armW} cm wide, ${p.armH} cm high`) : row('Arm', 'Armless')}${row('Seats', `${p.seats} × ${p.seatStyle}`)}
    ${row('Back', `${p.backStyle}, cushion ${p.backCushT} cm`)}${row('Legs', `${p.legType}, ${p.legH} cm`)}
    ${p.type === 'L-shape' || p.type === 'Chaise sofa' ? row('Chaise', `${p.chaiseSide}, ${p.chaiseL} cm long`) : ''}</tbody></table></div>
   <div><h2>Specification</h2><table class="t"><tbody>
    ${row('Frame', `${s.timber}, ${s.section}; ${s.ply}`)}${row('Joinery', s.joinery)}${row('Suspension', s.suspension)}
    ${row('Foam', `Seat ${s.seatFoam}${s.topper ? ' + ' + s.topper + ' topper' : ''}, back ${s.backFoam}, arms ${s.armFoam}`)}${row('Wrap / back fill', `${s.wrap}; ${s.backFill}`)}
    ${row('Fabric', (m ? m.name : '') + (s.fabricColour ? ' · ' + s.fabricColour : '') + `, ${s.rollW} cm roll${s.railroad ? ', railroaded' : ''}${num(s.repeat) ? ', repeat ' + s.repeat + ' cm' : ''}`)}
    ${row('Lining', s.lining)}${row('Leg finish', s.legFinish)}${row('Stitching', s.stitching)}${row('Notes', s.notes)}</tbody></table></div></div>
   <h2>Ergonomics</h2><table class="t"><tbody>${M.checks(p).map(c => `<tr><th>${esc(c.label)}</th><td>${c.value} ${c.unit} (guide ${esc(c.guide)})</td><td>${c.level === 'ok' ? 'OK' : c.level === 'warn' ? 'Check' : 'Fix'}</td></tr>`).join('')}</tbody></table>
   ${eng.html.replace(/<button[^>]*data-note[^>]*>[^<]*<\/button>/g, '')}
   ${packCost ? `<h2>Bill of materials and cost</h2>${cost.html.replace(/<a class="info"[^>]*>[^<]*<\/a>/g, '')}` : ''}
   ${(d.photos || []).length ? `<h2>References</h2><div class="photos">${d.photos.map(u => `<figure><img src="${u}" alt=""></figure>`).join('')}</div>` : ''}
  </article>`;
}
document.addEventListener('change', e => { if (e.target.id === 'pcost') { packCost = e.target.checked; renderPack(location.hash.split('/')[2]); } });

/* ---------- knowledge ---------- */
const allNotes = () => [...notes.map(n => ({ ...n, own: true })), ...(window.MD_NOTES || [])];
function renderKnow() {
  const q = knowQ.toLowerCase(), all = allNotes(), topics = ['All', ...new Set(all.map(n => n.topic).filter(Boolean))];
  const list = all.filter(n => (knowTopic === 'All' || n.topic === knowTopic) && (!q || (n.title + ' ' + n.body + ' ' + n.topic).toLowerCase().includes(q)));
  $('#app').innerHTML = `<div class="bar"><input class="search" id="kq" type="search" placeholder="Search foam, frame, Martindale…" value="${esc(knowQ)}" aria-label="Search knowledge">
   <div class="chips">${topics.map(t => `<button type="button" class="chip" data-kt="${esc(t)}" aria-pressed="${t === knowTopic}">${esc(t)}</button>`).join('')}</div></div>
   <div class="notes">${list.map(n => `<a class="ncard" href="#/know/${n.id}"><span class="pill">${esc(n.topic || 'Note')}${n.own ? ' · mine' : ''}</span><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p></a>`).join('') || '<p class="note">Nothing matches.</p>'}</div>
   <p class="note">Starter notes are general guide values. Add your own lessons, supplier facts and test results with the + button.</p>`;
}
function renderNote(id, edit) {
  const n = allNotes().find(x => x.id === id);
  if (!n && id !== 'new') { location.hash = '#/know'; return; }
  if (edit || id === 'new') {
    const x = n || { id: 'new', title: '', topic: '', body: '', img: '' };
    $('#app').innerHTML = `<article class="article"><h1>${id === 'new' ? 'New note' : 'Edit note'}</h1><form id="notef" class="form" data-id="${esc(x.id)}">
     <label class="f wide">Title<input id="nt1" required value="${esc(x.title)}"></label>
     <label class="f">Topic<input id="nt2" list="topics" value="${esc(x.topic)}"><datalist id="topics">${[...new Set(allNotes().map(n => n.topic))].map(t => `<option value="${esc(t)}">`).join('')}</datalist></label>
     <label class="f wide">Note<textarea id="nt3" style="min-height:220px">${esc(x.body)}</textarea></label>
     <label class="f wide">Photo<input type="file" id="nt4" accept="image/*"></label>${imgOk(x.img) ? `<img src="${x.img}" alt="" style="max-width:200px;border-radius:10px">` : ''}
     <div class="foot wide" style="display:flex;gap:10px;flex-wrap:wrap">${x.own ? `<button class="btn danger" type="button" data-delnote="${esc(x.id)}">Delete</button>` : ''}<a class="btn ghost" href="#/know${x.own ? '/' + x.id : ''}">Cancel</a><button class="btn main" type="submit">Save note</button></div></form></article>`;
    return;
  }
  $('#app').innerHTML = `<div class="bar"><a class="btn ghost sm" href="#/know">← Knowledge</a></div><article class="article"><span class="pill">${esc(n.topic || 'Note')}${n.own ? ' · mine' : ' · starter note'}</span><h1>${esc(n.title)}</h1>
   <div class="text">${esc(n.body)}</div>${imgOk(n.img) ? `<img src="${n.img}" alt="">` : ''}
   <div class="bar" style="margin-top:16px">${n.own ? `<a class="btn" href="#/know/${n.id}/edit">Edit</a>` : `<button class="btn" type="button" data-copynote="${n.id}">Copy to my notes to edit</button>`}</div></article>`;
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'notef') return; e.preventDefault();
  const id = e.target.dataset.id, old = notes.find(x => x.id === id);
  const n = { id: old ? old.id : uid(), title: $('#nt1').value.trim(), topic: $('#nt2').value.trim(), body: $('#nt3').value, img: old ? old.img || '' : '', created: old ? old.created : Date.now() };
  const f = $('#nt4').files[0]; if (f) { try { n.img = await shrink(f, 900); } catch (err) { toast('That photo could not be read'); } }
  await saveNote(n); location.hash = '#/know/' + n.id;
});

/* ---------- rates ---------- */
function renderRates() {
  const r = rates, c = esc(r.currency || 'RM'), inp = (label, path, v) => `<label class="f">${label}<input data-r="${path}" type="number" inputmode="decimal" step="any" min="0" value="${esc(v)}"></label>`;
  $('#app').innerHTML = `<article class="article" style="max-width:900px"><h1>Rates and prices</h1>
   <p class="note">Your supplier prices and shop rates. Every design's cost uses these. Blank means not set yet.</p>
   <div class="pbody" style="padding:0"><h3>General</h3><div class="form"><label class="f">Currency<input data-r="currency" value="${c}"></label>${inp('Labour per hour', 'labourHr', r.labourHr)}${inp('Overhead %', 'overhead', r.overhead)}${inp('Target margin %', 'margin', r.margin)}</div>
   <h3>Frame and suspension</h3><div class="form">${inp('Timber per metre', 'timberM', r.timberM)}${inp('Plywood per sheet', 'plySheet', r.plySheet)}${inp('Zigzag spring per metre', 'springM', r.springM)}${inp('Webbing per metre', 'webM', r.webM)}${inp('Pocket spring unit', 'pocket', r.pocket)}</div>
   <h3>Foam per m³ ${noteLink('k-foam')}</h3><div class="form">${M.DENS.map(k => inp(k, 'foam.' + k, (r.foam || {})[k] ?? '')).join('')}</div>
   <h3>Cover and hardware</h3><div class="form">${inp('Fibre wrap per m²', 'wrapM2', r.wrapM2)}${inp('Lining per m²', 'liningM2', r.liningM2)}${inp('Default fabric per metre', 'fabricM', r.fabricM)}${inp('Leg (each)', 'leg', r.leg)}${inp('Sundries per sofa', 'misc', r.misc)}</div>
   <h3>Labour minutes per sofa</h3><div class="form">${M.STAGES.map(([k, l]) => inp(l, 'mins.' + k, (r.mins || {})[k] ?? '')).join('')}</div>
   <p class="note">Starting minutes are rough guesses for a 3-seater. Time a real build and correct them.</p></div></article>`;
}
let rateT = null;
document.addEventListener('input', e => {
  const k = e.target.dataset.r; if (!k) return;
  const v = k === 'currency' ? e.target.value : (e.target.value === '' ? '' : +e.target.value);
  if (k.includes('.')) { const [a, b] = k.split('.'); rates[a] = Object.assign({}, rates[a], { [b]: v }); } else rates[k] = v;
  clearTimeout(rateT); rateT = setTimeout(saveRates, 600);
});

/* ---------- clicks ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,[data-a]'); if (!t) return;
  const a = t.dataset.a;
  if (t.dataset.view) { view3d = t.dataset.view; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view3d)); Dr.close3D(); drawViews(true); return; }
  if (t.dataset.st) { listStatus = t.dataset.st; renderList(); return; }
  if (t.dataset.kt) { knowTopic = t.dataset.kt; renderKnow(); return; }
  if (t.dataset.note) { location.hash = '#/know/' + t.dataset.note; return; }
  if (t.dataset.delphoto && cur) { cur.photos.splice(+t.dataset.delphoto, 1); await saveDesign(cur); renderTab(); return; }
  if (t.dataset.restore && cur) { const r = cur.revisions.find(x => x.id === t.dataset.restore); if (!r) return; snapshot(cur, 'Before restoring ' + r.label); cur.params = M.norm(clean(r.params)); cur.spec = Object.assign(M.defaultSpec(), clean(r.spec)); await saveDesign(cur); renderDesign(cur.id, 'rev'); toast(r.label + ' restored. The previous state was saved as a revision.'); return; }
  if (t.dataset.delrev && cur) { cur.revisions = cur.revisions.filter(x => x.id !== t.dataset.delrev); await saveDesign(cur); renderTab(); return; }
  if (t.dataset.copynote) { const n = window.MD_NOTES.find(x => x.id === t.dataset.copynote); const c = { id: uid(), title: n.title, topic: n.topic, body: n.body, img: '', created: Date.now() }; await saveNote(c); location.hash = '#/know/' + c.id + '/edit'; return; }
  if (t.dataset.delnote) { await removeNote(t.dataset.delnote); location.hash = '#/know'; toast('Note deleted'); return; }
  if (t.id === 'fab') { if (location.hash.startsWith('#/know')) location.hash = '#/know/new'; else openNew(); return; }
  if (a === 'new') openNew();
  if (a === 'snap' && cur) snapshot(cur, '');
  if (a === 'snap2' && cur) { snapshot(cur, ($('#revnote') || {}).value || ''); renderTab(); }
  if (a === 'print') window.print();
  if (a === 'dmore' && cur) dialog(`<h2>${esc(cur.name)}</h2><div style="display:grid;gap:10px">
    <button class="btn" type="button" data-a="dup">Duplicate as a new design</button>
    <button class="btn danger" type="button" data-a="delask">Delete this design</button></div><div class="foot"><button class="btn ghost" type="button" data-close>Close</button></div>`);
  if (a === 'dup' && cur) { const d = newDesign(cur.name + ' copy', cur.params, cur.spec); Object.assign(d, { style: cur.style, market: cur.market, target: cur.target, brief: cur.brief, photos: [...(cur.photos || [])] }); await saveDesign(d); closeDialog(); location.hash = '#/d/' + d.id + '/shape'; }
  if (a === 'delask' && cur) dialog(`<h2>Delete ${esc(cur.name)}?</h2><p class="note">The design, its revisions and photos are removed. Download a backup first if unsure.</p><div class="foot"><button class="btn ghost" type="button" data-close>Keep</button><button class="btn danger" type="button" data-a="delyes">Delete</button></div>`);
  if (a === 'delyes' && cur) { const n = cur.name; await removeDesign(cur.id); cur = null; closeDialog(); location.hash = '#/'; toast(n + ' deleted'); }
  if (a === 'backup') { const b = new Blob([JSON.stringify({ app: 'morosa-designer', version: 1, saved: new Date().toISOString(), designs, notes, rates })], { type: 'application/json' }), l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'morosa-designer-backup-' + new Date().toISOString().slice(0, 10) + '.json'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000); closeDialog(); }
  if (a === 'signin') showLogin();
  if (a === 'signout') { auth && auth.signOut(); closeDialog(); }
});
$('#menuBtn').addEventListener('click', () => dialog(`<h2>Menu</h2>
  <p class="note">${mode === 'online' ? 'Signed in as ' + esc(auth.currentUser.email) + '. Designs sync online.' : 'Designs are saved on this device.'} ${cat.materials.length} materials and ${cat.sofas.length} catalog sofas available.</p>
  <div style="display:grid;gap:10px;margin-top:12px">
   <button class="btn" type="button" data-a="backup">Download backup</button>
   <label class="btn" style="cursor:pointer">Restore from backup<input type="file" id="restore" accept="application/json,.json" hidden></label>
   <a class="btn" href="../../">Open the catalog app</a>
   ${auth && !auth.currentUser ? '<button class="btn main" type="button" data-a="signin">Sign in to sync</button>' : ''}
   ${auth && auth.currentUser ? '<button class="btn danger" type="button" data-a="signout">Sign out</button>' : ''}</div>
  <div class="foot"><button class="btn ghost" type="button" data-close>Close</button></div>`));
document.addEventListener('change', async e => {
  if (e.target.id !== 'restore' || !e.target.files[0]) return;
  try {
    const d = JSON.parse(await e.target.files[0].text());
    if (d.app !== 'morosa-designer') throw new Error('not a Morosa Designer backup');
    for (const x of d.designs || []) if (x && x.id && x.params) await saveDesign(x, true);
    for (const x of d.notes || []) if (x && x.id && x.title) await saveNote(x);
    if (d.rates && typeof d.rates === 'object') { rates = Object.assign(M.defaultRates(), d.rates); await saveRates(); }
    closeDialog(); route(); toast((d.designs || []).length + ' designs restored');
  } catch (err) { toast('Restore failed: ' + err.message); }
});

/* ---------- sign in and sync ---------- */
function showLogin(msg) {
  dialog(`<h2>Sign in</h2><p class="note">Use the same email and password as the Lukman Morosa catalog.</p>
   <form id="login" class="form"><label class="f wide">Email<input id="lem" type="email" autocomplete="username" required></label>
   <label class="f wide">Password<input id="lpw" type="password" autocomplete="current-password" required></label>
   <p class="note warn wide" id="lmsg">${esc(msg || '')}</p>
   <div class="foot wide"><button class="btn ghost" type="button" data-close>Use on this device only</button><button class="btn main" type="submit">Sign in</button></div></form>`);
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'login') return; e.preventDefault(); $('#lmsg').textContent = 'Signing in…';
  try { await auth.signInWithEmailAndPassword($('#lem').value.trim(), $('#lpw').value); closeDialog(); }
  catch (err) { $('#lmsg').textContent = err.code === 'auth/network-request-failed' ? 'No internet connection.' : 'Wrong email or password.'; }
});
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('library did not load')); document.head.appendChild(s); }); }
const RULES = `match /{section}/{id} { allow read, write: if request.auth != null && section in ['sofas', 'materials', 'settings', 'quotes', 'designs']; }`;
let unsubs = [], moved = false;
function goOnline(user) {
  unsubs.forEach(u => u()); unsubs = [];
  if (!user) { mode = 'local'; syncMsg = 'Designs are saved on this device. <button class="info" type="button" data-a="signin">Sign in</button> to sync them with your other devices.'; renderSync(); return; }
  unsubs.push(db.collection('materials').onSnapshot(sn => { cat.materials = sn.docs.map(x => ({ ...x.data(), id: x.id })); softRefresh(); }, () => {}));
  unsubs.push(db.collection('sofas').onSnapshot(sn => { cat.sofas = sn.docs.map(x => ({ ...x.data(), id: x.id })); }, () => {}));
  unsubs.push(db.collection('designs').onSnapshot(async sn => {
    const first = mode !== 'online'; mode = 'online'; syncMsg = '';
    const ds = [], ns = []; let r = null;
    sn.docs.forEach(x => { const v = { ...x.data(), id: x.id }; if (v.kind === 'note') ns.push(v); else if (v.kind === 'rates') r = v; else if (v.kind === 'design') ds.push(v); });
    if (first && !moved) {
      moved = true;  // move designs made on this device before signing in
      const up = designs.filter(d => !ds.some(x => x.id === d.id)), upn = notes.filter(n => !ns.some(x => x.id === n.id));
      for (const d of up) await saveDesign(d, true); for (const n of upn) await saveNote(n);
      if (!r && Object.values(rates).some(v => v !== '' && typeof v !== 'object')) await saveRates();
      if (up.length || upn.length) toast(`Moved online: ${up.length} designs, ${upn.length} notes`);
      if (up.length || upn.length) return;
    }
    designs = ds.map(d => ({ ...d, params: M.norm(d.params), spec: Object.assign(M.defaultSpec(), d.spec) })); notes = ns;
    if (r) { const { kind, id, ...rest } = r; rates = Object.assign(M.defaultRates(), rest); }
    keepLocal(); renderSync(); softRefresh();
  }, err => {
    mode = 'local';
    syncMsg = err && err.code === 'permission-denied'
      ? `Signed in, but online saving for designs is not switched on yet, so designs stay on this device. In Firebase, Firestore, Rules, add <code>'designs'</code> to the list of sections, then Publish:<br><code>${esc(RULES)}</code>`
      : 'Could not reach the online designs. Working on this device for now.';
    renderSync();
  }));
}
// Re-render list-type screens when data arrives, but never while the person is typing in a design.
function softRefresh() {
  const h = location.hash;
  if (h === '' || h === '#/' || h === '#') renderList();
  else if (h.startsWith('#/know') && !h.endsWith('/edit') && h !== '#/know/new') route();
  else if (h.startsWith('#/d/') && cur) {
    const fresh = designs.find(x => x.id === cur.id);
    if (fresh && fresh !== cur && !pending && !document.activeElement.closest('.pbody')) { cur = fresh; drawViews(); renderTab(); }
  }
}

/* ---------- boot ---------- */
(async () => {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  designs = ((await KV.get('designs')) || []).map(d => ({ ...d, params: M.norm(d.params), spec: Object.assign(M.defaultSpec(), d.spec) }));
  notes = (await KV.get('notes')) || [];
  const r = await KV.get('rates'); if (r) rates = Object.assign(M.defaultRates(), r);
  // What the catalog app saved on this device (used when not signed in).
  try { cat.materials = (await CATKV.get('materials')) || []; cat.sofas = (await CATKV.get('sofas')) || []; } catch (e) {}
  route();
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey) return;
  try { for (const f of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js']) await loadScript('https://www.gstatic.com/firebasejs/10.12.2/' + f); }
  catch (e) { syncMsg = 'Offline: designs are saved on this device and will sync when you are back online.'; renderSync(); return; }
  if (!firebase.apps.length) firebase.initializeApp(cfg);
  auth = firebase.auth(); db = firebase.firestore();
  try { await db.enablePersistence({ synchronizeTabs: true }); } catch (e) {}
  auth.onAuthStateChanged(goOnline);
})();
})();
