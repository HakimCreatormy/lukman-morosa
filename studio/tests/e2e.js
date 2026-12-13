/* End-to-end smoke test in a real browser (Playwright + Chromium).
   Serve the repository root, then run:
     python3 -m http.server 8123 &
     node designer/tests/e2e.js http://127.0.0.1:8123/designer/ [screenshot-dir]
   Exits non-zero on the first failure. */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://127.0.0.1:8123/designer/';
const SHOTS = process.argv[3] || '';
const errors = [];
let step = '';
const ok = (cond, msg) => { if (!cond) throw new Error(`[${step}] ${msg}`); console.log('  ✓', msg); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false }); };
  const toast = async () => (await page.textContent('#toast')) || '';
  const go = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(250); };

  try {
    step = 'boot';
    await page.goto(BASE);
    await page.waitForSelector('.nav a');
    await page.waitForFunction(() => window.MD && MD.store && MD.store.models);
    ok((await page.textContent('.nav')).includes('Utama'), 'default language is Bahasa Melayu');
    const n0 = await page.evaluate(() => MD.store.models.length);
    ok(n0 >= 2, `first run imported catalog sofas (${n0})`);
    ok(await page.evaluate(() => MD.store.models.every((m) => m.revisions[0].kind === 'import')), 'imported models carry an import revision');
    await shot('01-dashboard');

    step = 'new model';
    await page.click('button[data-act=newModel] >> nth=0');
    await page.fill('.modal input[name=name]', 'Test Sofa');
    await page.fill('.modal input[name=code]', 'T-01');
    await page.selectOption('.modal select[name=category]', '3-seater');
    await page.click('.modal button[type=submit]');
    await page.waitForSelector('#sec-overview');
    const id = await page.evaluate(() => MD.params.id);
    ok(!!id, 'model created and opened');

    step = 'dimensions';
    await page.click('#sec-dims button[data-act=edit]');
    const dims = { overallW: 220, overallD: 95, overallH: 85, seatH: 46, seatD: 56, seatW: 180, seatPitch: 5, backAngle: 105, armH: 44, armW: 15, legH: 12 };
    for (const [k, v] of Object.entries(dims)) await page.fill(`#sec-dims [data-k="dims.${k}"]`, String(v));
    await page.fill('#sec-dims [data-why]', 'first measurement');
    await page.click('#sec-dims button[data-act=save]');
    await page.waitForTimeout(300);
    ok((await toast()).includes('R1'), 'save created revision R1');
    ok(await page.isVisible('.checks li.error'), 'arm below seat is flagged as an error');
    ok(await page.isVisible('#sec-overview svg.draw'), 'side profile drawn from dimensions');
    ok(await page.evaluate(() => MD.store.model(MD.params.id).revisions.at(-1).why === 'first measurement'), 'revision keeps the reason');
    await shot('02-model-overview');

    step = 'standards';
    await go('#/standards');
    await page.click('button[data-act=foamEdit]');
    await page.fill('.modal input[name=name]', 'HR 35');
    await page.fill('.modal input[name=density]', '35');
    await page.fill('.modal input[name=price]', '20');
    await page.click('.modal button[type=submit]');
    await page.waitForTimeout(200);
    await page.fill('[data-k="wastage.foam"]', '10');
    await page.fill('[data-dim="seatH"]', '44');
    await page.waitForTimeout(700);
    ok(await page.evaluate(async () => (await MD.db.meta('standards')).wastage.foam === 10), 'standards autosaved to IndexedDB');
    await shot('03-standards');

    step = 'cushions';
    await go('#/m/' + id);
    await page.click('#sec-cushions button[data-act=edit]');
    await page.click('#sec-cushions button[data-act=rowAdd]');
    await page.fill('#sec-cushions [data-k="cushions.0.name"]', 'Seat cushion');
    await page.fill('#sec-cushions [data-k="cushions.0.qty"]', '3');
    await page.fill('#sec-cushions [data-k="cushions.0.w"]', '60');
    await page.fill('#sec-cushions [data-k="cushions.0.d"]', '60');
    const fid = await page.evaluate(() => MD.store.standards.foams[0].id);
    await page.selectOption('#sec-cushions [data-k="cushions.0.layers.0.foamId"]', fid);
    await page.fill('#sec-cushions [data-k="cushions.0.layers.0.t"]', '10');
    await page.waitForTimeout(100);
    ok((await page.textContent('[data-out="cush-0"]')).includes('0.108'), 'live foam volume 0.108 m³');
    await page.click('#sec-cushions button[data-act=save]');
    await page.waitForTimeout(300);
    ok((await page.textContent('#sec-cushions')).includes('75.60'), 'cushion cost RM 75.60 from foam grade');
    ok(await page.isVisible('.checks li.warn'), 'seat height off own standard is flagged');

    step = 'cost';
    await page.click('#sec-cost button[data-act=edit]');
    await page.click('#sec-cost button[data-act=foamLines]');
    await page.click('#sec-cost button[data-act=rowAdd]');
    await page.fill('#sec-cost [data-k="cost.lines.1.item"]', 'Frame set');
    await page.selectOption('#sec-cost [data-k="cost.lines.1.group"]', 'frame');
    await page.fill('#sec-cost [data-k="cost.lines.1.qty"]', '1');
    await page.fill('#sec-cost [data-k="cost.lines.1.unitCost"]', '300');
    await page.fill('#sec-cost [data-k="cost.margin"]', '40');
    await page.waitForTimeout(100);
    await page.click('#sec-cost button[data-act=save]');
    await page.waitForTimeout(300);
    const sum = await page.evaluate(() => MD.engine.costSummary(MD.store.model(MD.params.id).cost, MD.store.standards));
    ok(Math.abs(sum.total - (75.6 * 1.1 + 300)) < 0.01, `cost total ${sum.total.toFixed(2)} = foam with 10% wastage + frame`);
    ok(Math.abs(sum.target - sum.total / 0.6) < 0.01, 'price at 40% margin');

    step = 'sketch';
    await page.click('button[data-act=mediaSketch]');
    await page.waitForSelector('.sk canvas.ink');
    const box = await page.locator('.sk canvas.ink').boundingBox();
    await page.mouse.move(box.x + 40, box.y + 40);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + 40 + i * 15, box.y + 40 + i * 8);
    await page.mouse.up();
    await shot('04-sketch');
    await page.click('.sk button[data-k=save]');
    // PNG encoding of the 2000×1500 canvas is slow in headless Chromium (software rendering): wait for the editor to close
    await page.waitForSelector('.sk', { state: 'detached', timeout: 15000 });
    await page.waitForTimeout(300);
    ok(await page.evaluate(async () => (await MD.db.byOwner(MD.params.id)).some((x) => x.kind === 'sketch' && x.strokes.length === 1)), 'sketch saved with vector strokes');

    step = 'duplicate + compare';
    await page.click('button[data-act=duplicate]');
    await page.fill('.modal input[name=code]', 'T-02');
    await page.click('.modal button[type=submit]');
    await page.waitForTimeout(500);
    const id2 = await page.evaluate(() => MD.params.id);
    ok(id2 && id2 !== id, 'duplicate opened as a new model');
    ok(await page.evaluate(async () => (await MD.db.byOwner(MD.params.id)).length === 1), 'sketch copied to the duplicate');
    await page.click('#sec-dims button[data-act=edit]');
    await page.fill('#sec-dims [data-k="dims.seatD"]', '60');
    await page.click('#sec-dims button[data-act=save]');
    await page.waitForTimeout(300);
    await go(`#/compare/${id}/${id2}`);
    ok(await page.isVisible('table.cmp tr.diff'), 'compare shows differences');
    ok((await page.textContent('table.cmp')).includes('+4'), 'compare shows numeric delta');
    await shot('05-compare');

    step = 'notes';
    await go('#/n/new?model=' + id);
    await page.fill('[data-k=title]', 'Rubberwood seat rail');
    await page.fill('[data-k=body]', '# Lesson\n- use **corner blocks**\n- check MC');
    await page.check('[data-k=pinned]');
    await page.click('[data-noteform] button[type=submit]');
    await page.waitForTimeout(300);
    ok(await page.isVisible('.note-body h3'), 'note body renders heading');
    await go('#/');
    ok((await page.textContent('.view')).includes('Rubberwood seat rail'), 'pinned note on Dashboard');

    step = 'calculators';
    await go('#/calc/fabric');
    await page.fill('[data-k=width]', '140');
    await page.fill('[data-k="pieces.0.w"]', '70');
    await page.fill('[data-k="pieces.0.h"]', '50');
    await page.fill('[data-k="pieces.0.qty"]', '2');
    await page.waitForTimeout(100);
    ok(await page.isVisible('.layout-svg svg'), 'fabric layout drawn');
    await page.click('button[data-act=save]');
    await page.click('.modal button[type=submit]');
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => MD.store.calcs.length === 1), 'calculation saved');
    await shot('06-fabric');
    await go('#/calc/convert');
    await page.fill('[data-conv=cm_in][data-dir=f]', '2.54');
    ok((await page.inputValue('[data-conv=cm_in][data-dir=r]')) === '1', 'converter 2.54 cm = 1 in');

    step = 'print';
    await go('#/m/' + id);
    await page.click('button[data-act=print]');
    await page.check('.modal input[name=cost]');
    await page.click('.modal button[type=submit]');
    await page.waitForTimeout(500);
    ok(await page.evaluate(() => window.__printed === 1 && MD.$('#print .tp-head') !== null), 'tech pack built and print called');

    step = 'language + theme';
    await go('#/more');
    await page.click('button[data-p=lang][data-v=en]');
    ok((await page.textContent('.nav')).includes('Dashboard'), 'switched to English');
    await page.click('button[data-p=theme][data-v=dark]');
    ok((await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark', 'dark theme');
    await page.click('button[data-act=textSize][data-d="10"]');
    ok((await page.evaluate(() => document.documentElement.style.fontSize)) === '17.6px', 'text size 110%');
    await shot('07-more-dark');

    step = 'backup round trip';
    const counts = await page.evaluate(async () => ({ m: MD.store.models.length, n: MD.store.notes.length, media: await MD.db.count('media') }));
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button[data-act=exportAll]')]);
    const file = path.join(require('os').tmpdir(), 'md-backup-test.json');
    await dl.saveAs(file);
    const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok(backup.app === 'morosa-designer' && backup.stores.models.length === counts.m, 'backup file holds all models');
    await page.evaluate(async () => { await MD.store.deleteModel(MD.store.models[0].id); });
    const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('button[data-act=importAll]')]);
    await fc.setFiles(file);
    const [safety] = await Promise.all([page.waitForEvent('download'), page.click('.modal button[type=submit]')]);
    ok(!!safety, 'safety backup downloaded before restore');
    await page.waitForTimeout(800);
    const after = await page.evaluate(async () => ({ m: MD.store.models.length, n: MD.store.notes.length, media: await MD.db.count('media') }));
    ok(after.m === counts.m && after.n === counts.n && after.media === counts.media, `restore brought back everything (${JSON.stringify(after)})`);

    step = 'reload keeps data';
    await page.reload();
    await page.waitForFunction(() => window.MD && MD.store && MD.store.models.length > 0);
    ok((await page.evaluate(() => MD.store.models.length)) === counts.m, 'data survives reload');
    ok((await page.evaluate(() => MD.store.model(MD.store.models.find((m) => m.code === 'T-01').id).revisions.length)) >= 4, 'revision history survives');

    step = 'desktop layout';
    await page.setViewportSize({ width: 1280, height: 860 });
    await go('#/models');
    await shot('08-library-desktop');
    await go('#/m/' + id);
    await shot('09-model-desktop');

    step = 'errors';
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    console.log('\nALL PASSED');
    await browser.close();
  } catch (e) {
    console.error('\nFAILED:', e.message);
    if (errors.length) console.error('Console errors:', errors);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'failure.png') }).catch(() => {});
    await browser.close();
    process.exit(1);
  }
})();
