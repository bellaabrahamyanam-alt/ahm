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
  const find = js.slice(js.indexOf('async function shRiverFind'), js.indexOf('/** Shows one found river'));
  ok(!/innerHTML|insertAdjacentHTML/.test(find), 'nor in the river search');
  const html = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
  const region = (n) => html.slice(html.indexOf(`<!-- ahm:region ${n} -->`), html.indexOf(`<!-- /ahm:region ${n} -->`));
  const mine = region('tab-rivers') + region('tpl-rivers');
  ok(mine.length > 3000, 'found the regions');
  ok(!/\sstyle="/.test(mine) && !/\son[a-z]+="/.test(mine), 'no inline style, no inline handler');
  ok(!/<section/.test(region('tpl-rivers')) && !/<section/.test(region('tab-rivers')), 'no <section> (tab() hides every section of the panel)');
  const css = fs.readFileSync(path.join(ROOT, 'app/css/shapes.css'), 'utf8');
  const block = css.slice(css.indexOf('/* rivers (task rivers.md'));
  ok(block.split('\n').filter((l) => /\{/.test(l)).every((l) => /^#side[ :]/.test(l)), 'every rivers rule starts with #side');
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

const SHAPE = (id, name, y, x0 = 44, x1 = 45) => ({ id, names: [{ lang: 'en', name }], type: 'waterway', color: '#1e88e5', opacity: 1, width: 3, label: false, source: '', date_from: null, date_to: null, geometry: { type: 'LineString', coordinates: [[x0, y], [x1, y]] } });
const AREA = (id, name, type, b) => ({ ...SHAPE(id, name, 0), type, geometry: { type: 'Polygon', coordinates: [[[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]]] } });
// the map is a stand-in: it records what the Rivers tab asks of it
const BASE_SHAPES = [SHAPE('r1', 'Debed', 41), SHAPE('r2', 'Aghstev', 40, 47, 48), SHAPE('r3', 'Arax', 39, 46, 46.5), AREA('a1', 'Lori', 'province', [44, 40.5, 45, 41.5]), AREA('a2', 'Syunik', 'province', [45.5, 38.8, 46.8, 39.8])];
const SEED = (list) => {
  window.__rec = [];
  window.__base = [];
  Object.assign(AHM.map, { baseRivers: () => __base, highlightRivers: (ids) => __rec.push(['hl', ids.slice()]), selectBox: (on) => __rec.push(['box', on]), fitTo: (c) => __rec.push(['fit', c.length]), showPreview: (g) => __rec.push(['preview', !!g]) });
  shapes = list;
  shRenderList();
  rvSync();
};
const seed = (pg, extra = []) => pg.evaluate(SEED, [...BASE_SHAPES, ...extra]);
const rec = (pg, kind) => pg.evaluate((k) => __rec.filter((r) => r[0] === k).pop(), kind);
const box = (pg, b) => pg.evaluate((x) => AHM.emit('box:select', { bbox: x }), b);
const rows = (pg) => pg.locator('#rvSelList > li[data-id]').allInnerTexts();

scenario('ui-rivers: select by rectangle (stubbed map events), "only fully inside", the MAP tag of base-map rivers', async (pg) => {
  await seed(pg);
  ok(await pg.locator('#rvTab').isVisible() && !(await pg.locator('#shIntro').isVisible()) && !(await pg.locator('#shAdd').isVisible()), 'the Rivers tab shows its own header; the Borders header and add panel are hidden');
  ok(await pg.locator('#rvEmpty').isVisible(), 'empty selection: the empty text is shown');
  await pg.click('#rvBox');
  eq(['box', true], await rec(pg, 'box'));
  ok((await pg.getAttribute('#rvBox', 'aria-pressed')) === 'true' && (await pg.locator('#rvBox.btn-primary').count()) === 1, 'the active tool is marked on the button');
  await box(pg, [44, 40.5, 45, 41.5]);
  eq(['hl', ['r1']], await rec(pg, 'hl'));
  ok((await pg.getAttribute('#rvBox', 'aria-pressed')) === 'false', 'a box ends the tool');
  eq('1 selected', await pg.locator('#rvCount').innerText());
  ok(!(await pg.locator('#rvEmpty').isVisible()) && (await rows(pg)).length === 1 && /Debed/.test((await rows(pg))[0]), 'the row of the river');
  await box(pg, [45.9, 38.9, 46.6, 39.6]);
  eq(['hl', ['r1', 'r3']], await rec(pg, 'hl'), 'the earlier result is kept');
  await box(pg, [40, 10, 41, 11]);
  eq('2 selected', await pg.locator('#rvCount').innerText());
  await pg.click('#rvClear');
  await pg.check('#rvInside');
  await box(pg, [44.2, 40.5, 46, 41.5]);
  eq('0 selected', await pg.locator('#rvCount').innerText());
  await box(pg, [43, 40.5, 46, 41.5]);
  eq(['hl', ['r1']], await rec(pg, 'hl'), 'only a river that lies wholly inside');
  await pg.uncheck('#rvInside');
  await pg.evaluate(() => (__base = [{ id: 'b:Zangu', name: 'Zangu', geometry: { type: 'MultiLineString', coordinates: [[[44.2, 41], [44.8, 41.2]]] } }]));
  await box(pg, [44, 40.5, 45, 41.5]);
  eq(['hl', ['r1', 'b:Zangu']], await rec(pg, 'hl'), 'base-map rivers after yours');
  const tags = await pg.locator('#rvSelList > li').evaluateAll((l) => l.map((x) => [x.innerText.split('\n')[0], !x.querySelector('.rv-tag').hidden]));
  eq([['Debed', false], ['Zangu', true]], tags, 'only the base-map river has the MAP tag');
  ok(/MAP/.test(await pg.locator('#rvSelList > li >> nth=1').innerText()), 'the tag says MAP');
});

scenario('ui-rivers: select by area name (chips with the kind), the note, the list actions (show only, zoom, remove, clear)', async (pg) => {
  await seed(pg);
  await pg.fill('#rvArea', 'syun');
  eq(1, await pg.locator('#rvAreaRes [data-area]').count());
  ok(/Syunik/.test(await pg.locator('#rvAreaRes [data-area]').innerText()) && /province/i.test(await pg.locator('#rvAreaRes [data-area]').innerText()), 'a chip with the name and its kind');
  await pg.click('#rvAreaRes [data-area]');
  eq(['hl', ['r3']], await rec(pg, 'hl'));
  eq('', await pg.inputValue('#rvArea'));
  eq(0, await pg.locator('#rvAreaRes [data-area]').count());
  ok(/^1 new of 1 rivers found for Syunik\./.test(await pg.locator('#rvMsg').innerText()), await pg.locator('#rvMsg').innerText());
  await pg.fill('#rvArea', 'Лори');
  eq(0, await pg.locator('#rvAreaRes [data-area]').count(), 'no area of that name (the test data has English names only)');
  await box(pg, [40, 38, 50, 42]);
  eq('3 selected', await pg.locator('#rvCount').innerText());
  await pg.click('#rvOnly');
  eq('true', await pg.getAttribute('#rvOnly', 'aria-pressed'));
  eq('Show all rivers', await pg.getAttribute('#rvOnly', 'title'));
  const sent = await pg.evaluate(() => { let ids = []; AHM.map.setShapes = (fc) => (ids = fc.features.map((f) => f.properties.id)); shPush(); return ids.filter((i) => /^r/.test(i)).sort(); });
  eq(['r1', 'r2', 'r3'], sent, 'the map gets the selected rivers');
  await pg.click('#rvOnly');
  eq('false', await pg.getAttribute('#rvOnly', 'aria-pressed'));
  await pg.click('#rvZoom');
  eq(['fit', 6], await rec(pg, 'fit'), 'two corners for each of three rivers');
  await pg.click('#rvSelList > li[data-id="r2"] [data-rvdel]');
  eq(['hl', ['r3', 'r1']], await rec(pg, 'hl'), 'in the order they were added');
  eq(2, (await rows(pg)).length);
  await pg.click('#rvClear');
  eq('0 selected', await pg.locator('#rvCount').innerText());
  ok(await pg.locator('#rvEmpty').isVisible() && (await pg.locator('#rvMsg').innerText()) === '', 'cleared: empty text, no note');
  // the search of the tab drives the list below
  await pg.fill('#rvQ', 'deb');
  eq('1 of 3 rivers', await pg.locator('#rvTotal').innerText());
  await pg.fill('#rvQ', '');
  eq('3 of 3 rivers', await pg.locator('#rvTotal').innerText());
  await pg.click('#rvFit');
  ok((await rec(pg, 'fit'))[1] === 6, 'Fit zooms to the rivers in the list');
});

const OSM = (extra) => (r) =>
  r.fulfill({ contentType: 'application/json', body: JSON.stringify([
    { display_name: 'Akhurian, Armenia', osm_type: 'relation', osm_id: 1, type: 'river', addresstype: 'river', geojson: { type: 'LineString', coordinates: [[43.0, 40.0], [44.0, 40.0]] } },
    { display_name: 'Akhurian canal, Armenia', osm_type: 'way', osm_id: 2, type: 'canal', addresstype: 'canal', geojson: { type: 'LineString', coordinates: [[44.0, 40.0], [44.28, 40.0]] } },
    ...(extra || []),
  ]) });

scenario('ui-rivers: Find rivers (stubbed OpenStreetMap): the views, results, the note, nothing found, service down with Retry, the loading state', async (pg) => {
  await seed(pg);
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.click('#rvAdd');
  ok(await pg.locator('#rvFind').isVisible() && !(await pg.locator('#rvTab').isVisible()) && !(await pg.locator('#shList').isVisible()), 'Find rivers replaces the list view');
  ok(await pg.locator('#rvOr').isVisible() && await pg.locator('#rvFollow').isVisible(), 'draw / upload and the follow toggle are there for an editor');
  await pg.click('#rvFindForm button[type=submit]');
  ok(/Type a river name/.test(await pg.locator('#rvFindForm').innerText()) && (await pg.getAttribute('#rvFindQ', 'aria-invalid')) === 'true', 'an empty name is refused next to the field');
  await pg.fill('#rvFindQ', 'Akhurian');
  ok((await pg.getAttribute('#rvFindQ', 'aria-invalid')) === null, 'typing clears the error');
  await pg.keyboard.press('Enter'); // the form submits
  await pg.waitForSelector('#rvFound li[data-id]');
  eq(2, await pg.locator('#rvFound li[data-id]').count());
  ok(/found · 2/i.test(await pg.locator('#rvFoundCap').innerText()), 'Found · 2');
  const t = await pg.locator('#rvFound li[data-id]').allInnerTexts();
  ok(/Akhurian/.test(t[0]) && /River · Armenia · \d+ km/.test(t[0]) && /Canal · Armenia · 2\d km/.test(t[1]), 'name, then kind · region · length: ' + JSON.stringify(t));
  ok(await pg.locator('#rvFoundNote').isVisible() && /only shown, not saved/.test(await pg.locator('#rvFoundNote').innerText()), 'the note says they are not saved');
  await pg.click('#rvFound li[data-id="1"] [data-rvshow]');
  eq(['preview', true], await rec(pg, 'preview'), 'the + shows one river on the map (blue)');
  eq(5, await pg.evaluate(() => shapes.length), 'finding saves nothing');
  // nothing found
  await pg.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));
  await pg.fill('#rvFindQ', 'Zzz');
  await pg.click('#rvFindForm button[type=submit]');
  await pg.waitForSelector('#rvFindState .ahm-empty');
  ok(/No river line found/.test(await pg.locator('#rvFindState').innerText()) && !(await pg.locator('#rvFoundCap').isVisible()), 'nothing found: the empty state, no list');
  // loading, then the service is down
  await pg.route('**/nominatim.openstreetmap.org/**', async (r) => (await new Promise((f) => setTimeout(f, 700)), r.fulfill({ status: 503, body: 'down' })));
  await pg.fill('#rvFindQ', 'Araks');
  await pg.click('#rvFindForm button[type=submit]');
  ok((await pg.locator('#rvFindState .skeleton').count()) > 0 && /Searching/.test(await pg.locator('#rvFindMsg').innerText()), 'while searching: skeleton and the Searching… note');
  await pg.waitForSelector('#rvFindState .alert-warning');
  ok(await pg.locator('#rvFindState [data-retry]').isVisible(), 'service down: a message and Retry');
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.click('#rvFindState [data-retry]');
  await pg.waitForSelector('#rvFound li[data-id]');
  eq(2, await pg.locator('#rvFound li[data-id]').count(), 'Retry searches again');
  await pg.click('#rvClose');
  ok(await pg.locator('#rvTab').isVisible() && !(await pg.locator('#rvFind').isVisible()) && (await rec(pg, 'preview'))[1] === false, 'Close goes back to the list and clears the blue draft');
});

scenario('ui-rivers: follow a river and the drawing panel (fake drawing tool)', async (pg) => {
  await seed(pg);
  await pg.evaluate(() => {
    window.__pts = [];
    window.__removed = false;
    const ctl = { points: () => __pts, getGeometry: () => (__pts.length >= 2 ? { type: 'LineString', coordinates: __pts } : null), undo() { __pts.pop(); __cb(ctl.getGeometry()); }, remove() { __removed = true; } };
    AHM.map.drawShape = (o, cb) => ((window.__cb = cb), ctl);
  });
  await pg.click('#rvAdd');
  ok(await pg.isChecked('#rvFollow'), 'the first time the Rivers tab follows a river by default');
  await pg.uncheck('#rvFollow');
  ok(!(await E(pg, () => sh.river.on)), 'the toggle writes the same state as before');
  await pg.check('#rvFollow');
  await pg.click('#rvOr [data-rvact="draw"]');
  ok(await pg.locator('#rvDraw').isVisible() && !(await pg.locator('#rvFind').isVisible()), 'the drawing panel replaces the Find view');
  eq('Drawing a river', await pg.locator('#rvDrawTitle').innerText());
  eq('0 points so far.', await pg.locator('#rvPts').innerText());
  ok(await pg.locator('#rvFinish').isDisabled(), 'Finish waits for two points');
  await pg.evaluate(() => { __pts.push([44, 40], [44.1, 40.1], [44.2, 40.1], [44.3, 40.2]); __cb({ type: 'LineString', coordinates: __pts }); });
  eq('4 points so far.', await pg.locator('#rvPts').innerText());
  ok(await pg.locator('#rvFinish').isEnabled(), 'Finish is on');
  ok(await pg.isChecked('#rvFollowDraw') && await pg.locator('#rvDrawForm').isVisible(), 'following: the name field and Find are there');
  await pg.uncheck('#rvFollowDraw');
  ok(!(await pg.locator('#rvDrawForm').isVisible()) && !(await E(pg, () => sh.river.on)), 'not following: no name field');
  await pg.check('#rvFollowDraw');
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.fill('#rvDrawQ', 'Akhurian');
  await pg.click('#rvDrawForm button[type=submit]');
  await pg.waitForFunction(() => /river lines loaded/.test(document.querySelector('#rvDrawMsg').textContent));
  ok(/^2 river lines loaded \(blue\)\. Click near the start, then near the end\./.test(await pg.locator('#rvDrawMsg').innerText()), await pg.locator('#rvDrawMsg').innerText());
  await pg.click('#rvUndo');
  eq('3 points so far.', await pg.locator('#rvPts').innerText());
  await pg.click('#rvCancel');
  ok(await E(pg, () => __removed) && await pg.locator('#rvFind').isVisible() === false && await pg.locator('#rvTab').isVisible(), 'Cancel removes the tool and returns to the list');
  // Finish with one point shows the message inside the panel
  await pg.evaluate(() => (__pts.length = 0));
  await pg.click('#rvAdd');
  await pg.click('#rvOr [data-rvact="draw"]');
  await pg.evaluate(() => shFinishDraw());
  ok(/at least 2 points/.test(await pg.locator('#rvDrawErr').innerText()), 'Finish without a line: the message is in the panel');
});

scenario('ui-rivers: the Borders tab still lists, opens and adds; a river delete uses the Foundation confirm (s068)', async (pg) => {
  await seed(pg, [{ ...SHAPE('b1', 'Urartu', 0), type: 'territory', geometry: { type: 'Polygon', coordinates: [[[44, 40], [45, 40], [45, 41], [44, 41], [44, 40]]] } }]);
  await pg.evaluate(() => tab('shapes'));
  ok(!(await pg.locator('#rvTab').isVisible()) && await pg.locator('#shIntro').isVisible() && /\+ Add border/.test(await pg.locator('#shAdd').innerText()), 'the Borders header and add button are back; no Rivers view');
  ok(/Urartu/.test(await pg.locator('#shList').innerText()) && !/Debed/.test(await pg.locator('#shList').innerText()), 'Borders lists borders only');
  await pg.click('#shList li[data-sid="b1"] b');
  ok(await pg.locator('#shDetail').isVisible() && /Urartu/.test(await pg.locator('#shDetail').innerText()), 'a border card opens');
  await pg.evaluate(() => { tab('rivers'); shOpen('r1'); });
  await pg.click('#shDetail [data-shact="delete"]');
  ok(await pg.locator('#ahm-confirm[open]').count() === 1 && (await pg.locator('#ahm-confirm h3').innerText()) === 'Delete “Debed”?', 'the confirm of frame s068 names the river');
  await pg.click('#ahm-confirm button[value="cancel"] >> nth=0');
  ok(await E(pg, () => !!shapeById('r1')), 'Cancel keeps the river');
});

scenario('ui-rivers: 400 px wide: nothing sticks out sideways in the list, Find and drawing views', async (pg) => {
  await seed(pg);
  await pg.evaluate(() => (document.querySelector('aside').style.width = '400px'));
  await box(pg, [40, 38, 50, 42]);
  await pg.fill('#rvArea', 'lori');
  await pg.evaluate(() => { document.querySelector('#rvMsg').textContent = '5 new of 7 rivers found for Lori. Base-map rivers: only those with a name that are loaded in the view; zoom to the area first.'; });
  const over = () => E(pg, () => { const r = document.querySelector('#tab-shapes').getBoundingClientRect(); return [...document.querySelectorAll('#tab-shapes *')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > r.right + 1).map((e) => e.id || e.className); });
  eq([], await over(), 'list view');
  await pg.click('#rvAdd');
  await pg.evaluate(() => { sh.river.res = [{ name: 'A very long river name, Armenia, Turkey, Azerbaijan', kind: 'river', geometry: { type: 'LineString', coordinates: [[42, 40], [44, 40]] } }]; rvRenderFound(); });
  eq([], await over(), 'Find view');
  await pg.evaluate(() => { sh.draw = { mode: 'new', kind: 'line', id: null, version: null, ctl: { points: () => [[1, 1]], getGeometry: () => null, undo() {}, remove() {} } }; shRenderAdd(); });
  eq([], await over(), 'drawing view');
});

scenario('ui-rivers: the river list is cloned from a template (name, kind · line, eye, click opens the card); the Period bar hides while finding or drawing', async (pg) => {
  await seed(pg);
  eq(0, await pg.locator('#shList > li').count(), 'the Borders list element stays empty in the Rivers tab');
  const rowsTxt = await pg.locator('#rvRows > li[data-sid]').allInnerTexts();
  eq(3, rowsTxt.length);
  ok(/Aghstev/.test(rowsTxt[0]) && /River · line/i.test(rowsTxt[0].replace(/\s+/g, ' ')), JSON.stringify(rowsTxt[0]));
  ok(!(await pg.locator('#rvRowsEmpty').isVisible()), 'no empty text when there are rivers');
  await pg.fill('#rvQ', 'zzz');
  ok(/No rivers match/.test(await pg.locator('#rvRowsEmpty').innerText()) && (await pg.locator('#rvRows > li').count()) === 0, 'the search finds nothing: the empty text');
  await pg.fill('#rvQ', '');
  await pg.uncheck('#rvRows li[data-sid="r1"] [data-vis]');
  ok(await E(pg, () => sh.hidden.has('r1')), 'the eye hides one river on the map');
  await pg.check('#rvRows li[data-sid="r1"] [data-vis]');
  ok(await pg.locator('#foot').isVisible(), 'the Period bar is there in the list view');
  await pg.click('#rvRows li[data-sid="r1"] b');
  ok(await pg.locator('#shDetail').isVisible() && /Debed/.test(await pg.locator('#shDetail').innerText()), 'a click opens the river card');
  ok(await pg.locator('#rvRows li.on[data-sid="r1"]').count() === 1, 'the open river is marked in the list');
  await pg.evaluate(() => shClose()); // an open card hides the Period bar by itself
  await pg.click('#rvAdd');
  ok(!(await pg.locator('#foot').isVisible()), 'frame s079: no Period bar while finding');
  await pg.click('#rvClose');
  ok(await pg.locator('#foot').isVisible(), 'and back after Close');
});

// ---- self-audit: the flows a person really goes through, and what a first version tends to miss ----
const FAKE_DRAW = () => {
  window.__pts = [];
  window.__removed = 0;
  const ctl = { points: () => __pts, getGeometry: () => (__pts.length >= 2 ? { type: 'LineString', coordinates: __pts } : null), undo() { __pts.pop(); __cb(ctl.getGeometry()); }, remove() { __removed++; } };
  AHM.map.drawShape = (o, cb) => ((window.__cb = cb), ctl);
};

scenario('ui-rivers audit: a search that answers after Close or after a newer search does not come back (no blue draft on the map, no old results)', async (pg) => {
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
  ok((await rec(pg, 'preview'))[1] === false, 'a late answer must not draw its rivers after Close: ' + JSON.stringify(await rec(pg, 'preview')));
  ok(!(await pg.locator('#rvFind').isVisible()), 'and the Find view stays closed');
  await pg.click('#rvAdd');
  await pg.fill('#rvFindQ', 'slow');
  await pg.click('#rvFindForm button[type=submit]');
  await pg.fill('#rvFindQ', 'fast');
  await pg.click('#rvFindForm button[type=submit]');
  await pg.waitForSelector('#rvFound li[data-id]');
  await pg.waitForTimeout(2200);
  const t = await pg.locator('#rvFound li[data-id]').allInnerTexts();
  ok(t.length === 1 && /fast/i.test(t[0]), 'the newest search wins over an older, slower one: ' + JSON.stringify(t));
  eq([], errs, 'no page errors');
});

scenario('ui-rivers audit: a viewer who cannot edit has no draw / upload / follow, only the search', async (pg) => {
  await seed(pg);
  await pg.evaluate(() => { AHM_CONFIG.canEdit = false; });
  await pg.click('#rvAdd');
  ok(await pg.locator('#rvFindForm').isVisible(), 'the search is for everyone');
  ok(!(await pg.locator('#rvOr').isVisible()) && !(await pg.locator('#rvFollow').isVisible()), 'no draw, upload or follow');
});

scenario('ui-rivers audit: leaving the tab while drawing cancels it; Finish opens the form; names follow the language', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg, [{ ...SHAPE('r9', 'Debed', 38), names: [{ lang: 'en', name: 'Debed' }, { lang: 'hy', name: 'Դեբեդ' }] }]);
  await pg.evaluate(FAKE_DRAW);
  await pg.click('#rvAdd');
  await pg.click('#rvOr [data-rvact="draw"]');
  await pg.evaluate(() => tab('shapes'));
  ok((await E(pg, () => __removed)) === 1 && !(await pg.locator('#rvDraw').isVisible()) && await pg.locator('#shAdd').isVisible(), 'the Borders tab cancels the drawing and shows its own add button');
  await pg.evaluate(() => tab('rivers'));
  ok(await pg.locator('#rvTab').isVisible() && !(await pg.locator('#rvDraw').isVisible()), 'back in Rivers: the list');
  await pg.click('#rvAdd');
  await pg.click('#rvOr [data-rvact="draw"]');
  await pg.evaluate(() => { __pts.push([44, 40], [44.5, 40.2]); __cb({ type: 'LineString', coordinates: __pts }); });
  await pg.click('#rvFinish');
  ok(!(await pg.locator('#rvDraw').isVisible()) && await pg.locator('#rvTab').isVisible(), 'Finish leaves the drawing view');
  ok(await pg.locator('#shDetail').isVisible() && await pg.locator('#shDetail input, #shDetail select').count() > 0, 'and the form for the new river opens');
  await pg.evaluate(() => shCancelForm());
  ok(await pg.locator('#rvTab').isVisible(), 'Cancel in the form: still the list');
  // language
  await pg.evaluate(() => { sh.rsel.add('r9'); rvSync(); });
  const before = await rows(pg);
  {
    await pg.evaluate(() => { const l = document.querySelector('#lang'); if (![...l.options].some((o) => o.value === 'hy')) l.add(new Option('Հայերեն', 'hy')); l.value = 'hy'; l.dispatchEvent(new Event('input', { bubbles: true })); l.dispatchEvent(new Event('change', { bubbles: true })); });
    await pg.waitForTimeout(300);
    ok(/Դեբեդ/.test((await rows(pg)).join('|')) && /Դեբեդ/.test(await pg.locator('#rvRows').innerText()), 'the selection and the list change language with the page: ' + JSON.stringify(await rows(pg)) + ' was ' + JSON.stringify(before));
  }
  eq([], errs, 'no page errors');
});

scenario('ui-rivers audit: every button and field of the three views has a name for a screen reader; 320 px wide holds', async (pg) => {
  await seed(pg);
  await pg.evaluate(FAKE_DRAW);
  await pg.evaluate(() => (document.querySelector('aside').style.width = '320px'));
  const unnamed = () => E(pg, () => [...document.querySelectorAll('#rvTab, #rvAddBar, #rvFind, #rvDraw')].filter((v) => v.offsetParent).flatMap((v) => [...v.querySelectorAll('button, input, summary')].filter((e) => e.offsetParent !== null || e.type === 'file').filter((e) => !((e.innerText || '').trim() || e.getAttribute('aria-label') || e.title || (e.labels && [...e.labels].some((l) => l.innerText.trim())) || e.placeholder)).map((e) => e.id || e.className)));
  const over = () => E(pg, () => { const r = document.querySelector('#tab-shapes').getBoundingClientRect(); return [...document.querySelectorAll('#tab-shapes *')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > r.right + 1).map((e) => e.id || e.className); });
  await box(pg, [40, 38, 50, 42]);
  eq([], await unnamed(), 'list view names');
  eq([], await over(), 'list view at 320');
  await pg.click('#rvAdd');
  eq([], await unnamed(), 'Find view names');
  eq([], await over(), 'Find view at 320');
  await pg.click('#rvOr [data-rvact="draw"]');
  eq([], await unnamed(), 'drawing view names');
  eq([], await over(), 'drawing view at 320');
});

// ---- the card and the form of a river (static templates; Foundation fields) ----
const CARD_SEED = (d) => {
  shapes[0].certainty = 'approximate';
  shapes[0].sources = ['s1', 's2'];
  shapes[0].source = 'osm:relation/123';
  shapes[0].series = 'ser1';
  shapes[0].names = [{ lang: 'en', name: 'Debed' }, { lang: 'hy', name: 'Դեբեդ' }];
  shapes.push({ ...shapes[0], id: 'r1b', names: [{ lang: 'en', name: 'Debed' }] });
  sources.push({ id: 's1', title: 'Piotrovsky', url: 'https://example.org/p', citation: 'book' }, { id: 's2', title: 'Urartu' });
  layers.push({ id: 'L1', names: [{ lang: 'en', name: 'Capitals' }], color: '#5a7a2a' }, { id: 'L2', names: [{ lang: 'en', name: 'Trade routes' }] });
  lyMembers.L1 = new Set(['r1']);
  layerNotes.push({ id: 'n1', layer: 'r1', lang: 'en', title: 'Extent', date: null, text: 'Reached Lake Sevan.' });
  shRenderList();
  shOpen('r1');
};

scenario('ui-rivers: the river card is a template (names, versions, certainty and sources, look, layers, notes, credit) and its controls keep working', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  await pg.evaluate(CARD_SEED);
  const card = pg.locator('#shDetail');
  ok(/Debed/.test(await card.locator('.rv-ctitle').innerText()) && /River · line/.test(await card.locator('.rv-chead').innerText()), 'name and kind');
  ok(/Դեբեդ/.test(await card.locator('[data-aliases]').innerText()), 'the other name with its language');
  ok(/Versions in time · 2/i.test(await card.locator('[data-versions]').innerText()) && (await card.locator('.rv-vchip').count()) === 2 && (await card.locator('.rv-vchip.btn-primary[aria-current="true"]').count()) === 1, 'two versions, the open one marked');
  ok(/Certainty: Approximate/.test(await card.innerText()) && /Piotrovsky; Urartu/.test(await card.locator('[data-srcs]').innerText()) && (await card.locator('[data-srcs] a[href="https://example.org/p"]').count()) === 1, 'certainty and sources, a link only where there is a URL');
  ok(/Capitals/.test(await card.locator('[data-layers]').innerText()) && (await card.locator('#shAddLayer option').allInnerTexts()).join('|').includes('Trade routes') && !(await card.locator('#shAddLayer option').allInnerTexts()).join('|').includes('Capitals'), 'the layer it is in, and the layer it can be added to: ' + (await card.locator('#shAddLayer option').allInnerTexts()).join('|'));
  ok(/Extent/.test(await card.locator('[data-notes]').innerText()) && /Notes · 1/i.test(await card.innerText()), 'the note');
  ok((await card.locator('[data-osmlink]').getAttribute('href')) === 'https://www.openstreetmap.org/relation/123', 'the OpenStreetMap credit links to the object');
  // the look writes the same state as before
  const sent = [];
  await pg.evaluate(() => { window.__posts = []; window.postJSON = async (u, b) => (__posts.push(b), { id: b.id }); });
  await pg.locator('#shLabel').uncheck();
  ok(await E(pg, () => shapeById('r1').label === false), 'the name checkbox changes the shape');
  await pg.locator('#shOp').fill('0.5');
  eq('50%', await pg.locator('#shOpVal').innerText());
  await pg.locator('#shWidth').fill('6');
  eq('6 px', await pg.locator('#shWidthVal').innerText());
  // a click on another version opens it; the layer chip and the buttons are wired by data-shact
  await pg.click('.rv-vchip:not(.btn-primary)');
  ok(await E(pg, () => sh.open === 'r1b'), 'a version chip opens that version');
  await pg.evaluate(() => shOpen('r1'));
  await pg.click('#shDetail [data-shact="fit"]');
  eq(['fit', 2], await rec(pg, 'fit'), 'Fit map');
  await pg.click('#shDetail [data-shact="close"]');
  ok(!(await card.isVisible()), 'close hides the card');
  // a viewer who cannot edit: no edit, no delete, no add note, no look controls
  await pg.evaluate(() => { AHM_CONFIG.canEdit = false; shOpen('r1'); });
  ok((await card.locator('[data-can]:visible').count()) === 0 && !(await card.locator('[data-shact="addnote"]').isVisible()) && await card.locator('#shColor').isDisabled(), 'read only: no edit buttons');
  eq([], errs, 'no page errors');
});

scenario('ui-rivers: the river form (names, type, dates, certainty, sources) saves through the same request as before', async (pg) => {
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await seed(pg);
  await pg.evaluate(CARD_SEED);
  await pg.evaluate(() => { window.__posts = []; window.postJSON = async (u, b) => (window.__posts.push(b), { id: b.id || 'new' }); window.shReload = async () => {}; });
  await pg.click('#shDetail [data-shact="edit"]');
  ok(await pg.locator('#shForm').isVisible() && /Edit details/.test(await pg.locator('#shForm .rv-ctitle').innerText()), 'Edit details opens the form');
  eq(2, await pg.locator('#shForm .ahm-name').count(), 'one card for each name');
  await pg.fill('#shForm .ahm-name >> nth=0 >> [data-value="name"]', 'Debed river');
  await pg.click('#shForm [data-addname]');
  eq(3, await pg.locator('#shForm .ahm-name').count(), 'Add another name');
  await pg.locator('#shForm .pf-cert').selectOption('disputed').catch(() => {});
  await pg.check('#shForm .pf-srcs input[value="s2"]');
  await pg.click('#shForm [data-shact="save"]');
  await pg.waitForTimeout(300);
  const body = await E(pg, () => __posts[__posts.length - 1]);
  ok(body && body.id === 'r1' && body.names[0].name === 'Debed river' && body.names.length === 2 && Array.isArray(body.sources) && body.sources.includes('s2'), 'the save body: ' + JSON.stringify(body && { id: body.id, n: body.names, s: body.sources, c: body.certainty }));
  // a bad name: the message is in the form and nothing is sent
  const n0 = await E(pg, () => __posts.length);
  await pg.evaluate(() => shOpenForm({ id: 'r1', kind: 'line', ...shapeById('r1') }));
  await pg.fill('#shForm .ahm-name >> nth=0 >> [data-value="name"]', '');
  await pg.fill('#shForm .ahm-name >> nth=1 >> [data-value="name"]', '');
  await pg.click('#shForm [data-shact="save"]');
  ok(/at least one name/.test(await pg.locator('#shErr').innerText()) && (await E(pg, () => __posts.length)) === n0, 'no name: the message, no request');
  // a new river after drawing: "New river", the first river type
  await pg.evaluate(() => shOpenForm({ id: null, kind: 'line', geometry: { type: 'LineString', coordinates: [[1, 1], [2, 2]] }, type: RIVER_TYPE_LIST[0] }));
  ok(/New river/.test(await pg.locator('#shForm .rv-ctitle').innerText()), 'New river');
  await pg.click('#shForm [data-shact="cancel"]');
  ok(!(await pg.locator('#shForm').count()), 'Cancel removes the form');
  eq([], errs, 'no page errors');
});

// ---- functionality: show / hide one found river, Enter and Escape, focus, base-map row, type filter, import of rivers ----
scenario('ui-rivers: a found river toggles on the map and is brought into view; Escape closes Find; the field has the focus', async (pg) => {
  await seed(pg);
  await pg.route('**/nominatim.openstreetmap.org/**', OSM());
  await pg.click('#rvAdd');
  ok(await E(pg, () => document.activeElement.id === 'rvFindQ'), 'Find opens with the cursor in the name field');
  await pg.fill('#rvFindQ', 'Akhurian');
  await pg.keyboard.press('Enter');
  await pg.waitForSelector('#rvFound li[data-id]');
  await pg.click('#rvFound li[data-id="1"] [data-rvshow]');
  eq(['fit', 2], await rec(pg, 'fit'), 'the river you picked is brought into view');
  eq('true', await pg.getAttribute('#rvFound li[data-id="1"] [data-rvshow]', 'aria-pressed'));
  ok(await pg.locator('#rvFound li.on[data-id="1"]').count() === 1, 'the shown river is marked');
  await pg.click('#rvFound li[data-id="1"] [data-rvshow]');
  eq('false', await pg.getAttribute('#rvFound li[data-id="1"] [data-rvshow]', 'aria-pressed'));
  ok((await E(pg, () => sh.river.shown)) === null && (await rec(pg, 'preview'))[1] === true, 'the same click again shows all found rivers');
  await pg.keyboard.press('Escape');
  ok(!(await pg.locator('#rvFind').isVisible()) && await pg.locator('#rvTab').isVisible(), 'Escape closes Find');
});

scenario('ui-rivers: Enter picks the first area; a base-map row brings the river into view; the type filter appears when there is a choice', async (pg) => {
  await seed(pg, [{ ...SHAPE('r4', 'Canal one', 42), type: 'waterway' }]);
  ok(!(await pg.locator('#rvTypes [data-t]').count()) || (await pg.locator('#rvTypes [data-t]').count()) >= 2, 'no single chip: a filter needs a choice');
  await pg.fill('#rvArea', 'lori');
  await pg.keyboard.press('Enter');
  eq('1 selected', await pg.locator('#rvCount').innerText());
  eq('', await pg.inputValue('#rvArea'));
  await pg.evaluate(() => (__base = [{ id: 'b:Zangu', name: 'Zangu', geometry: { type: 'LineString', coordinates: [[44.2, 41], [44.8, 41.2]] } }]));
  await box(pg, [44, 40.5, 45, 41.5]);
  await pg.click('#rvSelList li[data-id="b:Zangu"] .rv-name');
  eq(['fit', 2], await rec(pg, 'fit'), 'a base-map river has no card: the click zooms to it');
});

scenario('ui-rivers: river type chips filter the list (only when there are two types)', async (pg) => {
  await seed(pg);
  const types = await pg.evaluate(() => RIVER_TYPE_LIST.slice(0, 2));
  if (types.length < 2) return;
  await pg.evaluate((t) => { shapes[1].type = t[1]; shRenderList(); }, types);
  eq(2, await pg.locator('#rvTypes [data-t]').count(), 'one chip for each type that has rivers');
  await pg.click(`#rvTypes [data-t="${types[1]}"]`);
  eq('true', await pg.getAttribute(`#rvTypes [data-t="${types[1]}"]`, 'aria-pressed'));
  eq('1 of 3 rivers', await pg.locator('#rvTotal').innerText());
  eq(1, (await pg.locator('#rvRows > li[data-sid]').count()));
  await pg.click(`#rvTypes [data-t="${types[1]}"]`);
  eq('3 of 3 rivers', await pg.locator('#rvTotal').innerText());
});

scenario('ui-rivers: importing a file in the Rivers tab takes lines only and names them rivers', async (pg) => {
  await seed(pg);
  await pg.evaluate(() => { window.__created = []; window.shCreate = async (b) => (__created.push(b), 'new1'); window.shReload = async () => {}; window.shOpen = () => {}; });
  await pg.click('#rvAdd');
  const fc = { type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { name: 'Vorotan' }, geometry: { type: 'LineString', coordinates: [[46, 39], [46.5, 39.5]] } },
    { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[47, 39], [47.5, 39.5]] } },
    { type: 'Feature', properties: { name: 'A lake' }, geometry: { type: 'Polygon', coordinates: [[[1, 1], [2, 1], [2, 2], [1, 1]]] } },
  ] };
  await pg.setInputFiles('#rvFile', { name: 'r.geojson', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fc)) });
  await pg.waitForSelector('#ahm-confirm[open]');
  eq('Import 2 rivers?', (await pg.locator('#ahm-confirm h3').innerText()).trim());
  await pg.click('#ahm-confirm [data-ok]');
  await pg.waitForFunction(() => __created.length === 2);
  eq(['Vorotan', 'Imported river 2'], await E(pg, () => __created.map((c) => c.names[0].name)), 'the polygon is left out; an unnamed line is named river');
  await pg.setInputFiles('#rvFile', { name: 'p.geojson', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fc.features[2])) });
  await pg.waitForFunction(() => /No lines found/.test(document.querySelector('#rvFindErr').textContent));
});
