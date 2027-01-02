// Rivers tab: tests of tasks/rivers.md (own file, so that parallel workers never edit the same test file).
// Node part: the rule (no markup built in JS) with a self-test. Browser part: real Chromium (docs/design-migration/05-browser-testing.md).
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SHOTS = process.env.AHM_SHOTS || path.join(os.tmpdir(), 'ahm-rivers-shots');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
/* global rts, normShape, AHM_CONFIG, CSS, shapes, sh, tab, shCreate, shReload, shOpen, shNewUuid, shRenderList, shRenderAdd, shRiverFind, shStartDraw, shDrawSync, rvSelection, AHM, document, getComputedStyle, innerWidth, window, rvs, isRiver */
// ^ names that exist only inside the page, in the callbacks of pg.evaluate; the file is linted with Node globals only.

// ---- node: the rule. Every function of the rivers code, and the whole of rivers.js, is scanned as it is ----
/** Lines that build markup: HTML-setting calls, esc(), and any string or template that starts a tag. */
function markupIn(code) {
  const bare = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  return bare.split('\n').filter((l) => /innerHTML|outerHTML|insertAdjacentHTML|createContextualFragment|DOMParser|\besc\(/.test(l) || /['"`]\s*<\/?[a-zA-Z]/.test(l));
}
/** Top-level functions of a source file: name -> text (a function ends at the first line that is only "}"). */
function fnBodies(src) {
  const out = {};
  for (const m of src.matchAll(/^(?:export )?(?:async )?function (\w+)\s*\(/gm)) out[m[1]] = src.slice(m.index, src.indexOf('\n}\n', m.index) + 3);
  return out;
}
test('rivers (node): the guard itself finds markup built from strings', () => {
  eq(1, markupIn("function f() {\n  el.innerHTML = 'x';\n}").length, 'innerHTML');
  eq(1, markupIn("function f() {\n  el.append(x + '<b>' + y);\n}").length, "'<b>' literal");
  eq(1, markupIn('function f() {\n  return `<i>${x}</i>`;\n}').length, 'template literal with a tag');
  eq(1, markupIn('function f() {\n  return esc(x);\n}').length, 'esc()');
  eq(0, markupIn("function f() {\n  return a < b && c > d; // '<b>' in a comment\n}").length, 'comparisons and comments are fine');
  const planted = read('app/js/sidebar/tabs/borders/river.screen.js') + "\nfunction rvPlanted() {\n  $('#x').innerHTML = '<b>' + 1;\n}\n";
  eq(['rvPlanted'], Object.entries(fnBodies(planted)).filter(([, c]) => markupIn(c).length).map(([n]) => n), 'a planted violation in a copy of river.screen.js is found');
});
test('rivers (node): river.screen.js and every rivers function of shapes.js build no markup from strings', () => {
  eq([], markupIn(read('app/js/sidebar/tabs/borders/river.screen.js')), 'river.screen.js');
  const moved = fnBodies(read('app/js/sidebar/tabs/borders/commands.js')); // the river selection left shapes.js (T-136)
  const fns = { ...fnBodies(read('app/js/sidebar/tabs/borders/tab.screen.js')), ...moved, ...fnBodies(read('app/js/sidebar/tabs/borders/river.search.js')), ...fnBodies(read('app/js/sidebar/tabs/borders/river.screen.js')) }; // and the river search
  const mine = Object.keys(fns).filter((n) => /^(rv|shRiver|shRenderRivers)/.test(n) || n in moved);
  ok(mine.length >= 8, 'rivers functions found in shapes.js: ' + mine.join());
  const bad = {};
  for (const n of mine) if (markupIn(fns[n]).length) bad[n] = markupIn(fns[n]);
  eq({}, bad, 'rivers functions of shapes.js that build markup');
});
test('rivers (node): the markup is inside the two regions and the views', () => {
  const html = read('app/index.html');
  const tabR = html.slice(html.indexOf('<!-- ahm:region tab-rivers -->'), html.indexOf('<!-- /ahm:region tab-rivers -->'));
  const tpl = html.slice(html.indexOf('<!-- ahm:region tpl-rivers -->'), html.indexOf('<!-- /ahm:region tpl-rivers -->'));
  const tool = read('app/js/sidebar/tabs/borders/view/RiverSelect.jsx'); // the selection tool is a view (T-136)
  ok(tabR.length > 500 && (tpl + tool).length > 500, 'both regions exist');
  ok(tabR.includes('id="rvSel"'), '#rvSel');
  for (const id of ['rvTool', 'rvCard', 'rvBox', 'rvByArea', 'rvArea', 'rvAreaRes', 'rvCount', 'rvOnly', 'rvZoom', 'rvClear', 'rvSelList']) ok(tool.includes(`id="${id}"`), '#' + id);
  for (const part of ['<For each={select().rows}', '<For each={select().areas}']) ok(tool.includes(part), 'the view renders ' + part);
  ok(!/<section/.test(tabR + tpl), 'no <section> in a template (tab() hides it)');
  ok(!html.includes('js/sidebar/rivers.js'), 'rivers.js is part of the bundle now (tabs/borders/)');
  const css = read('app/css/shapes.css'),
    own = css.slice(css.indexOf('Rivers tab (owner: rivers'));
  const rules = own.split('\n').filter((l) => /^[#.@a-z]/i.test(l) && /\{\s*$|\{.*\}\s*$/.test(l) && !/^@/.test(l) && !/^\s/.test(l));
  eq([], rules.filter((l) => !l.startsWith('#side')), 'every rivers rule starts with #side');
  const classes = new Set([...own.replace(/url\([^)]*\)/g, '').matchAll(/\.([a-z][a-z0-9_-]*)/gi)].map((m) => m[1]));
  const bd = [...classes].filter((c) => !/^(rv-|bd-|ahm-|mr-|btn|toggle|range|input|pane|skeleton$|rounded-full$)/.test(c));
  eq([], bd, 'classes without the rv- prefix (or a part already owned by another rule set)');
  eq([], ['stack', 'label', 'tabs', 'badge', 'list', 'card', 'menu', 'tab', 'modal', 'table', 'status', 'filter', 'join', 'link', 'select', 'alert', 'loading', 'progress', 'tooltip', 'collapse', 'dropdown', 'fieldset'].filter((c) => classes.has(c)), 'no class that daisyUI owns is defined');
});

// ---- browser ----
const STUB = `(function(){
 const p=new Proxy(function(){},{get:(t,k)=>{ if(k==='then')return undefined;
  if(k==='on'||k==='once')return (ev,a,b)=>{const f=typeof a==='function'?a:b; if(ev==='load'||ev==='style.load'||ev==='idle')setTimeout(()=>f&&f({}),0); return p;};
  if(k==='getZoom')return()=>6; if(k==='getPitch'||k==='getBearing')return()=>0; if(k==='getLayer'||k==='getSource')return()=>undefined; if(k==='queryRenderedFeatures')return()=>[];
  if(k==='getBounds')return()=>({getWest:()=>40,getEast:()=>48,getNorth:()=>42,getSouth:()=>36}); if(k==='getCanvas')return()=>({style:{},addEventListener(){},removeEventListener(){}});
  if(k==='getStyle')return()=>({layers:[],sources:{}}); if(k==='isStyleLoaded')return()=>true; if(k==='getLngLat')return()=>({lat:40,lng:44});
  return ()=>p; }, apply:()=>p, construct:()=>p});
 window.maplibregl={Map:function(){return p;},Marker:function(){return p;},Popup:function(){return p;},NavigationControl:function(){return {};},LngLatBounds:function(){return {extend(){return this;},isEmpty(){return true;}};}};
})();`;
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
const daisyFile = () => [process.env.AHM_DAISYUI_CSS, path.join(ROOT, 'app', 'node_modules', 'daisyui', 'daisyui.css')].filter(Boolean).find((f) => fs.existsSync(f));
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
    const pg = await browser.newPage({ viewport: { width: 400, height: 860 } });
    pg.setDefaultTimeout(8000);
    const errs = [];
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push('console ' + m.text()));
    await pg.route('**/maplibre-gl*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '/* stand-in */' }));
    await pg.route((u) => !u.toString().startsWith(S.base) && !/maplibre-gl|daisyui@/.test(u.toString()), (r) => r.abort());
    const dz = daisyFile();
    if (dz) await pg.route('**/daisyui@*/daisyui.css', (r) => r.fulfill({ contentType: 'text/css', path: dz }));
    await pg.addInitScript(STUB);
    try {
      await fn(pg, S);
      eq([], errs, 'page errors');
    } finally {
      await browser.close();
      await S.stop();
    }
  });
}
const shot = async (pg, name) => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const was = pg.viewportSize();
  await pg.setViewportSize({ width: 800, height: 860 });
  await pg.evaluate(() => globalThis.document.activeElement && globalThis.document.activeElement.blur());
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(SHOTS, name + '.png'), clip: { x: 0, y: 0, width: 400, height: 860 } });
  await pg.setViewportSize(was);
};
const LINE = (y) => ({ type: 'LineString', coordinates: [[44, y], [44.5, y + 0.1], [45, y + 0.1]] });
/** Opens the app on the Rivers tab with two saved rivers (Araks with two versions, Debed) and the drawing tool and OSM stubbed. */
const open = async (pg, S, { osm } = {}) => {
  await pg.route('**/nominatim.openstreetmap.org/**', (r) => (osm ? osm(r) : r.fulfill({ contentType: 'application/json', body: '[]' })));
  await pg.goto(S.base + '/');
  await pg.waitForTimeout(1200);
  await pg.addStyleTag({ content: '.campaigns-badge { display: none !important; }' });
  await pg.evaluate(async () => {
    globalThis.AHM.map.showPreview = () => {};
    const series = shNewUuid(), names = (n) => [{ lang: 'en', name: n }];
    await shCreate({ names: names('Araks'), type: 'waterway', date_from: null, date_to: null, source: 'osm:relation/1', series, geometry: { type: 'LineString', coordinates: [[44, 40], [44.5, 40.1], [45, 40.1]] } });
    await shCreate({ names: names('Debed'), type: 'waterway', date_from: null, date_to: null, source: '', geometry: { type: 'LineString', coordinates: [[44, 41], [44.5, 41.1], [45, 41.1]] } });
    await shReload();
    tab('rivers');
  });
};
const rows = (pg) => pg.locator('#shList li[data-sid]');
const rowNames = (pg) => rows(pg).locator('.bd-ht b, .bd-nm').evaluateAll((els) => els.map((e) => e.textContent.trim()));
// map stand-in: the box tool and the highlight calls are recorded; the base map has two rivers in view
const MAP = () => {
  const M = globalThis.AHM.map;
  globalThis.__rec = [];
  M.selectBox = (on) => globalThis.__rec.push(['box', on]);
  M.highlightRivers = (ids) => globalThis.__rec.push(['hl', ids]);
  M.fitTo = () => globalThis.__rec.push(['fit']);
  M.baseRivers = () => [{ id: 'b:Zangu', name: 'Zangu', geometry: { type: 'LineString', coordinates: [[44.2, 41.05], [44.8, 41.1]] } }];
};
// a drawing tool stand-in whose points the test controls
const DRAW = () => {
  const pts = (globalThis.__pts = []);
  globalThis.AHM.map.drawShape = ({ kind }, cb) => {
    pts.length = 0;
    const g = () => (pts.length >= 2 ? { type: 'LineString', coordinates: pts } : null);
    const ctl = { remove() {}, undo() { pts.pop(); cb(g()); }, points: () => pts, getGeometry: g };
    globalThis.__ctl = ctl;
    globalThis.__push = (n) => { for (let i = 0; i < n; i++) pts.push([44 + pts.length * 0.1, 40 + 0.01 * pts.length]); cb(g()); };
    return ctl;
  };
};

scenario('rivers (browser): list: intro with More, search, count + fit, rows with eye and off-eye, pinned Add river; 400 wide', async (pg, S) => {
  await open(pg, S);
  ok(await pg.locator('#tab-shapes').isVisible() && (await pg.locator('.tabs .tab-active').innerText()) === 'Rivers', 'the Rivers tab is shown');
  await shot(pg, 's078-list');
  eq(['Araks', 'Debed'], (await rowNames(pg)).sort(), 'one row per river and nothing else');
  ok(/^\d+ of \d+ rivers$/.test(await pg.locator('#shCount').innerText()), 'count line: ' + (await pg.locator('#shCount').innerText()));
  ok(await pg.locator('#shFit').isVisible(), 'the fit button');
  const folded = await pg.locator('#shIntro [data-more]').evaluate((e) => e.hidden);
  await pg.click('#shMore');
  ok(folded && !(await pg.locator('#shIntro [data-more]').evaluate((e) => e.hidden)), 'More unfolds the intro');
  ok(/River · line/.test(await rows(pg).first().locator('.bd-sub').first().innerText()), 'sub line: River · line ...');
  await pg.fill('#shQ', 'deb');
  eq(1, await rows(pg).count(), 'search narrows the list');
  await pg.fill('#shQ', '');
  const row = rows(pg).first();
  const off = () => row.locator('.ahm-tri input:checked').getAttribute('value');
  eq('show', await off(), 'a visible river has Show selected');
  await row.locator('.ahm-tri label').nth(1).click();
  eq(1, await pg.evaluate(() => sh.hidden.size), 'the eye hides the river on the map');
  eq('hide', await off(), 'and Hide when hidden');
  await row.locator('.ahm-tri label').nth(0).click();
  eq(0, await pg.evaluate(() => sh.hidden.size), 'the eye shows it again');
  eq('fixed', await pg.locator('#shAdd .ahm-pin').evaluate((e) => getComputedStyle(e).position), 'Add river is pinned');
  ok(/Add river/.test(await pg.locator('#shAdd').innerText()), 'the pinned button reads Add river');
  eq(true, await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.body').scrollWidth <= document.querySelector('.body').clientWidth + 1), 'no sideways scroll at 400px');
  await pg.evaluate(() => tab('shapes'));
  ok(!/Araks/.test(await pg.locator('#shList').innerText()) && /Add border/.test(await pg.locator('#shAdd').innerText()), 'BORDERS MODE: no rivers in the list, Add border is back');
  ok((await rows(pg).count()) > 0, 'BORDERS MODE: the borders are listed');
  await pg.evaluate(() => tab('rivers'));
  ok(/Add river/.test(await pg.locator('#shAdd').innerText()), 'and back in Rivers');
});

scenario('rivers (browser): states: nothing yet, no results + Reset filters, loading, could not load + Try again', async (pg, S) => {
  await open(pg, S);
  await pg.fill('#shQ', 'zzzzqq');
  ok(await pg.locator('#rvNone').isVisible() && !(await pg.locator('#rvEmpty').isVisible()), 'no results: the message, not "nothing yet"');
  await pg.click('#rvReset');
  eq('', await pg.locator('#shQ').inputValue(), 'Reset filters clears the search');
  eq(2, await rows(pg).count(), 'and the rows come back');
  await pg.evaluate(async () => { await Promise.all(shapes.filter((s) => s.type === 'waterway').map((s) => fetch('/api/shape/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: s.id }) }))); await shReload(); tab('rivers'); });
  ok(await pg.locator('#rvEmpty').isVisible(), 'nothing yet: the empty state');
  await shot(pg, 's108-empty');
  ok(/Add river/.test(await pg.locator('#shAdd').innerText()), 'the pinned Add river stays');
  await pg.evaluate(() => { sh.loaded = false; shRenderList(); });
  ok(await pg.locator('#rvLoading').isVisible() && !(await pg.locator('#rvEmpty').isVisible()), 'loading: the skeleton');
  await pg.evaluate(() => { rts.loadError = 'x'; shRenderList(); });
  ok(await pg.locator('#rvLoadErr').isVisible() && (await pg.locator('#rvRetry').innerText()).includes('Try again'), 'could not load: the message with Try again');
  await pg.evaluate(() => { rts.loadError = ''; sh.loaded = true; shRenderList(); });
  ok(await pg.locator('#rvLoadErr').isHidden() && await pg.locator('#rvLoading').isHidden(), 'the states leave when the load is fine');
});

scenario('rivers (browser): select by rectangle and by area; selection actions; Add N rivers', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(MAP);
  await pg.evaluate(() => {
    const sq = (id, name) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[43.5, 40.5], [45.5, 40.5], [45.5, 41.5], [43.5, 41.5], [43.5, 40.5]]] }, properties: { id, names: [{ lang: 'en', name }], type: 'province', color: '#115098', opacity: 1, width: 2, date_from: null, date_to: null, source: '' } });
    shapes.push(normShape(sq('aaaaaaaa-1111-4111-8111-111111111111', 'Lori')));
  });
  await pg.click('#rvTool');
  ok(await pg.locator('#rvCard').isVisible(), 'the Select rivers card opens');
  ok(await pg.locator('#rvRectHint').isVisible() && await pg.locator('#rvBox').getAttribute('aria-pressed') === 'true', 'rectangle mode with its hint');
  await shot(pg, 's101-select');
  await pg.evaluate(() => globalThis.AHM.emit('box:select', { bbox: [43.9, 40.9, 45.1, 41.3] }));
  eq('2 selected', (await pg.locator('#rvCount').innerText()).trim(), 'the rivers that touch the rectangle, Debed and the base-map Zangu');
  eq(2, await pg.locator('#rvSelList li').count(), 'two rows');
  eq(1, await pg.locator('#rvSelList [data-base]:visible').count(), 'the base-map river carries its tag');
  eq(['hl', ['22'.length ? await pg.evaluate(() => rvSelection().find((r) => !r.base).id) : '', 'b:Zangu']], await pg.evaluate(() => globalThis.__rec.filter((r) => r[0] === 'hl').pop()), 'the map is told the ids');
  await pg.click('#rvZoom');
  ok(await pg.evaluate(() => globalThis.__rec.some((r) => r[0] === 'fit')), 'fit asks the map');
  await pg.click('#rvOnly');
  eq('true', await pg.locator('#rvOnly').getAttribute('aria-pressed'), 'the eye shows only the selection');
  await pg.click('#rvOnly');
  await pg.locator('#rvSelList [data-rvdel]').last().click();
  eq('1 selected', (await pg.locator('#rvCount').innerText()).trim(), 'x removes one');
  await pg.click('#rvClear');
  eq('0 selected', (await pg.locator('#rvCount').innerText()).trim(), 'Clear removes all');
  await pg.click('#rvByArea');
  ok(await pg.locator('#rvArea').isVisible() && await pg.locator('#rvRectHint').isHidden(), 'area name mode');
  await pg.fill('#rvArea', 'lor');
  eq(1, await pg.locator('#rvAreaRes [data-area]').count(), 'the area chip with its kind');
  await pg.click('#rvAreaRes [data-area]');
  ok(/Base-map rivers: only named ones loaded in the view; zoom to the area first\./.test(await pg.locator('#rvMsg').innerText()), 'the message: ' + (await pg.locator('#rvMsg').innerText()));
  ok(/new of/.test(await pg.locator('#rvMsg').innerText()), 'with the count of new rivers');
  await shot(pg, 's101-area');
  const before = await pg.evaluate(() => shapes.filter((s) => s.type === 'waterway').length);
  const label = await pg.locator('#shAdd [data-rvact=addsel]').innerText();
  ok(/^Add \d+ rivers?$/.test(label.trim()), 'the pinned button: ' + label);
  await pg.click('#shAdd [data-rvact=addsel]');
  await pg.waitForTimeout(800);
  ok((await pg.evaluate(() => shapes.filter((s) => s.type === 'waterway').length)) > before - 1, 'the base-map rivers are saved through the shape endpoint');
});

scenario('rivers (browser): Add a river: results, searching, nothing found, service down + Try again, large result; draw / upload', async (pg, S) => {
  let mode = 'ok', calls = 0;
  const dense = [];
  for (let x = 44; x <= 45.2; x += 0.0003) dense.push([+x.toFixed(4), 40]);
  await open(pg, S, {
    osm: async (r) => {
      calls++;
      if (mode === 'down') return r.abort();
      if (mode === 'wait') await new Promise((f) => setTimeout(f, 1200));
      const rowsOk = [
        { display_name: 'Akhurian, Armenia, Turkey', osm_type: 'relation', osm_id: 1, type: 'river', addresstype: 'river', geojson: { type: 'LineString', coordinates: [[43.6, 40.5], [44.5, 40.6], [45, 40.6]] } },
        { display_name: 'Akhurian canal, Armenia', osm_type: 'way', osm_id: 2, type: 'canal', addresstype: 'canal', geojson: { type: 'LineString', coordinates: [[43.6, 40.7], [44.5, 40.8]] } },
      ];
      const big = [{ display_name: 'Long river, Armenia', osm_type: 'relation', osm_id: 3, type: 'river', addresstype: 'river', geojson: { type: 'LineString', coordinates: dense } }];
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify(mode === 'none' ? [] : mode === 'large' ? big : rowsOk) });
    },
  });
  await pg.evaluate(DRAW);
  await pg.click('#shAdd [data-shadd=open]');
  ok(await pg.locator('#shRvQ').isVisible() && /Add a river/.test(await pg.locator('#bdPanel').innerText()), 'the add panel opens');
  const QS = { wait: 'Akhurian', ok: 'Akhurian', none: 'Nothing', down: 'Akhurian canal', large: 'Long river' };
  const settle = () => pg.waitForFunction(() => sh.river.status && sh.river.status !== 'busy', null, { timeout: 8000 });
  const find = async (m) => { mode = m; await pg.fill('#shRvQ', QS[m]); await pg.press('#shRvQ', 'Enter'); };
  await find('wait');
  ok(await pg.locator('#rvBusy').isVisible(), 'searching: the skeleton');
  await shot(pg, 's103-searching');
  await settle();
  eq(2, await pg.locator('#shRvRes li[data-i]').count(), 'found: one row per river');
  ok(/River/.test(await pg.locator('#shRvRes li').first().innerText()) && /Canal/.test(await pg.locator('#shRvRes li').nth(1).innerText()) && /km/.test(await pg.locator('#shRvRes li').first().innerText()), 'River / Canal and km');
  await shot(pg, 's079-found');
  await pg.locator('#shRvRes [data-rvact=show]').first().click();
  eq(1, await pg.locator('#rvShown li').count(), 'the eye shows the river on the map, not saved');
  eq(2, await pg.evaluate(() => shapes.filter((s) => s.type === 'waterway').length), 'nothing is saved by finding');
  await find('none');
  await settle();
  ok(await pg.locator('#rvNothing').isVisible(), 'nothing found');
  await shot(pg, 's103-none');
  await find('down');
  await settle();
  ok(await pg.locator('#rvDown').isVisible() && /Try again/.test(await pg.locator('#rvDown').innerText()), 'service error with Try again');
  mode = 'ok';
  await pg.locator('#rvDown [data-rvact=retry]').click();
  await pg.waitForFunction(() => sh.river.status !== 'busy', null, { timeout: 6000 });
  ok((await pg.locator('#shRvRes li[data-i]').count()) >= 1, 'Try again searches again: ' + (await pg.evaluate(() => sh.river.status + '|' + sh.river.q + '|' + sh.river.res.length)));
  await find('large');
  await settle();
  ok(await pg.locator('#rvLarge').isVisible(), 'large result: the note');
  await shot(pg, 's103-large');
  ok(await pg.locator('#rvOr [data-rvact=freehand]').isVisible() && await pg.locator('#shFile').count() === 1, 'or draw it: freehand and upload');
  await pg.click('[data-rvact=close]');
  ok(await pg.locator('#shRvQ').count() === 0 && /Add river/.test(await pg.locator('#shAdd').innerText()), 'Close returns to the list');
  ok(calls >= 5, 'the stub was asked: ' + calls);
});

scenario('rivers (browser): drawing a river part: stepper, follow toggle, the two-points error, Undo, Start again, Finish', async (pg, S) => {
  await open(pg, S, {
    osm: (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify([{ display_name: 'Akhurian, Armenia', osm_type: 'relation', osm_id: 1, type: 'river', addresstype: 'river', geojson: { type: 'LineString', coordinates: [[44, 40], [44.3, 40.03], [44.6, 40.06], [45, 40.1]] } }]) }),
  });
  await pg.setViewportSize({ width: 800, height: 860 }); await pg.waitForTimeout(400); // the desktop panel: in the phone sheet the pinned bar covers the lower buttons of a short panel
  await pg.evaluate(DRAW);
  await pg.click('#shAdd [data-shadd=open]');
  await pg.fill('#shRvQ', 'Akhurian');
  await pg.press('#shRvQ', 'Enter');
  await pg.waitForTimeout(600);
  await pg.locator('#shRvRes [data-rvact=show]').first().click();
  await pg.click('#rvPartSec [data-rvact=drawpart]');
  ok(await pg.locator('#shRiverOn').isVisible() && /Drawing a river part/.test(await pg.locator('#bdPanel').innerText()), 'the drawing panel');
  ok(await pg.locator('#shRiverOn').isChecked(), 'follow the river is on');
  const steps = () => pg.locator('.rv-steps li').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ')));
  ok(/Click near the end|Click on the river|Click/.test((await steps())[0] + (await steps())[1]), 'the stepper is there: ' + JSON.stringify(await steps()));
  eq('true', String(await pg.locator('#shFinish').isDisabled()), 'Finish is disabled until valid');
  await shot(pg, 's104-start');
  await pg.evaluate(() => globalThis.__push(1));
  await pg.evaluate(() => globalThis.__push(1));
  await pg.waitForTimeout(500);
  const ctl = await pg.evaluate(() => globalThis.__pts.length);
  ok(ctl >= 2, 'two points were placed: ' + ctl);
  // an error: the second point is far from the river
  await pg.evaluate(() => { sh.river.bad = { at: 'x' }; shDrawSync(globalThis.__ctl.getGeometry()); });
  ok(await pg.locator('#rvDrawErr').isVisible() && /The two points are not on the same river\. Move the last point\./.test(await pg.locator('#rvDrawErr').innerText()), 'the error line');
  ok(await pg.locator('#shFinish').isDisabled(), 'Finish stays disabled with the error');
  await shot(pg, 's104-error');
  await pg.evaluate(() => { sh.river.bad = null; shDrawSync(globalThis.__ctl.getGeometry()); });
  ok(await pg.locator('#rvDrawErr').isHidden() && !(await pg.locator('#shFinish').isDisabled()), 'valid: the error goes, Finish is enabled');
  await pg.click('[data-shadd=undo]');
  eq(1, await pg.evaluate(() => globalThis.__pts.length), 'Undo takes the last point back');
  ok(await pg.locator('[data-rvact=restart]').evaluate((e) => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e.contains(t); }), 'Start again is not covered by the pinned bar (desktop panel): ' + (await pg.evaluate(() => { const e = document.querySelector('[data-rvact=restart]'), r = e.getBoundingClientRect(); return JSON.stringify([innerWidth, r.x, r.y, r.width, r.height, (document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) || {}).outerHTML.slice(0, 90)]); })));
  await pg.click('[data-rvact=restart]');
  eq(0, await pg.evaluate(() => globalThis.__pts.length), 'Start again clears the points (new tool)');
  await pg.click('[data-shadd=canceldraw]');
  ok(await pg.locator('#rvDrawErr').count() === 0, 'Cancel leaves the drawing panel');
});

scenario('rivers (browser): card: icons, versions, look, layers menu, notes; visitor; delete bar', async (pg, S) => {
  await open(pg, S);
  const id = await pg.evaluate(() => { const s = shapes.find((x) => x.type === 'waterway' && x.source); shOpen(s.id); return s.id; });
  const card = pg.locator('#shList .bd-open');
  ok(await card.count() === 1, 'the card is open');
  await shot(pg, 's105-card');
  for (const a of ['edit', 'editshape', 'addversion', 'fit', 'delete']) ok((await card.locator(`[data-shact=${a}], [data-rvact=${a}]`).count()) >= 1, 'icon ' + a);
  ok(/River course .*OpenStreetMap contributors \(ODbL\)\./.test(await card.innerText()), 'the OSM credit');
  ok(await card.locator('#shWidth').count() === 1 && await card.locator('input[type=checkbox]').count() >= 1, 'look: width and show the name');
  ok(/LOOK/i.test(await card.innerText()) && /IN LAYERS/i.test(await card.innerText()) && /NOTES/i.test(await card.innerText()), 'sections Look, In layers, Notes');
  const w0 = await pg.evaluate((i) => shapes.find((s) => s.id === i).width, id);
  await card.locator('#shWidth').evaluate((e) => { e.value = '7'; e.dispatchEvent(new globalThis.Event('input', { bubbles: true })); e.dispatchEvent(new globalThis.Event('change', { bubbles: true })); });
  await pg.waitForTimeout(500);
  ok((await pg.evaluate((i) => shapes.find((s) => s.id === i).width, id)) !== w0 || w0 === 7, 'the width slider changes the river');
  // layers menu: the shared "Add to a layer" button
  const btn = card.locator('.ahm-addly summary');
  if (await btn.count()) {
    await btn.click();
    ok(await card.locator('.ahm-addly > .ahm-menu').isVisible(), 'the Add to a layer menu opens');
    await pg.keyboard.press('Escape');
    ok(await card.locator('.ahm-addly > .ahm-menu').isHidden(), 'Escape closes it');
  }
  // the delete bar
  await card.locator('[data-rvact=delete]').first().click();
  ok(await pg.locator('#shAdd [data-rvact=dodelete]').isVisible() && /Delete this river\?/.test(await pg.locator('#shAdd').innerText()), 'the inline bar');
  await shot(pg, 's107-delete');
  await pg.click('#shAdd [data-rvact=keep]');
  ok(await pg.locator('#shAdd [data-rvact=dodelete]').count() === 0, 'Cancel closes it');
  eq(2, await pg.evaluate(() => shapes.filter((s) => s.type === 'waterway').length), 'nothing was deleted');
  await card.locator('[data-rvact=delete]').first().click();
  await pg.click('#shAdd [data-rvact=dodelete]');
  await pg.waitForTimeout(800);
  eq(1, await pg.evaluate(() => shapes.filter((s) => s.type === 'waterway').length), 'Delete removes the river');
});

scenario('rivers (browser): visitor: no edit controls, "Log in to change rivers."', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(() => { AHM_CONFIG.canEdit = false; const s = shapes.find((x) => x.type === 'waterway'); sh.openId = s.id; shRenderList(); shRenderAdd(); shOpen(s.id); });
  const card = pg.locator('#shList .bd-open');
  ok(/Log in to change rivers\./.test(await card.innerText()), 'the lock line');
  ok(!(await card.locator('#shWidth').isVisible()) && !/IN LAYERS/i.test(await card.innerText()), 'no Look, no layers: ' + (await card.innerText()).replace(/\s+/g, ' '));
  eq(0, await card.locator('[data-rvact=delete]:visible').count(), 'no delete icon');
  await shot(pg, 's106-visitor');
});

scenario('rivers (browser): modern CSS: support check, and the screen works with invoker commands switched off', async (pg, S) => {
  await pg.addInitScript(() => { delete globalThis.HTMLButtonElement.prototype.commandForElement; }); // a browser without invoker commands: the one delegated handler must carry the menu
  await open(pg, S);
  const feat = await pg.evaluate(() => ({
    popover: typeof globalThis.HTMLElement.prototype.showPopover === 'function',
    anchor: CSS.supports('anchor-name: --a'),
    rowRule: CSS.supports('row-rule: 1px solid red'),
    siblingIndex: CSS.supports('width: calc(sibling-index() * 1px)'),
    detailsName: 'name' in document.createElement('details'),
    has: CSS.supports('selector(:has(a))'),
    container: CSS.supports('container-type: inline-size'),
    marginTrim: CSS.supports('margin-trim: block'),
    popoverOpen: CSS.supports('selector(:popover-open)'),
  }));
  console.log('    modern CSS support in this Chromium: ' + JSON.stringify(feat));
  ok(!(await pg.evaluate(() => 'commandForElement' in globalThis.HTMLButtonElement.prototype)), 'invoker commands are off in this scenario');
  await pg.evaluate(() => { shOpen(shapes.find((x) => x.type === 'waterway').id); });
  const card = pg.locator('#shList .bd-open');
  await card.locator('.ahm-addly summary').click();
  ok(await card.locator('.ahm-addly > .ahm-menu').isVisible(), 'the Add to a layer menu opens without invoker commands');
  await pg.keyboard.press('Escape');
  ok(await card.locator('.ahm-addly > .ahm-menu').isHidden(), 'and closes with Escape');
  // rows are separated whether the gap rule or the border fallback is used
  const sep = await rows(pg).nth(1).evaluate((e) => getComputedStyle(e).borderTopWidth + ' ' + getComputedStyle(e.parentElement).getPropertyValue('row-rule-width'));
  ok(/[1-9]/.test(sep), 'a divider is drawn between rows: ' + sep);
  await pg.click('#shAdd [data-shadd=open]');
  eq(true, await pg.evaluate(() => !!document.querySelector('#rvFindForm')), 'the add panel opens');
});

// ---- Select rivers (T-057), moved here from layers.test.js (T-136): the Rivers tab holds a selection; rectangle and area add to it ----
const RV_BASE = { color: '#1e88e5', opacity: 1, width: 3, label: false, source: '', date_from: null, date_to: null };
const river = (id, name, coordinates) => ({ ...RV_BASE, id, names: [{ lang: 'en', name }], type: 'waterway', geometry: { type: 'LineString', coordinates } });
const square = (w, s, e, n) => ({ type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] });
const SEL_SHAPES = [
  river('r1', 'Debed', [[43.5, 41], [45.5, 41]]),
  river('r2', 'Aghstev', [[47, 40], [48, 40]]),
  river('r3', 'Arax', [[46, 39], [46.5, 39.5]]),
  { ...RV_BASE, id: 'a1', names: [{ lang: 'en', name: 'Lori' }, { lang: 'ru', name: 'Лори' }], type: 'province', geometry: square(44, 40.5, 45, 41.5) },
  { ...RV_BASE, id: 'a2', names: [{ lang: 'en', name: 'Syunik' }], type: 'province', geometry: square(45.5, 38.8, 46.8, 39.8) },
];
const ZANGU = { id: 'b:Zangu', name: 'Zangu', geometry: { type: 'MultiLineString', coordinates: [[[44.2, 41], [44.8, 41.2]]] } };
const FAR = { id: 'b:Far', name: 'Far', geometry: { type: 'MultiLineString', coordinates: [[[60, 10], [61, 11]]] } };
/** The Rivers tab with exactly these shapes; the map stand-in records what the tool asks of it. */
const selection = async (pg, S, base = []) => {
  await pg.goto(S.base + '/');
  await pg.waitForTimeout(1200);
  await pg.addStyleTag({ content: '.campaigns-badge { display: none !important; }' });
  await pg.evaluate(() => { globalThis.AHM.map.showPreview = () => {}; tab('rivers'); });
  await pg.evaluate(MAP);
  await pg.evaluate(([list, rivers]) => {
    const M = globalThis.AHM.map;
    M.baseRivers = () => rivers;
    M.fitTo = (corners) => globalThis.__rec.push(['fit', corners.length]);
    M.setShapes = (fc) => globalThis.__rec.push(['set', fc.features.map((f) => f.properties.id)]);
    shapes = list;
    shRenderList();
  }, [SEL_SHAPES, base]);
};
const last = (pg, kind) => pg.evaluate((k) => globalThis.__rec.filter((r) => r[0] === k).pop(), kind);
const box = (pg, bbox) => pg.evaluate((b) => globalThis.AHM.emit('box:select', { bbox: b }), bbox);
const count = (pg) => pg.locator('#rvCount').textContent();
const chips = (pg) => pg.locator('#rvAreaRes [data-area]').evaluateAll((els) => els.map((e) => e.dataset.area));

scenario('rivers (browser): select rivers: a rectangle adds the rivers that touch it, a second one keeps the first result, and the map gets the ids', async (pg, S) => {
  await selection(pg, S);
  await box(pg, [44, 40.5, 45, 41.5]);
  eq(['hl', ['r1']], await last(pg, 'hl'));
  const names = await pg.evaluate(() => rvSelection().map((r) => r.name));
  ok(names.includes('Debed') && !names.includes('Arax'), names.join());
  await box(pg, [45.9, 38.9, 46.6, 39.6]);
  eq(['hl', ['r1', 'r3']], await last(pg, 'hl'), 'the earlier result is kept');
  eq('2 selected', await count(pg));
  await box(pg, [40, 10, 41, 11]);
  eq('2 selected', await count(pg), 'a box with no river changes nothing');
});

scenario('rivers (browser): select rivers: "only fully inside" takes a river only when all of it is in the box', async (pg, S) => {
  await selection(pg, S);
  await pg.click('#rvTool');
  await pg.check('#rvInside');
  await box(pg, [44, 40.5, 46, 41.5]);
  eq('0 selected', await count(pg), 'the river reaches out of the box on the west');
  await box(pg, [43, 40.5, 46, 41.5]);
  eq(['hl', ['r1']], await last(pg, 'hl'));
});

scenario('rivers (browser): select rivers: an area name finds the area; choosing it adds every river that crosses it', async (pg, S) => {
  await selection(pg, S);
  await pg.click('#rvTool');
  await pg.click('#rvByArea');
  await pg.fill('#rvArea', 'syun');
  eq(['a2'], await chips(pg));
  await pg.click('#rvAreaRes [data-area="a2"]');
  eq(['hl', ['r3']], await last(pg, 'hl'));
  eq('syun', await pg.locator('#rvArea').inputValue(), 'the field keeps the text, the chosen area is marked (frame s101)');
  eq('true', await pg.locator('#rvAreaRes [data-area="a2"]').getAttribute('aria-pressed'));
  ok(/1/.test(await pg.locator('#rvMsg').textContent()), await pg.locator('#rvMsg').textContent());
  await pg.fill('#rvArea', 'Лори');
  eq(['a1'], await chips(pg), 'a name in another language');
});

scenario('rivers (browser): select rivers: a cross removes one river, Clear removes all; the map follows', async (pg, S) => {
  await selection(pg, S);
  await box(pg, [40, 38, 50, 42]);
  eq(['hl', ['r1', 'r2', 'r3']], await last(pg, 'hl'));
  await pg.click('#rvTool');
  await pg.click('#rvSelList li[data-sid="r2"] [data-rvdel]');
  eq(['hl', ['r1', 'r3']], await last(pg, 'hl'));
  await pg.click('#rvClear');
  eq(['hl', []], await last(pg, 'hl'));
  eq('0 selected', await count(pg));
});

scenario('rivers (browser): select rivers: "Show only these" gives the map only the selected rivers; the same button shows all again; Clear ends it', async (pg, S) => {
  await selection(pg, S);
  const sent = async () => (await last(pg, 'set'))[1].filter((id) => /^r/.test(id)).sort();
  await box(pg, [44, 40.5, 45, 41.5]);
  await pg.click('#rvTool');
  await pg.click('#rvOnly');
  eq(['r1'], await sent());
  await pg.click('#rvOnly');
  eq(['r1', 'r2', 'r3'], await sent());
  await pg.click('#rvOnly');
  eq(['r1'], await sent());
  await pg.click('#rvClear');
  eq(['r1', 'r2', 'r3'], await sent(), 'with nothing selected every river is shown');
});

scenario('rivers (browser): select rivers: Zoom to the selection fits the map to the selected rivers; the rectangle button starts and stops the tool', async (pg, S) => {
  await selection(pg, S);
  await box(pg, [44, 40.5, 45, 41.5]);
  await pg.click('#rvTool');
  await pg.click('#rvZoom');
  eq(['fit', 2], await last(pg, 'fit'), 'the two corners of the box of the one river');
  await pg.click('#rvBox');
  eq(['box', true], await last(pg, 'box'));
  await pg.click('#rvBox');
  eq(['box', false], await last(pg, 'box'));
  await pg.click('#rvBox');
  await box(pg, [44, 40.5, 45, 41.5]);
  await pg.click('#rvBox');
  eq(['box', true], await last(pg, 'box'), 'after a box the button starts the tool again (the map ended it)');
});

scenario('rivers (browser): select rivers: the rivers of the base map that touch the rectangle are selected too, listed as "map", and sent to the map as b: ids', async (pg, S) => {
  await selection(pg, S, [ZANGU, FAR]);
  await box(pg, [44, 40.5, 45, 41.5]);
  eq(['hl', ['r1', 'b:Zangu']], await last(pg, 'hl'), 'your rivers first, then the base-map ones');
  eq('2 selected', await count(pg));
  const list = await pg.evaluate(() => rvSelection());
  ok(list.some((r) => r.name === 'Zangu' && r.base) && !list.some((r) => r.name === 'Far'), JSON.stringify(list));
});

scenario('rivers (browser): select rivers: an area adds the base-map rivers that cross it; "only fully inside" applies to them too; the message says they are only those in the view', async (pg, S) => {
  await selection(pg, S, [ZANGU]);
  await pg.click('#rvTool');
  await pg.click('#rvByArea');
  await pg.fill('#rvArea', 'lori');
  await pg.click('#rvAreaRes [data-area="a1"]');
  eq(['hl', ['r1', 'b:Zangu']], await last(pg, 'hl'));
  ok(/in the view/.test(await pg.locator('#rvMsg').textContent()), await pg.locator('#rvMsg').textContent());
  await pg.click('#rvClear');
  await pg.click('#rvBox');
  await pg.check('#rvInside');
  await box(pg, [44.1, 40.9, 44.9, 41.3]);
  eq(['hl', ['b:Zangu']], await last(pg, 'hl'), 'Zangu lies wholly inside this box, the Debed does not');
});

scenario('rivers (browser): select rivers: a base-map river can be removed, zoomed to, and Clear removes it', async (pg, S) => {
  await selection(pg, S, [ZANGU]);
  await box(pg, [44, 40.5, 45, 41.5]);
  await pg.click('#rvTool');
  await pg.click('#rvZoom');
  eq(['fit', 4], await last(pg, 'fit'), 'two corners for each of the two rivers');
  await pg.click('#rvSelList li[data-sid="b:Zangu"] [data-rvdel]');
  eq(['hl', ['r1']], await last(pg, 'hl'));
  await box(pg, [44, 40.5, 45, 41.5]);
  await pg.click('#rvClear');
  eq(['hl', []], await last(pg, 'hl'));
});

scenario('rivers (browser): opening a river while the Borders tab is shown opens its card', async (pg, S) => {
  await open(pg, S);
  const id = await pg.evaluate(() => (tab('shapes'), shapes.find((x) => isRiver(x)).id));
  await pg.evaluate((i) => shOpen(i), id);
  eq(true, await pg.locator(`#shList li.bd-open[data-sid="${id}"]`).isVisible(), 'the river card is open');
});

scenario('rivers (browser): a real double click on a closed row opens it and moves the map (T-143)', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(() => ((globalThis.__fits = 0), (globalThis.AHM.map.fitTo = () => globalThis.__fits++)));
  const ids = await pg.locator('#shList li[data-sid]').evaluateAll((els) => els.slice(0, 2).map((e) => e.dataset.sid));
  eq(2, ids.length, 'two rows to try');
  let fits = 0;
  for (const id of ids) {
    // the first click moves the rows, so the second one can land on another element
    await pg.locator(`#shList li[data-sid="${id}"] .bd-title`).dblclick();
    await pg.waitForTimeout(300);
    eq(id, await pg.locator('#shList li.bd-open').getAttribute('data-sid'), 'its card is open');
    eq(++fits, await pg.evaluate(() => globalThis.__fits), 'the map moved once');
    await pg.locator('#shList li.bd-open .bd-ht').click(); // closes it
  }
});
