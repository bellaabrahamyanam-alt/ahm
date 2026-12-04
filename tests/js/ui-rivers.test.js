// Rivers tab (task rivers.md; frames s077, s078, s079, s068): static markup in index.html (regions tab-rivers, tpl-rivers); the script clones templates.
// Real browser (Chromium via Playwright, MapLibre stubbed). The select-rivers logic itself is also tested in node (layers.test.js).
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');

// ---- rule: the rivers code builds no markup from strings; the regions have no inline style or handler ----
test('ui-rivers: the rivers part of shapes.js builds no markup from strings; the regions have no inline style or handler, no <section> in a template', () => {
  const js = fs.readFileSync(path.join(ROOT, 'app/js/sidebar/shapes.js'), 'utf8');
  const part = js.slice(js.indexOf('// ---- the Rivers tab (T-057'));
  ok(part.length > 2000, 'found the rivers part');
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment/.test(part) && !/\besc\(/.test(part), 'no markup built in the rivers part');
  const find = js.slice(js.indexOf('async function shRiverFind'), js.indexOf('/** The found rivers on the map, in blue. */'));
  ok(!/innerHTML|insertAdjacentHTML/.test(find), 'nor in the river search');
  const html = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
  const region = (n) => html.slice(html.indexOf(`<!-- ahm:region ${n} -->`), html.indexOf(`<!-- /ahm:region ${n} -->`));
  const mine = region('tab-rivers') + region('tpl-rivers');
  ok(mine.length > 3000, 'found the regions');
  ok(!/\sstyle="/.test(mine) && !/\son[a-z]+="/.test(mine), 'no inline style, no inline handler');
  ok(!/<section/.test(region('tpl-rivers')) && !/<section/.test(region('tab-rivers')), 'no <section> (tab() hides every section of the panel)');
  const css = fs.readFileSync(path.join(ROOT, 'app/css/shapes.css'), 'utf8');
  const block = css.slice(css.indexOf('/* rivers (task rivers.md'));
  ok(block.split('\n').filter((l) => /\{/.test(l)).every((l) => /^(#side[ :]|@keyframes rv-|@starting-style|@supports)/.test(l)), 'every rivers rule starts with #side');
});

function playwright() {
  for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) {
    try {
      return require(p);
    } catch (e) {
      /* next */
    }
  }
  return null;
}
const STUB = `(function(){
 const p=new Proxy(function(){},{get:(t,k)=>{ if(k==='then')return undefined;
  if(k==='on'||k==='once')return (ev,a,b)=>{const f=typeof a==='function'?a:b; if(ev==='load'||ev==='style.load'||ev==='idle')setTimeout(()=>f&&f({}),0); return p;};
  if(k==='getZoom')return()=>6.5; if(k==='getPitch'||k==='getBearing')return()=>0; if(k==='getLayer'||k==='getSource')return()=>undefined; if(k==='queryRenderedFeatures')return()=>[];
  if(k==='getBounds')return()=>({getWest:()=>40,getEast:()=>48,getNorth:()=>42,getSouth:()=>36}); if(k==='getCanvas')return()=>({style:{},addEventListener(){},removeEventListener(){}});
  if(k==='getStyle')return()=>({layers:[],sources:{}}); if(k==='isStyleLoaded')return()=>true; if(k==='getLngLat')return()=>({lat:40,lng:44});
  return ()=>p; }, apply:()=>p, construct:()=>p});
 window.maplibregl={Map:function(){return p;},Marker:function(){return p;},Popup:function(){return p;},NavigationControl:function(){return {};},LngLatBounds:function(){return {extend(){return this;},isEmpty(){return true;}};}};
})();`;
const daisy = () => [process.env.AHM_DAISYUI_CSS, path.join(ROOT, 'app', 'node_modules', 'daisyui', 'daisyui.css'), '/tmp/ahm-ui/node_modules/daisyui/daisyui.css'].filter(Boolean).find((f) => fs.existsSync(f));

function scenario(name, fn) {
  test(name, async () => {
    const pw = playwright();
    if (process.env.AHM_NO_BROWSER || !pw) return console.log('    (browser tests skipped)');
    const S = await start();
    let browser;
    try {
      browser = await pw.chromium.launch();
    } catch (e) {
      await S.stop();
      return console.log('    (Chromium not available: skipped)');
    }
    const pg = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    pg.setDefaultTimeout(8000);
    const errs = [];
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push('console ' + m.text()));
    await pg.route('**/maplibre-gl*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '/* stand-in */' }));
    await pg.route((u) => !u.toString().startsWith(S.base) && !/maplibre-gl/.test(u.toString()), (r) => r.abort());
    const dz = daisy();
    if (dz) await pg.route('**/daisyui@*/daisyui.css', (r) => r.fulfill({ contentType: 'text/css', path: dz }));
    await pg.addInitScript(STUB);
    try {
      await pg.goto(S.base + '/');
      await pg.waitForTimeout(1200);
      await pg.evaluate(() => tab('rivers'));
      await fn(pg, S);
      eq([], errs, 'page errors');
    } finally {
      await browser.close();
      await S.stop();
    }
  });
}
const E = (pg, f, ...a) => pg.evaluate(f, ...a);

const SHAPE = (id, name, y, x0 = 44, x1 = 45) => ({ id, names: [{ lang: 'en', name }], type: 'waterway', color: '#1e88e5', opacity: 1, width: 3, label: false, source: '', date_from: null, date_to: null, series: null, certainty: null, sources: [], geometry: { type: 'LineString', coordinates: [[x0, y], [x1, y]] } });
const AREA = (id, name, type, b) => ({ ...SHAPE(id, name, 0), type, geometry: { type: 'Polygon', coordinates: [[[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]]] } });
const BASE_SHAPES = [SHAPE('r1', 'Debed', 41), SHAPE('r2', 'Aghstev', 40, 47, 48), SHAPE('r3', 'Arax', 39, 46, 46.5), AREA('a1', 'Lori', 'province', [44, 40.5, 45, 41.5]), AREA('a2', 'Syunik', 'province', [45.5, 38.8, 46.8, 39.8])];
const BASE = (id, name, y, x0 = 44.2, x1 = 44.8) => ({ id: 'b:' + id, name, geometry: { type: 'LineString', coordinates: [[x0, y], [x1, y + 0.1]] } });
// the map is a stand-in: it records what the Rivers tab asks of it; saving is a stand-in too
const SEED = (list) => {
  window.__rec = [];
  window.__base = [];
  window.__posts = [];
  Object.assign(AHM.map, { baseRivers: () => __base, highlightRivers: (ids) => __rec.push(['hl', ids.slice()]), selectBox: (on) => __rec.push(['box', on]), fitTo: (c) => __rec.push(['fit', c.length]), showPreview: (g) => __rec.push(['preview', !!g]) });
  window.postJSON = async (u, b) => (__posts.push({ u, b }), { id: b.id || 'new' });
  window.shCreate = async (b) => (__posts.push({ u: 'create', b }), 'new1');
  window.shReload = async () => {};
  window.lyReload = async () => {};
  shapes = list;
  shRenderList();
  rvSync();
};
const seed = (pg, extra = []) => pg.evaluate(SEED, [...BASE_SHAPES, ...extra]);
const rec = (pg, kind) => pg.evaluate((k) => __rec.filter((r) => r[0] === k).pop(), kind);
const box = (pg, b) => pg.evaluate((x) => AHM.emit('box:select', { bbox: x }), b);
const names = (pg, sel) => pg.locator(sel + ' .rv-name').allInnerTexts();
const OSM = (extra) => (r) =>
  r.fulfill({ contentType: 'application/json', body: JSON.stringify([
    { display_name: 'Akhurian, Armenia', osm_type: 'relation', osm_id: 1, type: 'river', addresstype: 'river', geojson: { type: 'LineString', coordinates: [[43.0, 40.0], [44.0, 40.0]] } },
    { display_name: 'Akhurian canal, Armenia', osm_type: 'way', osm_id: 2, type: 'canal', addresstype: 'canal', geojson: { type: 'LineString', coordinates: [[44.0, 40.0], [44.28, 40.0]] } },
    ...(extra || []),
  ]) });
const FAKE_DRAW = () => {
  window.__pts = [];
  window.__removed = 0;
  const ctl = { points: () => __pts, getGeometry: () => (__pts.length >= 2 ? { type: 'LineString', coordinates: __pts } : null), undo() { __pts.pop(); __cb(ctl.getGeometry()); }, remove() { __removed++; } };
  AHM.map.drawShape = (o, cb) => ((window.__cb = cb), ctl);
};
const CARD_SEED = () => {
  const D = (era, y) => ({ fmt: 'y', ts: dateToTs('y', { era, y }), mode: 'exact', ts_to: null });
  shapes[0].series = 'ser1';
  shapes[0].certainty = 'exact';
  shapes[0].sources = ['s1', 's2'];
  shapes[0].source = 'osm:relation/123';
  shapes[0].names = [{ lang: 'en', name: 'Debed' }, { lang: 'hy', name: 'Դեբեդ' }];
  shapes.push({ ...shapes[0], id: 'r1b', names: [{ lang: 'en', name: 'Debed' }], date_from: D('CE', 1233) });
  sources.push({ id: 's1', title: 'Hewsen', url: 'https://example.org/h', citation: 'book' }, { id: 's2', title: 'Atlas of Armenia' });
  layers.push({ id: 'L1', names: [{ lang: 'en', name: 'Capitals' }], color: '#5a7a2a' }, { id: 'L2', names: [{ lang: 'en', name: 'Trade routes' }] });
  lyMembers.L1 = new Set(['r1']);
  layerNotes.push({ id: 'n1', layer: 'r1', lang: 'en', title: 'Border river', date: null, text: 'Marked the frontier.' });
  shRenderList();
  shOpen('r1');
};
const card = (pg) => pg.locator('#rvRows > li.rv-opencard');

scenario('ui-rivers: the list (rows from a template, count, eye, Period bar replaced by the pinned Add river, empty state)', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  ok(await pg.locator('#rvTab').isVisible() && !(await pg.locator('#shIntro').isVisible()) && !(await pg.locator('#shAdd').isVisible()) && !(await pg.locator('#shList').isVisible()), 'the Rivers tab shows its own header; the Borders header, list and add panel are hidden');
  eq(['Aghstev', 'Arax', 'Debed'], await names(pg, '#rvRows'), 'by name');
  ok(/River · line/.test((await pg.locator('#rvRows > li').first().innerText()).replace(/\s+/g, ' ')), 'kind · line');
  eq('3 of 3 rivers', await pg.locator('#rvTotal').innerText());
  ok(await pg.locator('#rvIntro').isVisible() && await pg.locator('#rvPinList').isVisible() && /Add river/.test(await pg.locator('#rvAdd').innerText()), 'the intro and the pinned Add river bar');
  ok(!(await pg.locator('#foot').isVisible()), 'the Period bar gives way to the pinned bar');
  await pg.uncheck('#rvRows li[data-sid="r1"] [data-vis]', { force: true });
  ok(await E(pg, () => sh.hidden.has('r1')), 'the eye hides one river on the map');
  await pg.check('#rvRows li[data-sid="r1"] [data-vis]', { force: true });
  await pg.fill('#rvQ', 'zzz');
  ok(/No rivers match/.test(await pg.locator('#rvRowsEmpty').innerText()) && (await pg.locator('#rvRows > li').count()) === 0, 'the search finds nothing');
  await pg.fill('#rvQ', 'deb');
  eq('1 of 3 rivers', await pg.locator('#rvTotal').innerText());
  await pg.fill('#rvQ', '');
  await pg.click('#rvFit');
  eq(['fit', 6], await rec(pg, 'fit'), 'Fit zooms to the rivers in the list');
  await pg.evaluate(() => { shapes = []; shRenderList(); });
  ok(await pg.locator('#rvEmptyBlock').isVisible() && /No rivers yet/.test(await pg.locator('#rvEmptyBlock').innerText()) && !(await pg.locator('#rvCountRow').isVisible()), 'no rivers: the empty state and no count row');
  eq([], errs, 'no page errors');
});

scenario('ui-rivers: a click opens the card inline in the list (the dock stays closed); one row stands for the versions of a river', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  await pg.evaluate(CARD_SEED);
  ok((await card(pg).count()) === 1 && !(await pg.locator('#shDetail').isVisible()), 'the card is in the list, not in the dock');
  eq(['Aghstev', 'Arax'], await names(pg, '#rvRows > li[data-sid]:not([hidden])'), 'the open river\'s row gives way to its card');
  ok(!(await pg.locator('#rvIntro').isVisible()) && !(await pg.locator('#rvCountRow').isVisible()) && await pg.locator('#rvPinList').isVisible(), 'intro and count give way to the card; the Add river bar stays');
  const c = card(pg);
  ok(/Debed/.test(await c.locator('.rv-ctitle').innerText()) && /River · line · 2 versions/.test(await c.locator('.rv-cardhead').innerText()), 'name and kind · versions');
  ok(/DEBED/i.test(await c.locator('[data-aliases]').innerText()) && /ԴԵԲԵԴ|Դեբեդ/.test(await c.locator('[data-aliases]').innerText()) && /HY/.test(await c.locator('[data-aliases]').innerText()), 'all names with their language');
  eq(2, await c.locator('.rv-vchip').count());
  ok(/whole period/.test((await c.locator('.rv-vchip').first().innerText())) && (await c.locator('.rv-vchip.btn-primary[aria-current="true"]').count()) === 1, 'the open version is marked; no start date reads "whole period"');
  ok(/Certainty: Exact · Sources: Hewsen, Atlas of Armenia/.test((await c.locator('[data-ev]').innerText()).replace(/\s+/g, ' ')) && (await c.locator('[data-ev] a[href="https://example.org/h"]').count()) === 1, 'certainty and sources on one line, a link only where there is a URL');
  eq(7, await c.locator('.rv-swatch').count(), 'six colours and the custom one');
  ok(/Capitals/.test(await c.locator('[data-layers]').innerText()) && (await c.locator('#shAddLayer option').allInnerTexts()).join('|').includes('Trade routes') && !(await c.locator('#shAddLayer option').allInnerTexts()).join('|').includes('Capitals'), 'the layer it is in; the layers it can be added to');
  ok(/Border river/.test(await c.locator('[data-notes]').innerText()) && /Notes · 1/i.test(await c.innerText()), 'the note');
  eq('https://www.openstreetmap.org/relation/123', await c.locator('[data-osmlink]').getAttribute('href'));
  // a note is deleted after a confirm (frame: the trash icon beside the pencil)
  ok((await c.locator('[data-shact="delnote"]').count()) === 1 && (await c.locator('[data-shact="editnote"]').count()) === 1, 'a note has a pencil and a trash icon');
  await c.locator('[data-shact="delnote"]').click();
  await pg.waitForSelector('#ahm-confirm[open]');
  eq('Delete this note?', (await pg.locator('#ahm-confirm h3').innerText()).trim());
  await pg.click('#ahm-confirm .modal-action button[value="cancel"]');
  ok(!(await E(pg, () => __posts.some((x) => x.b && x.b.layer_note_delete))), 'Cancel sends nothing');
  await c.locator('[data-shact="delnote"]').click();
  await pg.waitForSelector('#ahm-confirm[open]');
  await pg.click('#ahm-confirm [data-ok]');
  await pg.waitForFunction(() => __posts.some((x) => x.b && x.b.layer_note_delete));
  eq({ layer_id: 'r1', id: 'n1' }, await E(pg, () => __posts.filter((x) => x.b && x.b.layer_note_delete).pop().b.layer_note_delete), 'the delete request names the river and the note');
  // the look writes the same requests as before
  await pg.locator('#shLabel').check();
  ok((await E(pg, () => __posts[__posts.length - 1])).b.label === true, 'the name checkbox is saved');
  await pg.click('.rv-swatch[data-color="#a63d2a"]');
  ok((await E(pg, () => __posts[__posts.length - 1])).b.color === '#a63d2a', 'a colour swatch is saved');
  await pg.locator('#shOp').fill('0.5');
  eq('50%', await pg.locator('#shOpVal').innerText());
  await pg.locator('#shWidth').fill('6');
  eq('6 px', await pg.locator('#shWidthVal').innerText());
  await pg.click('.rv-vchip:not(.btn-primary)');
  ok(await E(pg, () => sh.open === 'r1b'), 'a version chip opens that version');
  await pg.evaluate(() => shOpen('r1'));
  await pg.click('#rvRows [data-shact="fit"]');
  eq('fit', (await rec(pg, 'fit'))[0]);
  await pg.click('#rvRows [data-shact="close"]');
  ok((await card(pg).count()) === 0 && await pg.locator('#rvIntro').isVisible(), 'the chevron closes the card; the list is back');
  eq(['Aghstev', 'Arax', 'Debed'], await names(pg, '#rvRows > li[data-sid]:not([hidden])'), 'one row for Debed, not two');
  eq('3 of 3 rivers', await pg.locator('#rvTotal').innerText());
  eq([], errs, 'no page errors');
});

scenario('ui-rivers: a viewer who cannot edit: no look, no layers, no edit buttons, no Add river, the lock line', async (pg) => {
  await seed(pg);
  await pg.evaluate(CARD_SEED);
  await pg.evaluate(() => { AHM_CONFIG.canEdit = false; shOpen('r2'); shOpen('r1'); });
  const c = card(pg);
  ok(!(await c.locator('[data-lookblock]').isVisible()) && !(await c.locator('[data-layerblock]').isVisible()), 'no look, no layers');
  ok((await c.locator('[data-can]:visible').count()) === 0 && !(await c.locator('[data-shact="addnote"]').isVisible()) && (await c.locator('[data-shact="editnote"]').count()) === 0 && (await c.locator('[data-shact="delnote"]').count()) === 0, 'no edit, version, delete, note buttons');
  ok(await c.locator('[data-shact="fit"]').isVisible() && /Log in to change rivers/.test(await c.locator('[data-lock]').innerText()), 'Fit stays; the lock line');
  ok(!(await pg.locator('#rvPinList').isVisible()) && !(await pg.locator('#rvSelOpen').isVisible()), 'no Add river bar, no Select button');
});

scenario('ui-rivers: delete is a popover bar at the bottom of the panel, opened by a command button, anchored to the panel; only the open river stays (frame "delete")', async (pg) => {
  await seed(pg);
  await pg.evaluate(CARD_SEED);
  await pg.click('#rvRows [commandfor="rvConfirm"][command="show-popover"]');
  ok(await pg.locator('#rvConfirm').isVisible() && /Delete this river\?/.test(await pg.locator('#rvConfirm').innerText()) && !(await pg.locator('#rvPinList').isVisible()) && !(await pg.locator('#ahm-confirm[open]').count()), 'the bar replaces the Add river bar; no modal');
  ok(await E(pg, () => document.querySelector('#rvConfirm').matches(':popover-open')) && (await pg.locator('#rvRows > li[data-sid]:visible').count()) === 0, 'it is a native popover; the other rivers are hidden by CSS while it is open');
  await pg.waitForTimeout(350); // the bar slides in
  const box = await pg.locator('#rvConfirm').boundingBox(), side = await pg.locator('#side').boundingBox();
  ok(Math.abs(box.x - side.x) < 2 && Math.abs(box.x + box.width - (side.x + side.width)) < 2 && Math.abs(box.y + box.height - (side.y + side.height)) < 2, 'the bar is anchored to the bottom of the panel: ' + JSON.stringify({ box, side }));
  await pg.click('#rvDelNo');
  ok(!(await pg.locator('#rvConfirm').isVisible()) && await pg.locator('#rvPinList').isVisible(), 'Cancel puts the Add river bar back');
  await pg.click('#rvRows [commandfor="rvConfirm"][command="show-popover"]');
  await pg.keyboard.press('Escape');
  ok(!(await pg.locator('#rvConfirm').isVisible()), 'Escape cancels');
  await pg.click('#rvRows [commandfor="rvConfirm"][command="show-popover"]');
  await pg.click('#rvDelOk');
  await pg.waitForTimeout(200);
  const p = await E(pg, () => __posts.filter((x) => /delete/i.test(x.u)).pop());
  ok(p && p.b.id === 'r1', 'Delete sends the delete request for that river: ' + JSON.stringify(p));
  ok(!(await pg.locator('#rvConfirm').isVisible()), 'the bar closes');
});

scenario('ui-rivers: the Select view: rectangle and area name take base-map rivers you do not have; Add N rivers saves them', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  await pg.evaluate((b) => (__base = b), [BASE('Zangu', 'Zangu', 41), BASE('Debed', 'Debed', 41.3), BASE('Getik', 'Getik', 40.9), BASE('Pambak', 'Pambak', 40.8), BASE('Vorotan', 'Vorotan', 40.7)]);
  ok(await pg.locator('#rvSelOpen').isVisible() && !(await pg.locator('#rvSelect').isVisible()), 'the Select button is in the count row');
  await pg.click('#rvSelOpen');
  ok(await pg.locator('#rvSelect').isVisible() && !(await pg.locator('#rvRows').isVisible()) && await pg.locator('#rvPinSel').isVisible() && !(await pg.locator('#rvPinList').isVisible()), 'the Select view replaces the list and the Add river bar');
  eq('true', await pg.getAttribute('#rvSelOpen', 'aria-expanded'));
  ok(await pg.locator('#rvEmpty').isVisible() && await pg.locator('#rvAddSel').isDisabled(), 'nothing selected: the empty text, Add is off');
  await pg.click('#rvBox');
  eq(['box', true], await rec(pg, 'box'));
  eq('true', await pg.getAttribute('#rvBox', 'aria-pressed'));
  await box(pg, [44, 40.5, 45, 41.5]);
  eq('false', await pg.getAttribute('#rvBox', 'aria-pressed'));
  eq(['hl', ['b:Zangu', 'b:Getik', 'b:Pambak', 'b:Vorotan']], await rec(pg, 'hl'), 'Debed is already one of yours (same name): not taken');
  ok(/^4 new of 6 rivers found\. Base-map rivers: only named ones loaded in the view; zoom to the area first\./.test(await pg.locator('#rvMsg').innerText()), await pg.locator('#rvMsg').innerText());
  eq('4 selected', await pg.locator('#rvCount').innerText());
  eq(3, await pg.locator('#rvSelList > li').count(), 'the first three are listed');
  eq('+ 1 more', await pg.locator('#rvMore2').innerText());
  ok(/base map/.test(await pg.locator('#rvSelList > li').first().innerText()), 'every row says base map');
  await pg.click('#rvMore2');
  eq(4, await pg.locator('#rvSelList > li').count());
  eq('Add 4 rivers', await pg.locator('#rvAddSel').innerText());
  await pg.click('#rvSelList li[data-id="b:Vorotan"] [data-rvdel]');
  eq('3 selected', await pg.locator('#rvCount').innerText());
  await pg.click('#rvZoom');
  eq(['fit', 6], await rec(pg, 'fit'));
  await pg.click('#rvOnly');
  eq('true', await pg.getAttribute('#rvOnly', 'aria-pressed'));
  await pg.click('#rvOnly');
  // the area tab
  await pg.click('[data-rvtab="area"]');
  ok(await pg.locator('#rvPaneArea').isVisible() && !(await pg.locator('#rvPaneRect').isVisible()) && (await pg.getAttribute('[data-rvtab="area"]', 'aria-selected')) === 'true', 'the Area name tab');
  await pg.fill('#rvArea', 'lori');
  ok(/Lori/.test(await pg.locator('#rvAreaRes').innerText()) && /province/i.test(await pg.locator('#rvAreaRes').innerText()), 'a chip with the name and its kind');
  await pg.keyboard.press('Enter');
  ok(/found for Lori\./.test(await pg.locator('#rvMsg').innerText()) && (await pg.inputValue('#rvArea')) === '', 'Enter takes the first area');
  // Add N rivers saves each as a river of its own
  await pg.click('#rvAddSel');
  await pg.waitForFunction(() => !document.querySelector('#rvSelect') || document.querySelector('#rvSelect').hidden);
  const made = await E(pg, () => __posts.filter((x) => x.u === 'create').map((x) => [x.b.names[0].name, x.b.type, x.b.geometry.type]));
  eq(['Getik', 'Pambak', 'Vorotan', 'Zangu'], made.map((m) => m[0]).sort(), 'one new river for each selected base-map river (Vorotan came back with the area)');
  ok(made.every((m) => m[1] === 'waterway' || typeof m[1] === 'string') && made.every((m) => m[2] === 'LineString'), 'type and line');
  ok(!(await pg.locator('#rvSelect').isVisible()) && await pg.locator('#rvTab').isVisible() && (await E(pg, () => sh.rsel.size)) === 0, 'the Select view closes and the selection is empty');
  // Cancel clears
  await pg.click('#rvSelOpen');
  await box(pg, [44, 40.5, 45, 41.5]);
  await pg.click('#rvCancelSel');
  eq('0 selected', await pg.locator('#rvCount').innerText());
  ok(!(await pg.locator('#rvSelect').isVisible()), 'Cancel leaves the Select view');
  eq([], errs, 'no page errors');
});

scenario('ui-rivers: Add a river (Find): results, keep on the map, "not saved", states, draw / import choices', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.click('#rvAdd');
  ok(await pg.locator('#rvFind').isVisible() && !(await pg.locator('#rvTab').isVisible()) && !(await pg.locator('#foot').isVisible()) && await E(pg, () => document.activeElement.id === 'rvFindQ'), 'Add a river replaces the list; the cursor is in the name field');
  ok(await pg.locator('#rvDrawFollow').isDisabled(), 'nothing to follow yet');
  await pg.click('#rvFindForm button[type=submit]');
  ok(/Type a river name/.test(await pg.locator('#rvFindForm').innerText()), 'an empty name is refused');
  await pg.fill('#rvFindQ', 'Akhurian');
  await pg.keyboard.press('Enter');
  await pg.waitForSelector('#rvFound li[data-id]');
  eq(2, await pg.locator('#rvFound li[data-id]').count());
  ok(/found · 2/i.test(await pg.locator('#rvFoundCap').innerText()), 'Found · 2');
  const t = await pg.locator('#rvFound li[data-id]').allInnerTexts();
  ok(/Akhurian/.test(t[0]) && /River · Armenia · \d+ km/.test(t[0].replace(/\s+/g, ' ')) && /Canal · Armenia · 2\d km/.test(t[1].replace(/\s+/g, ' ')), JSON.stringify(t));
  ok(!(await pg.locator('#rvKeptCap').isVisible()) && await pg.locator('#rvDrawFollow').isEnabled(), 'nothing kept yet; drawing is possible');
  eq(['preview', true], await rec(pg, 'preview'), 'the found rivers are on the map in blue');
  await pg.click('#rvFound li[data-id="0"] [data-rvkeep]');
  ok(/not saved · 1/i.test(await pg.locator('#rvKeptCap').innerText()) && /Akhurian/.test(await pg.locator('#rvKept').innerText()) && /not saved/.test(await pg.locator('#rvKept').innerText()), 'the kept river is listed as not saved');
  eq('true', await pg.getAttribute('#rvFound li[data-id="0"] [data-rvkeep]', 'aria-pressed'));
  eq('fit', (await rec(pg, 'fit'))[0], 'a river you keep is brought into view');
  // a new search keeps what you kept
  await pg.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));
  await pg.fill('#rvFindQ', 'Zzz');
  await pg.keyboard.press('Enter');
  await pg.waitForSelector('#rvNone:not([hidden])');
  ok(/No river line found/.test(await pg.locator('#rvNone').innerText()) && !(await pg.locator('#rvFoundCap').isVisible()) && await pg.locator('#rvKept li').count() === 1, 'nothing found: the state; what you kept stays');
  await pg.click('#rvKept [data-rvunkeep]');
  ok(!(await pg.locator('#rvKeptCap').isVisible()) && await pg.locator('#rvDrawFollow').isDisabled(), 'the x takes it off the map');
  // loading, then the service is down, then Try again
  await pg.route('**/nominatim.openstreetmap.org/**', async (r) => (await new Promise((f) => setTimeout(f, 700)), r.fulfill({ status: 503, body: 'down' })));
  await pg.fill('#rvFindQ', 'Araks');
  await pg.keyboard.press('Enter');
  ok(await pg.locator('#rvSearching').isVisible() && /Searching OpenStreetMap/.test(await pg.locator('#rvSearching').innerText()) && !(await pg.locator('#rvOr').isVisible()), 'searching: spinner and skeleton rows; no draw buttons meanwhile');
  await pg.waitForSelector('#rvDown:not([hidden])');
  ok(/Try again/.test(await pg.locator('#rvDown').innerText()), 'service down: the message and Try again');
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.click('#rvRetry');
  await pg.waitForSelector('#rvFound li[data-id]');
  eq(2, await pg.locator('#rvFound li[data-id]').count(), 'Try again searches again');
  await pg.click('#rvClose');
  ok(await pg.locator('#rvTab').isVisible() && !(await pg.locator('#rvFind').isVisible()) && (await rec(pg, 'preview'))[1] === false, 'Close goes back to the list and clears the blue draft');
  eq([], errs, 'no page errors');
});

scenario('ui-rivers: the drawing panel: steps follow the points, follow toggle, error alert, Undo, Start again, Finish', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  await pg.evaluate(FAKE_DRAW);
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.click('#rvAdd');
  await pg.fill('#rvFindQ', 'Akhurian');
  await pg.keyboard.press('Enter');
  await pg.waitForSelector('#rvFound li[data-id]');
  await pg.click('#rvDrawFollow');
  ok(await pg.locator('#rvDraw').isVisible() && !(await pg.locator('#rvFind').isVisible()), 'the drawing panel replaces Find');
  eq('Drawing a river part', await pg.locator('#rvDrawTitle').innerText());
  ok(/Akhurian · the line follows the river between your points\./.test(await pg.locator('#rvPts').innerText()), await pg.locator('#rvPts').innerText());
  const step = (i) => pg.locator(`#rvSteps li:nth-child(${i})`).getAttribute('data-state');
  eq(['now', 'todo'], [await step(1), await step(2)]);
  ok(/Click near the start/.test(await pg.locator('#rvSteps').innerText()) && await pg.locator('#rvFinish').isDisabled(), 'first step; Finish waits');
  await pg.evaluate(() => { __pts.push([43.1, 40]); __cb(null); });
  eq(['done', 'now'], [await step(1), await step(2)]);
  ok(/Start point set/.test(await pg.locator('#rvSteps').innerText()) && /Click near the end/.test(await pg.locator('#rvSteps').innerText()), 'start point set');
  await pg.evaluate(() => { __pts.push([43.5, 40]); __cb({ type: 'LineString', coordinates: __pts }); });
  eq(['done', 'done'], [await step(1), await step(2)]);
  ok(await pg.locator('#rvFinish').isEnabled(), 'two points: Finish is on');
  await pg.evaluate(() => shRiverMsg('The two points are not on the same river. Move the last point.'));
  ok(await pg.locator('#rvDrawMsgBox').isVisible() && /not on the same river/.test(await pg.locator('#rvDrawMsgBox').innerText()), 'the error shows as an alert');
  await pg.click('#rvUndo');
  eq(1, await E(pg, () => __pts.length));
  await pg.click('#rvAgain');
  eq(0, await E(pg, () => __pts.length));
  ok(!(await pg.locator('#rvDrawMsgBox').isVisible()) && (await step(1)) === 'now', 'Start again clears the points and the alert');
  await pg.uncheck('#rvFollowDraw');
  eq('Drawing a river', await pg.locator('#rvDrawTitle').innerText());
  ok(/Click the map to add points/.test(await pg.locator('#rvSteps').innerText()) && !(await pg.locator('#rvSteps li:nth-child(2)').isVisible()), 'freehand: one step');
  await pg.evaluate(() => { __pts.length = 0; __pts.push([44, 40], [44.5, 40.2]); __cb({ type: 'LineString', coordinates: __pts }); });
  await pg.click('#rvFinish');
  ok(!(await pg.locator('#rvDraw').isVisible()) && await pg.locator('#rvRows > li.rv-opencard #shForm').isVisible() && /New river/.test(await pg.locator('#shForm .rv-ctitle').innerText()), 'Finish opens the form for the new river, inline in the list');
  await pg.click('#shForm [data-shact="cancel"]');
  ok((await pg.locator('#shForm').count()) === 0 && await pg.locator('#rvTab').isVisible(), 'Cancel in the form: the list');
  eq([], errs, 'no page errors');
});

scenario('ui-rivers: the river form (names, type, dates, certainty, sources) saves through the same request as before', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  await pg.evaluate(CARD_SEED);
  await pg.click('#rvRows [data-shact="edit"]');
  ok(await pg.locator('#shForm').isVisible() && /Edit details/.test(await pg.locator('#shForm .rv-ctitle').innerText()) && await pg.locator('#rvRows > li.rv-opencard #shForm').count() === 1, 'Edit details opens the form where the card was');
  eq(2, await pg.locator('#shForm .ahm-name').count(), 'one card for each name');
  await pg.fill('#shForm .ahm-name >> nth=0 >> [data-value="name"]', 'Debed river');
  await pg.click('#shForm [data-addname]');
  eq(3, await pg.locator('#shForm .ahm-name').count(), 'Add another name');
  await pg.check('#shForm .pf-srcs input[value="s2"]');
  await pg.click('#shForm [data-shact="save"]');
  await pg.waitForTimeout(300);
  const body = await E(pg, () => __posts[__posts.length - 1].b);
  ok(body && body.id === 'r1' && body.names[0].name === 'Debed river' && body.names.length === 2 && body.sources.includes('s2'), 'the save body: ' + JSON.stringify(body && { id: body.id, n: body.names, s: body.sources }));
  const n0 = await E(pg, () => __posts.length);
  await pg.evaluate(() => shOpenForm({ id: 'r1', kind: 'line', ...shapeById('r1') }));
  await pg.fill('#shForm .ahm-name >> nth=0 >> [data-value="name"]', '');
  await pg.fill('#shForm .ahm-name >> nth=1 >> [data-value="name"]', '');
  await pg.click('#shForm [data-shact="save"]');
  ok(/at least one name/.test(await pg.locator('#shErr').innerText()) && (await E(pg, () => __posts.length)) === n0, 'no name: the message, no request');
  eq([], errs, 'no page errors');
});

scenario('ui-rivers: Find: a river you keep is followed by the drawing; Draw freehand does not follow; Escape closes; import takes lines only', async (pg) => {
  await seed(pg);
  await pg.evaluate(FAKE_DRAW);
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.click('#rvAdd');
  await pg.fill('#rvFindQ', 'Akhurian');
  await pg.keyboard.press('Enter');
  await pg.waitForSelector('#rvFound li[data-id]');
  await pg.click('#rvDrawFree');
  ok(await E(pg, () => sh.river.on === false) && /Drawing a river$/.test((await pg.locator('#rvDrawTitle').innerText()).trim()), 'Draw freehand: no following');
  await pg.click('#rvCancel');
  await pg.click('#rvAdd');
  await pg.keyboard.press('Escape');
  ok(await pg.locator('#rvTab').isVisible() && !(await pg.locator('#rvFind').isVisible()), 'Escape closes Add a river');
  await pg.click('#rvAdd');
  await pg.evaluate(() => { window.shOpen = () => {}; });
  const fc = { type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { name: 'Vorotan' }, geometry: { type: 'LineString', coordinates: [[46, 39], [46.5, 39.5]] } },
    { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[47, 39], [47.5, 39.5]] } },
    { type: 'Feature', properties: { name: 'A lake' }, geometry: { type: 'Polygon', coordinates: [[[1, 1], [2, 1], [2, 2], [1, 1]]] } },
  ] };
  await pg.setInputFiles('#rvFile', { name: 'r.geojson', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fc)) });
  await pg.waitForSelector('#ahm-confirm[open]');
  eq('Import 2 rivers?', (await pg.locator('#ahm-confirm h3').innerText()).trim());
  await pg.click('#ahm-confirm [data-ok]');
  await pg.waitForFunction(() => __posts.filter((x) => x.u === 'create').length === 2);
  eq(['Vorotan', 'Imported river 2'], await E(pg, () => __posts.filter((x) => x.u === 'create').map((c) => c.b.names[0].name)), 'the polygon is left out; an unnamed line is named river');
  await pg.setInputFiles('#rvFile', { name: 'p.geojson', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fc.features[2])) });
  await pg.waitForFunction(() => /No lines found/.test(document.querySelector('#rvFindErr').textContent));
});

scenario('ui-rivers: river type chips filter the list (only when there are two types)', async (pg) => {
  await seed(pg);
  eq(0, await pg.locator('#rvTypes [data-t]').count(), 'one type: no chips');
  const types = await pg.evaluate(() => RIVER_TYPE_LIST.slice(0, 2));
  if (types.length < 2) return;
  await pg.evaluate((t) => { shapes[1].type = t[1]; shRenderList(); }, types);
  eq(2, await pg.locator('#rvTypes [data-t]').count(), 'one chip for each type that has rivers');
  await pg.click(`#rvTypes [data-t="${types[1]}"]`);
  eq('1 of 3 rivers', await pg.locator('#rvTotal').innerText());
  await pg.click(`#rvTypes [data-t="${types[1]}"]`);
  eq('3 of 3 rivers', await pg.locator('#rvTotal').innerText());
});

scenario('ui-rivers audit: a search that answers after Close or after a newer search does not come back', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  let n = 0;
  await pg.route('**/nominatim.openstreetmap.org/**', async (r) => {
    const mine = ++n,
      q = new URL(r.request().url()).searchParams.get('q');
    await new Promise((f) => setTimeout(f, q === 'slow' ? 1500 : 100));
    r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ display_name: q + ', Armenia', osm_type: 'way', osm_id: mine, type: 'river', geojson: { type: 'LineString', coordinates: [[43, 40], [44, 40]] } }]) });
  });
  await pg.click('#rvAdd');
  await pg.fill('#rvFindQ', 'slow');
  await pg.click('#rvFindForm button[type=submit]');
  await pg.click('#rvClose');
  await pg.waitForTimeout(2800);
  ok((await rec(pg, 'preview'))[1] === false && !(await pg.locator('#rvFind').isVisible()) && !(await pg.locator('#rvSearching').isVisible()), 'a late answer after Close is dropped');
  await pg.click('#rvAdd');
  await pg.fill('#rvFindQ', 'slow');
  await pg.click('#rvFindForm button[type=submit]');
  await pg.fill('#rvFindQ', 'fast');
  await pg.click('#rvFindForm button[type=submit]');
  await pg.waitForSelector('#rvFound li[data-id]');
  await pg.waitForTimeout(2200);
  const t = await pg.locator('#rvFound li[data-id]').allInnerTexts();
  ok(t.length === 1 && /fast/i.test(t[0]), 'the newest search wins: ' + JSON.stringify(t));
  eq([], errs, 'no page errors');
});

scenario('ui-rivers audit: leaving the tab while drawing cancels it; names follow the language; the Borders tab still lists and adds', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg, [{ ...SHAPE('r9', 'Debed2', 38), names: [{ lang: 'en', name: 'Debed2' }, { lang: 'hy', name: 'Դեբեդ' }] }, { ...AREA('b1', 'Urartu', 'territory', [44, 40, 45, 41]), id: 'b1' }]);
  await pg.evaluate(FAKE_DRAW);
  await pg.click('#rvAdd');
  await pg.click('#rvDrawFree');
  await pg.evaluate(() => tab('shapes'));
  ok((await E(pg, () => __removed)) === 1 && !(await pg.locator('#rvDraw').isVisible()) && await pg.locator('#shAdd').isVisible() && /\+ Add border/.test(await pg.locator('#shAdd').innerText()), 'the Borders tab cancels the drawing and has its own add button');
  ok(await pg.locator('#shIntro').isVisible() && /Urartu/.test(await pg.locator('#shList').innerText()) && !/Debed/.test(await pg.locator('#shList').innerText()) && await pg.locator('#foot').isVisible(), 'Borders lists borders only, with its own header and the Period bar');
  await pg.evaluate(() => tab('rivers'));
  ok(await pg.locator('#rvTab').isVisible(), 'back in Rivers: the list');
  await pg.evaluate(() => { const l = document.querySelector('#lang'); if (![...l.options].some((o) => o.value === 'hy')) l.add(new Option('Հայերեն', 'hy')); l.value = 'hy'; l.dispatchEvent(new Event('input', { bubbles: true })); l.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(300);
  ok(/Դեբեդ/.test(await pg.locator('#rvRows').innerText()), 'the list changes language with the page');
  eq([], errs, 'no page errors');
});

scenario('ui-rivers audit: every button and field of the views has a name for a screen reader; 400 and 320 px wide hold', async (pg) => {
  await seed(pg);
  await pg.evaluate(CARD_SEED);
  await pg.evaluate(FAKE_DRAW);
  const unnamed = () => E(pg, () => [...document.querySelectorAll('#tab-shapes button, #tab-shapes input, #tab-shapes select, #tab-shapes summary')].filter((e) => e.offsetParent !== null || e.type === 'file').filter((e) => !((e.innerText || '').trim() || e.getAttribute('aria-label') || e.title || (e.labels && [...e.labels].some((l) => l.innerText.trim())) || e.placeholder)).map((e) => e.id || e.className));
  const over = () => E(pg, () => { const r = document.querySelector('#tab-shapes').getBoundingClientRect(); return [...document.querySelectorAll('#tab-shapes *')]  .filter((e) => e.offsetParent && !e.closest('.rv-pin, .rv-confirm') && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > r.right + 1).map((e) => e.id || e.className); });
  for (const w of [400, 320]) {
    await pg.evaluate((x) => (document.querySelector('aside').style.width = x + 'px'), w);
    eq([], await unnamed(), 'card names at ' + w);
    eq([], await over(), 'card at ' + w);
    await pg.evaluate(() => { shClose(); __base = [{ id: 'b:Z', name: 'A very long river name that has to wrap', geometry: { type: 'LineString', coordinates: [[44.2, 41], [44.8, 41.2]] } }]; });
    await pg.click('#rvSelOpen');
    await box(pg, [44, 40.5, 45, 41.5]);
    eq([], await unnamed(), 'Select names at ' + w);
    eq([], await over(), 'Select at ' + w);
    await pg.click('#rvCancelSel');
    await pg.click('#rvAdd');
    await pg.evaluate(() => { sh.river.res = [{ name: 'A very long river name, Armenia, Turkey, Azerbaijan', kind: 'river', geometry: { type: 'LineString', coordinates: [[42, 40], [44, 40]] } }]; rvRenderFound(); rvRenderAdd(); });
    eq([], await unnamed(), 'Find names at ' + w);
    eq([], await over(), 'Find at ' + w);
    await pg.click('#rvDrawFollow');
    eq([], await unnamed(), 'Draw names at ' + w);
    eq([], await over(), 'Draw at ' + w);
    await pg.click('#rvCancel');
    await pg.evaluate(() => { sh.adding = false; shRenderAdd(); shOpen('r1'); });
  }
});
