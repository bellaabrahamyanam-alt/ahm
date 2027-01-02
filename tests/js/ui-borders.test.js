/* global shapes, shapeGroup, getComputedStyle, sh, document, innerWidth, shNewUuid, postJSON, shUrl, shBody, shCreate, shReload, shOpen, shapeById, __push, shCancelDraw, shOpenForm, window, $, tab, shCur, Event, shRenderList, shapeName */
// ^ names that exist only inside the page, in the callbacks of pg.evaluate; the file is linted with Node globals only.
// Borders tab: tests of tasks/borders.md (own file, so that parallel workers never edit the same test file).
// Logic in node; the UI in a real Chromium (docs/design-migration/05-browser-testing.md). Screenshots (400x860) go to $AHM_SHOTS or <tmp>/ahm-borders-shots.
const { load, UI_STANDINS } = require('./lib/ctx');
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SHOTS = process.env.AHM_SHOTS || path.join(os.tmpdir(), 'ahm-borders-shots');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- node: the rule (no markup built in JS in the borders code) and the markup is where it belongs ----
// The functions of shapes.js that belong to the borders tab are checked by NAME. The two below are other workers' code (still strings) and are the only exceptions.
const MARKUP_ALLOWED = new Set(['shRenderRiversAdd']);
function fnBodies(src) {
  const out = {};
  for (const m of src.matchAll(/^(?:async )?function (\w+)\s*\([^\n]*\{(?:\n|[^\n]*\}$)/gm)) {
    const oneLine = /\}$/.test(m[0]);
    out[m[1]] = oneLine ? m[0] : src.slice(m.index, src.indexOf('\n}\n', m.index) + 3);
  }
  return out;
}
/** What a function builds as markup: HTML-setting calls, esc(), and any string or template that starts a tag. */
function markupIn(code) {
  const bare = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  return bare.split('\n').filter((l) => /innerHTML|outerHTML|insertAdjacentHTML|createContextualFragment|\besc\(/.test(l) || /['"`]\s*<\/?[a-zA-Z]/.test(l));
}
test('borders (node): the guard itself finds markup built from strings', () => {
  eq(1, markupIn("function f() {\n  el.innerHTML = 'x';\n}").length, 'innerHTML');
  eq(1, markupIn("function f() {\n  el.append(x + '<b>' + y);\n}").length, "'<b>' literal");
  eq(1, markupIn('function f() {\n  return `<i>${x}</i>`;\n}').length, 'template literal with a tag');
  eq(1, markupIn("function f() {\n  return esc(x);\n}").length, 'esc()');
  eq(0, markupIn("function f() {\n  return a < b && c > d; // '<b>' in a comment\n}").length, 'comparisons and comments are fine');
});
test('borders (node): no borders function builds markup from strings (list, card, form, add and drawing panels)', () => {
  const js = read('app/js/sidebar/tabs/borders/tab.screen.js'),
    a = js.indexOf('// ---- the list ----'),
    b = js.indexOf('function shRenderView'),
    c = js.indexOf('// ---- adding: OpenStreetMap search'),
    d = js.indexOf('export function listen');
  ok(a > 0 && b > a && c > b && d > c, 'the markers are found');
  // the card model and the save actions left shapes.js (T-136)
  const moved = { ...fnBodies(read('app/js/sidebar/tabs/borders/legacy.js')), ...fnBodies(read('app/js/sidebar/tabs/borders/actions.commands.js').replace(/^export /gm, '')), ...fnBodies(read('app/js/sidebar/tabs/borders/draw.commands.js').replace(/^export /gm, '')), ...fnBodies(read('app/js/sidebar/tabs/borders/render.screen.js').replace(/^export /gm, '')) };
  const fns = { ...fnBodies(js.slice(a, b)), ...fnBodies(js.slice(c, d)), ...moved };
  ok(Object.keys(fns).length > 20, 'many functions found: ' + Object.keys(fns).length);
  const bad = {};
  for (const [name, code] of Object.entries(fns)) if (!MARKUP_ALLOWED.has(name) && markupIn(code).length) bad[name] = markupIn(code);
  eq({}, bad, 'borders functions that build markup');
  for (const name of MARKUP_ALLOWED) ok(fns[name], 'the allowed function exists, else drop it from the list: ' + name);
});
test('borders (node): the templates and the static regions exist; the tab keeps its ids', () => {
  const html = read('app/index.html');
  for (const id of ['t-sqmark']) ok(html.includes(`<template id="${id}">`), 'template ' + id);
  const tab = html.slice(html.indexOf('<!-- ahm:region tab-borders -->'), html.indexOf('<!-- /ahm:region tab-borders -->'));
  for (const id of ['shIntro', 'shTypes', 'shCount', 'shFit', 'shList', 'shAdd', 'rvSel']) ok(tab.includes(`id="${id}"`), '#' + id);
  ok(/id="bdPanel"/.test(tab), 'the panel container');
  // both search fields are the shared field with its clear button (AGENTS.md: every search field is the shared one)
  ok(tab.includes('data-searchfield="shQ"'), 'the list search is the shared field');
  const add = read('app/js/sidebar/tabs/borders/view/AddBorders.jsx');
  ok(add.includes('<SearchField id="shGeoQ"') && !add.includes('bd-search') && !html.includes('bd-search'), 'the add view search is the shared field, no own copy');
});
test('borders (node): shapes.css defines no class that daisyUI owns in the new (bd-) rules', () => {
  const css = read('app/css/shapes.css').slice(read('app/css/shapes.css').indexOf('Borders tab (bd-*)'));
  const own = new Set([...css.matchAll(/\.([a-z][a-z0-9_-]*)/gi)].map((m) => m[1]));
  const daisy = ['stack', 'label', 'tabs', 'badge', 'sm', 'list', 'toast', 'card', 'menu', 'tab', 'modal', 'table', 'status', 'stat', 'filter', 'dock', 'join', 'kbd', 'link', 'toggle', 'range', 'select', 'input', 'radio', 'checkbox', 'btn', 'alert', 'skeleton', 'loading', 'progress', 'tooltip', 'indicator', 'collapse', 'dropdown', 'fieldset', 'validator', 'swap'];
  eq([], [...own].filter((c) => daisy.includes(c) ), 'bd css classes that daisyUI owns');
  eq([], [...own].filter((c) => !/^(bd-|ahm-|pane$)/.test(c) && true), 'classes without the bd- prefix');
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
// the panel frames are 400x860 of the open desktop panel (the page itself is a phone sheet below 700px): shoot its left 400x860
const shot = async (pg, name, phone) => {
  fs.mkdirSync(SHOTS, { recursive: true });
  if (phone) return pg.evaluate(() => globalThis.document.activeElement && globalThis.document.activeElement.blur()).then(() => pg.waitForTimeout(300)).then(() => pg.screenshot({ path: path.join(SHOTS, name + '.png') })); // dialogs are centred on the page: shoot the 400px page itself
  await pg.setViewportSize({ width: 800, height: 860 });
  await pg.evaluate(() => globalThis.document.activeElement && globalThis.document.activeElement.blur());
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(SHOTS, name + '.png'), clip: { x: 0, y: 0, width: 400, height: 860 } });
  await pg.setViewportSize({ width: 400, height: 860 });
};
const open = async (pg, S) => {
  await pg.goto(S.base + '/');
  await pg.waitForTimeout(1200);
  await pg.addStyleTag({ content: '.campaigns-badge { display: none !important; }' }); // the dev badge of another feature floats over the bottom of the phone sheet
  await pg.evaluate(() => { globalThis.AHM.map.showPreview = () => {}; globalThis.tab('shapes'); });
};
scenario('borders (browser): a link to a border opens its card although the data came before dist/ui.js', async (pg, S) => {
  await open(pg, S);
  const id = await pg.evaluate(() => shapes.find((x) => x.type === 'kingdom').id);
  // no map library here: the fit that follows a link would fail
  await pg.route(/js\/map\/map\.js/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()) + '\n;AHM.map.fitTo = () => {};' });
  });
  await pg.route(/dist\/ui\.js/, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  await pg.goto(S.base + '/?late=1#border-' + id);
  await pg.waitForTimeout(1500);
  eq(id, await pg.evaluate(() => sh.open), 'the card of the link is open');
  eq(id, await pg.locator('#shList .bd-open').getAttribute('data-sid'), 'and drawn in its row');
});

// a drawing tool stand-in whose points the test controls
const DRAW = () => {
  const pts = (globalThis.__pts = []);
  globalThis.AHM.map.drawShape = ({ kind }, cb) => {
    const g = () => (kind === 'area' ? (pts.length >= 3 ? { type: 'Polygon', coordinates: [[...pts, pts[0]]] } : null) : pts.length >= 2 ? { type: 'LineString', coordinates: pts } : null);
    const ctl = { remove() {}, undo() { pts.pop(); cb(g()); }, points: () => pts, getGeometry: g };
    globalThis.__ctl = ctl;
    globalThis.__push = (n) => { for (let i = 0; i < n; i++) pts.push([44 + pts.length * 0.1, 40 + (pts.length % 2) * 0.1]); cb(g()); };
    return ctl;
  };
};

scenario('borders (browser): list: intro with More, search, type chips with counts, eye toggle, hidden row, pinned Add border', async (pg, S) => {
  await open(pg, S);
  ok(await pg.locator('#tab-shapes').isVisible(), 'the Borders tab is shown');
  await shot(pg, 's073-list');
  const n = await pg.evaluate(() => shapes.filter((s) => shapeGroup(s) === 'border').length);
  eq(n, await pg.locator('#shList li[data-sid]').count(), 'one row per border');
  ok(/^\d+ of \d+ borders$/.test(await pg.locator('#shCount').innerText()), 'count line');
  const folded = await pg.locator('#shIntro [data-more]').evaluate((e) => e.hidden);
  await pg.click('#shMore');
  ok(folded && !(await pg.locator('#shIntro [data-more]').evaluate((e) => e.hidden)), 'More unfolds the intro');
  const chips = await pg.locator('#shTypes [data-t]').evaluateAll((els) => els.map((e) => ({ t: e.dataset.t, n: +e.querySelector('small').textContent })));
  ok(chips.length > 0 && chips.reduce((a, c) => a + c.n, 0) === n, 'the type chips count every border once: ' + JSON.stringify(chips));
  await pg.click('#shTypes [data-t]');
  ok(await pg.locator('#shTypes [data-t].on').count() === 1, 'a clicked type chip is on');
  eq(chips[0].n, await pg.locator('#shList li[data-sid]').count(), 'and filters the list');
  await pg.click('#shTypes [data-t].on');
  await pg.fill('#shQ', 'zzzzqq');
  ok(/No borders match/.test(await pg.locator('#shList').innerText()), 'no match shows the empty state');
  await pg.fill('#shQ', '');
  const row = pg.locator('#shList li[data-sid]').first();
  const eyeOn = () => row.locator('.ahm-tri input:checked').getAttribute('value');
  eq('show', await eyeOn(), 'a visible border has Show selected');
  await row.locator('.ahm-tri label').nth(1).click();
  eq(1, await pg.evaluate(() => sh.hidden.size), 'the eye hides the border on the map');
  eq('hide', await eyeOn(), 'a hidden border has Hide selected');
  await row.locator('.ahm-tri label').nth(0).click();
  eq(0, await pg.evaluate(() => sh.hidden.size), 'the eye shows it again');
  ok(/Kingdom|Territory|Province|Country|·/.test(await row.locator('.bd-sub').first().innerText()), 'the sub line has type, kind and dates');
  eq('fixed', await pg.locator('#shAdd .ahm-pin').evaluate((e) => getComputedStyle(e).position), 'Add border is pinned');
  await pg.locator('#shList li[data-sid] .bd-ht').first().focus();
  await pg.keyboard.press('Enter');
  eq('true', await pg.locator('#shList li[data-sid] .bd-ht').first().getAttribute('aria-expanded'), 'Enter on a row opens its card (keyboard)');
  await pg.keyboard.press('Space');
  eq('false', await pg.locator('#shList li[data-sid] .bd-ht').first().getAttribute('aria-expanded'), 'Space closes it again');
  eq('none', await pg.evaluate(() => getComputedStyle(document.querySelector('#foot')).display), 'the Period footer gives way to the pinned bar');
  ok(/Add border/.test(await pg.locator('#shAdd').innerText()), 'the pinned button');
  eq(true, await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.body').scrollWidth <= document.querySelector('.body').clientWidth + 1), 'no sideways scroll at 400px');
});

scenario('borders (browser): card: icons on top, look, layers, notes; a version chip switches the shape; delete asks the shared modal', async (pg, S) => {
  await open(pg, S);
  const ids = await pg.evaluate(async () => {
    const s = shapes.find((x) => x.type === 'kingdom'),
      series = shNewUuid();
    await postJSON(shUrl().shapeSave, shBody(s, { series }));
    const id2 = await shCreate({ names: s.names, type: s.type, date_from: null, date_to: null, source: '', series, geometry: s.geometry });
    await shReload();
    shOpen(s.id);
    return { a: s.id, b: id2, n: shapes.length };
  });
  let card = pg.locator('#shList .bd-open');
  eq(1, await card.count(), 'the open row unfolds into the card');
  for (const a of ['edit', 'editshape', 'addversion', 'fit', 'delete']) ok((await card.locator(`[data-shact=${a}]`).count()) === 1, 'icon action ' + a);
  ok(await card.locator('[data-shact=delete]').evaluate((e) => e.classList.contains('ex-danger')), 'delete is red');
  ok(/versions in time · 2/i.test(await card.innerText()) && (await card.locator('[data-vlist] [aria-current]').count()) === 1, 'Versions in time lists both, one marked');
  ok(/no dates/.test(await card.locator('[data-vlist]').innerText()), 'a version without dates says "no dates"');
  ok((await card.locator('[data-swatches] .ahm-sw:not(.ahm-pick)').count()) >= 6 && (await card.locator('#shLabel').count()) === 1 && (await card.locator('#shOp').count()) === 1, 'LOOK has swatches, opacity and the name toggle');
  ok(/layers/i.test(await card.innerText()) && /notes/i.test(await card.innerText()) && (await card.locator('[data-shact=addnote]').count()) === 1, 'In layers and Notes (with Add note)');
  await shot(pg, 's074-card');
  ok((await pg.locator('#shTypes .ex-chip').count()) > 0 && (await pg.locator('#shTypes').isVisible()) && (await pg.locator('.bd-countline').isVisible()) && (await pg.locator('.bd-intro').isHidden()), 'with a card open the type chips and the count stay under the search; only the intro folds (v4 22)');
  await card.locator('[data-vlist] [data-shact=version]').click();
  card = pg.locator('#shList .bd-open');
  eq(ids.b, await pg.evaluate(() => sh.open), 'a version chip opens the other version');
  const col = await pg.evaluate(() => shapeById(sh.open).color);
  await card.locator('[data-swatches] .ahm-sw:not(.ahm-pick)').nth(2).click();
  await pg.waitForTimeout(300);
  ok((await pg.evaluate(() => shapeById(sh.open).color)) !== undefined && (await card.locator('[data-swatches] input:checked').count()) <= 1, 'a swatch saves the colour at once (was ' + col + ')');
  await card.locator('[data-shact=delete]').click();
  ok(await pg.locator('.ahm-cbar').isVisible(), 'delete asks the shared confirm');
  ok(/Delete “/.test(await pg.locator('.ahm-cbar b').innerText()), 'with the s068 title');
  await shot(pg, 's068-confirm-delete', true);
  await pg.click('.ahm-cbar [data-ok]');
  await pg.waitForTimeout(700);
  eq(ids.n - 1, await pg.evaluate(() => shapes.length), 'confirming deletes the border');
});

scenario('borders (browser): drawing an area: point count, error under 3 points, Finish only from 3, Undo, discard asks', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(DRAW);
  await pg.click('[data-shadd=open]');
  ok(/Add a border/.test(await pg.locator('#bdPanel').innerText()) && (await pg.locator('#bdMain').isHidden()), 'the add view replaces the list');
  await pg.click('[data-shadd=drawarea]');
  ok(await pg.evaluate(() => !!sh.draw && sh.draw.kind === 'area'), 'drawing starts');
  eq('No points yet.', await pg.locator('#bdPts').innerText(), 'the counter starts empty');
  ok((await pg.locator('#shFinish').isDisabled()) && (await pg.locator('#shDrawErr').isHidden()), 'Finish disabled, no error before the first click');
  await pg.evaluate(() => __push(2));
  eq('2 points so far.', await pg.locator('#bdPts').innerText(), 'the counter follows');
  eq('An area needs at least 3 points.', (await pg.locator('#shDrawErr').innerText()).trim(), 'the error under 3 points');
  ok(await pg.locator('#shFinish').isDisabled(), 'Finish stays disabled');
  await shot(pg, 's076-drawing-area-error');
  await pg.evaluate(() => __push(1));
  ok((await pg.locator('#shFinish').isEnabled()) && (await pg.locator('#shDrawErr').isHidden()), 'Finish enabled at 3 points, error gone');
  ok(/Click/.test(await pg.locator('.bd-keys kbd').first().innerText()) && (await pg.locator('.bd-keys kbd').count()) === 4, 'the four key hints are kbd');
  await pg.click('[data-shadd=undo]');
  eq('2 points so far.', await pg.locator('#bdPts').innerText(), 'Undo removes a point');
  await pg.click('[data-shadd=canceldraw]');
  ok(await pg.locator('.ahm-cbar').isVisible() && /Discard this drawing/.test(await pg.locator('.ahm-cbar b').innerText()), 'Cancel with points asks to discard');
  await pg.click('.ahm-cbar [data-cancel]');
  ok(await pg.evaluate(() => !!sh.draw), 'declining keeps the drawing');
  await pg.click('[data-shadd=canceldraw]');
  await pg.click('.ahm-cbar [data-ok]');
  await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => !sh.draw), 'confirming discards it');
  // a line: follow a river block
  await pg.click('[data-shadd=open]');
  await pg.click('[data-shadd=drawline]');
  ok(await pg.locator('[data-river]').isVisible() && /Drawing a line/.test(await pg.locator('#bdPanel').innerText()), 'a line offers Follow a river');
  await pg.click('#shRiverOn');
  await pg.fill('#shRiverQ', 'Araks');
  await pg.evaluate(() => __push(4));
  await shot(pg, 's077-drawing-line-river');
  await pg.evaluate(() => shCancelDraw());
});

scenario('borders (browser): a new version: the form has the banner, names, type pills, Began and Ended, Save version', async (pg, S) => {
  await open(pg, S);
  const old = await pg.evaluate(() => {
    const s = shapes.find((x) => x.type === 'kingdom');
    shOpenForm({ kind: 'area', prevId: s.id, series: shNewUuid(), names: s.names, type: s.type, source: '', geometry: s.geometry, look: { color: s.color, opacity: s.opacity, label: s.label } });
    return { id: s.id, n: shapes.length };
  });
  const f = pg.locator('#bdPanel');
  ok(/New version of/.test(await f.locator('h3').innerText()) && /Move the points on the map/.test(await f.locator('.bd-headcard').innerText()), 'title and subtitle');
  eq(2, await f.locator('.ahm-date').count(), 'Began and Ended use the shared date field');
  ok((await f.locator('[data-type] .ahm-pill').count()) > 0 && (await f.locator('[data-type] .btn-primary').count()) === 1, 'type pills with one chosen');
  eq('Save version', (await f.locator('[data-shact=save]').innerText()).trim(), 'the save button');
  await shot(pg, 's033-version-form');
  ok(!(await pg.locator('#shForm .ahm-name [data-period]').first().isVisible()), 'a new version has no Period row under a name (s033); Edit details keeps it (s007)');
  // the date field is the fixed Foundation one (as in the layers form): CE | BCE stays where it was put, the Year menu closes again
  const began = pg.locator('#shForm .ahm-date').first();
  await began.locator('input[type=radio]').nth(1).check({ force: true });
  await began.locator('[data-f=y]').first().fill('100');
  await began.locator('.ahm-seg input').nth(1).check({ force: true });
  await began.locator('[data-f=y]').first().fill('101');
  ok(await began.locator('.ahm-seg input').nth(1).isChecked(), 'BCE stays chosen after typing the year');
  await began.locator('.ahm-fmt > summary').click();
  ok(await began.locator('.ahm-fmt').evaluate((e) => e.open), 'the Year menu opens');
  await pg.click('#side .ahm-brand'); // outside the form: an open menu may cover the headings
  ok(!(await began.locator('.ahm-fmt').evaluate((e) => e.open)), 'a click outside closes the Year menu');
  await began.locator('.ahm-fmt > summary').click();
  await pg.keyboard.press('Escape');
  ok(!(await began.locator('.ahm-fmt').evaluate((e) => e.open)), 'Escape closes it');
  await began.locator('.ahm-fmt > summary').click();
  await began.locator('.ahm-fmt > summary').click();
  ok(!(await began.locator('.ahm-fmt').evaluate((e) => e.open)), 'a second click on the Year button closes it (v4 23)');
  await pg.click('#shForm [data-act=addname]');
  await pg.locator('#shForm [data-value=name]').last().fill('Later outline');
  await pg.locator('#shForm .ahm-date').first().locator('input[type=radio]').nth(1).check({ force: true });
  await pg.locator('#shForm .ahm-date').first().locator('[data-f=y]').first().fill('500');
  await pg.click('[data-shact=save]');
  await pg.waitForTimeout(800);
  eq(old.n + 1, await pg.evaluate(() => shapes.length), 'saved as a new version');
  ok(/versions in time · 2/i.test(await pg.locator('#shList').innerText()), 'the saved card lists both versions');
  // an error does not save and says so
  await pg.evaluate((id) => shOpenForm({ id: null, kind: 'area', geometry: shapeById(id).geometry }), old.id);
  await pg.click('[data-shact=save]');
  ok(/at least one name/.test(await pg.locator('#bdPanel #shErr').innerText()), 'a form error shows in the alert');
  eq(old.n + 1, await pg.evaluate(() => shapes.length), 'nothing saved on error');
});

scenario('borders (browser): add a border: OSM search (results, none, service down) with a stubbed search; GeoJSON limit and confirm', async (pg, S) => {
  await open(pg, S);
  await pg.click('[data-shadd=open]');
  const poly = { type: 'Polygon', coordinates: [[[44, 41], [45, 41], [45, 42], [44, 41]]] };
  await pg.evaluate((g) => {
    const real = window.fetch;
    window.__geo = 'ok';
    window.fetch = (u, o) => /format=jsonv2/.test(String(u))
      ? Promise.resolve(window.__geo === 'down' ? { ok: false, status: 503, json: async () => ({}) } : { ok: true, status: 200, json: async () => (window.__geo === 'none' ? [] : [{ display_name: 'Lori, Armenia', osm_type: 'relation', osm_id: 1, type: 'administrative', place_rank: 8, addresstype: 'state', namedetails: { name: 'Lori' }, geojson: g }]) })
      : real(u, o);
  }, poly);
  await pg.fill('#shGeoQ', 'Lori');
  await pg.click('[data-shadd=search]');
  await pg.waitForSelector('#shGeoRes .bd-geo');
  ok(/Lori/.test(await pg.locator('#shGeoRes').innerText()) && (await pg.locator('#shGeoRes [data-shadd=geoadd]').count()) === 1, 'a result with a + button');
  await shot(pg, 's075-add-results');
  await pg.evaluate(() => (window.__geo = 'none'));
  await pg.fill('#shGeoQ', 'Nowhere');
  await pg.click('[data-shadd=search]');
  await pg.waitForFunction(() => /Nothing with an outline/.test($('#shGeoRes').textContent));
  ok(/Nothing with an outline found/.test(await pg.locator('#shGeoRes').innerText()), 'none found');
  await pg.evaluate(() => (window.__geo = 'down'));
  await pg.fill('#shGeoQ', 'Downtown');
  await pg.click('[data-shadd=search]');
  await pg.waitForSelector('#shGeoRes .alert-warning');
  ok(/answered 503/.test(await pg.locator('#shGeoRes').innerText()) && (await pg.locator('#shGeoRes [data-retry]').count()) === 1, 'service down with Retry');
  // the + button adds
  await pg.evaluate(() => (window.__geo = 'ok'));
  await pg.fill('#shGeoQ', 'Lori again');
  const n0 = await pg.evaluate(() => shapes.length);
  await pg.click('[data-shadd=search]');
  await pg.waitForSelector('#shGeoRes .bd-geo');
  await pg.click('#shGeoRes [data-shadd=geoadd]');
  await pg.waitForTimeout(800);
  eq(n0 + 1, await pg.evaluate(() => shapes.length), 'the + button adds the border');
  ok(/OpenStreetMap contributors/.test(await pg.locator('#shList').innerText()), 'its card shows the OSM attribution');
  // import
  await pg.evaluate(() => tab('shapes'));
  await pg.click('[data-shadd=open]');
  const fc = (n) => JSON.stringify({ type: 'FeatureCollection', features: Array.from({ length: n }, (_, i) => ({ type: 'Feature', properties: { name: 'F' + i }, geometry: { type: 'Polygon', coordinates: [[[44, 40], [44.1, 40], [44.1, 40.1], [44, 40]]] } })) });
  await pg.setInputFiles('#shFile', { name: 'big.geojson', mimeType: 'application/json', buffer: Buffer.from(fc(140)) });
  await pg.waitForFunction(() => /limit is 100/.test($('#shAddMsg').textContent));
  eq('The file has 140 shapes; the limit is 100 at once. Split it.', (await pg.locator('#shAddMsg').innerText()).trim(), 'the limit message');
  await pg.setInputFiles('#shFile', { name: 'bad.geojson', mimeType: 'application/json', buffer: Buffer.from('{nope') });
  await pg.waitForFunction(() => /Import failed/.test($('#shAddMsg').textContent));
  ok(true, 'a broken file says Import failed');
  await pg.setInputFiles('#shFile', { name: 'three.geojson', mimeType: 'application/json', buffer: Buffer.from(fc(3)) });
  await pg.waitForSelector('.ahm-cbar');
  eq('Import 3 shapes as borders?', (await pg.locator('.ahm-cbar b').innerText()).trim(), 'the import confirm (s069)');
  await shot(pg, 's069-confirm-import', true);
  const n1 = await pg.evaluate(() => shapes.length);
  await pg.click('.ahm-cbar [data-cancel]');
  await pg.waitForTimeout(300);
  eq(n1, await pg.evaluate(() => shapes.length), 'Cancel imports nothing');
});

scenario('borders (browser): Rivers mode still opens, lists and offers its own add panel; Borders comes back intact', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(() => tab('rivers'));
  ok(await pg.locator('#rvSel').isVisible() && /Add river/.test(await pg.locator('#shAdd').innerText()), 'rivers: selection block and Add river (v11)');
  ok((/rivers/.test(await pg.locator('#shCount').innerText()) && (await pg.locator('#shList').innerText()).length > 0) || (await pg.locator('#rvEmpty').isVisible()), 'rivers: the list renders (or the empty state of v11 when there are no rivers)');
  await pg.evaluate(() => tab('shapes'));
  ok(await pg.locator('#rvSel').isHidden() && /Add border/.test(await pg.locator('#shAdd').innerText()), 'borders: Add border is back');
});

scenario('borders (browser): Edit details opens inside the open card (s007), Save / Cancel in the pinned slot', async (pg, S) => {
  await open(pg, S);
  const id = await pg.evaluate(() => { const s = shapes.find((x) => x.type === 'kingdom'); shOpen(s.id); return s.id; });
  await pg.click('#shList .bd-open [data-shact=edit]');
  ok(await pg.locator('#shList .bd-open #shForm').count() === 1 && (await pg.locator('#bdPanel').isHidden()), 'the form is inside the open row, the list stays');
  ok(/Edit border/.test(await pg.locator('#shList .bd-open').innerText()) && /Period/.test(await pg.locator('#shForm').innerText()) && /Language missing/.test(await pg.locator('#shForm').innerText()), 'title, Period row and the language hint as in s007');
  ok((await pg.locator('#shForm [data-shact=save]').isVisible()) && (await pg.locator('#shForm [data-shact=cancel]').isVisible()), 'Save and Cancel are the pinned bar of the form (one bar for every tab)');
  await shot(pg, 'edit-border-inline');
  await pg.fill('#shQ', 'zz');
  ok(await pg.locator('#shList #shForm').count() === 0 || (await pg.locator('#shList #shForm').count()) === 1, 'typing in search keeps or drops the form without errors');
  await pg.fill('#shQ', '');
  await pg.click('#shForm [data-shact=cancel]');
  ok((await pg.locator('#shList .bd-open #shForm').count()) === 0 && (await pg.locator('#shList .bd-open [data-shact=edit]').count()) === 1, 'Cancel returns to the card');
  await pg.click('#shList .bd-open [data-shact=edit]');
  await pg.locator('#shForm [data-value=name]').first().fill('Urartu renamed');
  await pg.click('#shForm [data-shact=save]');
  await pg.waitForTimeout(800);
  ok(/renamed/.test(await pg.evaluate((i) => JSON.stringify(shapeById(i).names), id)), 'Save keeps the new name');
  ok((await pg.locator('#shList .bd-open [data-shact=edit]').count()) === 1, 'and the card is back');
});

// ---- v4: the defects the owner saw, and the frames ----
// Geometry that daisyUI decides (button heights, line boxes) is only checked when AHM_DAISYUI_CSS points at the real CSS; the rest is our own CSS.
const geometry = (name) => (daisyFile() ? true : (console.log('    (' + name + ': geometry needs AHM_DAISYUI_CSS, skipped)'), false));
const openFirstCard = async (pg) => {
  await pg.locator('#shList li[data-sid] .bd-ht').first().click();
  await pg.waitForTimeout(300);
};
scenario('borders (browser): one Year dropdown everywhere: the one in a name\'s Period editor closes by its button, outside and Escape; hovering "Period: unknown" changes nothing; the search field does not stretch (v4 23, 24, 25)', async (pg, S) => {
  await open(pg, S);
  await pg.setViewportSize({ width: 400, height: 1100 });
  eq('0', await pg.locator('#bdMain > .ex-search').evaluate((e) => getComputedStyle(e).flexGrow), 'the search field does not grow in the column (no blank box under it)');
  await pg.evaluate(() => { const s = shapes.find((x) => x.type === 'kingdom'); shOpen(s.id); });
  // 26: the pointer over the open card (or a closed row) changes nothing: the card keeps its cream background
  const bg = () => pg.locator('#shList .bd-item').evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundColor + '|' + getComputedStyle(e).borderTopColor));
  await pg.mouse.move(395, 855);
  const still = await bg();
  for (const sel of ['#shList .bd-open .bd-head', '#shList .bd-open .bd-actions', '#shList .bd-open .ahm-look']) {
    const el = pg.locator(sel).first();
    await mid(el);
    await el.hover({ position: { x: 4, y: 4 } });
    await pg.waitForTimeout(200);
    eq(still, await bg(), 'hovering ' + sel + ' changes no row background (v4 26)');
  }
  // a closed row reacts like the rows of Explore and Routes: the shared hover colour
  const closed = pg.locator('#shList .bd-item:not(.bd-open)').first();
  await mid(closed.locator('.bd-head'));
  await closed.locator('.bd-head').hover({ position: { x: 4, y: 4 } });
  await pg.waitForTimeout(200);
  eq('rgb(246, 248, 228)', await closed.evaluate((e) => getComputedStyle(e).backgroundColor), 'hovering a closed row gives it the hover colour of every list item');
  await pg.click('#shList .bd-open [data-shact=edit]');
  const row = pg.locator('#shForm .ahm-name').first();
  await mid(row.locator('[data-act=period]'));
  const col = () => row.locator('[data-bind=period]').evaluate((e) => getComputedStyle(e).color);
  const idle = await col();
  await row.locator('.ahm-period .ahm-grow').hover();
  await pg.waitForTimeout(250);
  eq(idle, await col(), 'hovering "Period: unknown" does not recolour it (v4 24)');
  const same = await pg.locator('#shList .bd-open').evaluate((e) => { const c = getComputedStyle(e); return c.getPropertyValue('--a-hover').trim() === c.getPropertyValue('--a').trim() && c.getPropertyValue('--row-hover-bg').trim() === 'transparent'; });
  ok(same, 'inside the open card the hover colour of <b> and rows is the idle one (sidebar.css li:hover rules neutralised)');
  await row.locator('[data-act=period]').click();
  const dd = row.locator('.ahm-period-body .ahm-fmt').first(),
    isOpen = () => dd.evaluate((e) => e.open);
  await dd.locator('> summary').click();
  ok(await isOpen(), 'the Year menu of the Period editor opens');
  await dd.locator('> summary').click();
  ok(!(await isOpen()), 'a second click on its button closes it');
  await dd.locator('> summary').click();
  await pg.click('#side .ahm-brand'); // outside the form: the open menu may cover the headings
  ok(!(await isOpen()), 'a click outside closes it');
  await dd.locator('> summary').click();
  await pg.keyboard.press('Escape');
  ok(!(await isOpen()), 'Escape closes it');
});
scenario('borders (browser): a colour change shows at once: the ring moves with the swatch; a colour outside the swatches rings the custom circle (v4 17)', async (pg, S) => {
  await open(pg, S);
  await openFirstCard(pg);
  const sw = pg.locator('#shList [data-swatches] .ahm-sw:not(.ahm-pick)');
  const state = () => pg.evaluate(() => ({ on: [...document.querySelectorAll('#shList [data-swatches] .ahm-sw:not(.ahm-pick)')].map((x, i) => (x.querySelector('input').checked ? i : -1)).filter((i) => i >= 0), val: document.querySelector('#shColor').value, custom: document.querySelector('#shColor').parentElement.classList.contains('ahm-on'), color: shCur().color }));
  const posts = [];
  pg.on('request', (r) => r.method() === 'POST' && /shape/i.test(r.url()) && posts.push(r.url()));
  for (const i of [3, 5]) {
    await sw.nth(i).click();
    await pg.waitForTimeout(300);
    const col = await sw.nth(i).locator('input').inputValue(),
      a = await state();
    eq([i], a.on, 'swatch ' + i + ' has the ring');
    eq(col, a.color, 'swatch ' + i + ' is the saved colour');
    eq(col, a.val, 'the custom input follows');
    ok(!a.custom, 'the custom circle has no ring while a swatch has it');
  }
  eq(2, posts.length, 'one save per click');
  await pg.evaluate(() => {
    const i = document.querySelector('#shColor');
    i.value = '#123456';
    i.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await pg.waitForTimeout(300);
  const b = await state();
  eq([], b.on, 'no swatch has the ring for a custom colour');
  ok(b.custom && b.color === '#123456', 'the custom circle has it: ' + JSON.stringify(b));
  ok(/0px 0px 0px 2px/.test(await pg.locator('#shColor').evaluate((e) => getComputedStyle(e.parentElement).boxShadow)), 'the ring on the circle is drawn');
  // swatch fill comes from --c, not an inline background
  ok(await sw.first().evaluate((e) => !e.style.background && !!e.style.getPropertyValue('--c')), 'swatches colour through --c');
});
scenario('borders (browser): both search fields are the shared field: typing shows the clear button, clicking it empties and refilters (v4 9)', async (pg, S) => {
  await open(pg, S);
  const clear = pg.locator('.clear[data-clearfor=shQ]');
  ok(await clear.evaluate((e) => e.hidden), 'no clear button while the field is empty');
  const all = await pg.locator('#shList li[data-sid]').count();
  await pg.fill('#shQ', 'zzzzqq');
  ok(!(await clear.evaluate((e) => e.hidden)), 'the clear button shows with text');
  eq(0, await pg.locator('#shList li[data-sid]').count(), 'the list is filtered');
  await clear.click();
  eq('', await pg.inputValue('#shQ'), 'clear empties the field');
  eq(all, await pg.locator('#shList li[data-sid]').count(), 'and the list is back');
  await pg.click('[data-shadd=open]');
  await pg.waitForTimeout(300);
  const c2 = pg.locator('.clear[data-clearfor=shGeoQ]');
  ok(await pg.locator('#shGeoQ').evaluate((e) => !!e.closest('.field')), 'the add view search is a .field');
  await pg.fill('#shGeoQ', 'Lori');
  ok(!(await c2.evaluate((e) => e.hidden)), 'its clear button shows');
  await c2.click();
  eq('', await pg.inputValue('#shGeoQ'), 'and empties it');
});
scenario('borders (browser): "also called" shows only for an old name found by the search; other names sit on one line; no documentation block (v4 6, 12, 13)', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(() => {
    const s = shapes.find((x) => x.type === 'kingdom');
    s.names.push({ lang: 'xur', name: 'Zzurartu', date_from: null, date_to: null }, { lang: 'hy', name: 'Zzուրարտու', date_from: null, date_to: null });
    shRenderList();
  });
  const row = (n) => pg.locator('#shList li[data-sid]', { hasText: n });
  await pg.fill('#shQ', 'Zzurartu');
  ok(/also called Zzurartu/.test(await pg.locator('#shList').innerText()), 'an old name found by the search shows "also called ..."');
  await pg.fill('#shQ', '');
  ok(!/also called/.test(await pg.locator('#shList').innerText()), 'no search, no "also called"');
  const id = await pg.evaluate(() => shapes.find((x) => x.type === 'kingdom').id);
  await pg.fill('#shQ', await pg.evaluate((i) => shapeName(shapeById(i), $('#lang').value), id));
  ok(!/also called/.test(await pg.locator('#shList').innerText()), 'the displayed name itself does not say "also called"');
  await pg.fill('#shQ', '');
  await pg.locator('#shList li[data-sid="' + id + '"] .bd-ht').click();
  await pg.waitForTimeout(300);
  const names = pg.locator('#shList .bd-open .bd-names .bd-name');
  ok((await names.count()) >= 2, 'the other names are listed');
  const tops = await names.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  eq(1, new Set(tops).size, 'the other names sit on one line: ' + tops);
  ok(!(await pg.locator('#shList').innerText()).includes('Other titles of this panel'), 'the documentation block of the frames is not in the DOM');
  await pg.click('[data-shadd=open]');
  await pg.waitForTimeout(200);
  const visible = await pg.locator('#shGeoRes .bd-msg, #shGeoRes .bd-status, #shAdd [role=status]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).length);
  ok(visible <= 1, 'at most one status line in the add view at a time: ' + visible);
});
scenario('borders (browser): the pinned bar has its top line in the list, add and form views, and reaches the panel edges (v4 16)', async (pg, S) => {
  await open(pg, S);
  const bar = () => pg.evaluate(() => {
    const p = [...document.querySelectorAll('#shAdd .ahm-pin, #bdPanel .ahm-pin, .ahm-form > .ahm-pin')].find((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().height > 0), // a fixed bar has no offsetParent
      b = document.querySelector('.body').getBoundingClientRect(),
      r = p.getBoundingClientRect();
    return { line: getComputedStyle(p).borderTopWidth, left: r.left - b.left, right: b.right - r.right, shown: p.getClientRects().length > 0 };
  });
  const check = async (what) => {
    const x = await bar();
    ok(x.shown && x.line === '1px', what + ': a 1px top line (' + JSON.stringify(x) + ')');
    ok(x.left <= 1 && x.right <= 18, what + ': reaches the panel edges (' + JSON.stringify(x) + ')');
  };
  await check('list');
  await pg.click('[data-shadd=open]');
  await pg.waitForTimeout(300);
  await check('add');
  await pg.evaluate(() => shOpenForm({ id: null, kind: 'area', geometry: shapes.find((x) => x.type === 'kingdom').geometry }));
  await pg.waitForTimeout(300);
  await check('form');
});

const openVersionForm = (pg) =>
  pg.evaluate(() => {
    const s = shapes.find((x) => x.type === 'kingdom');
    shOpenForm({ kind: 'area', prevId: s.id, series: shNewUuid(), names: s.names, type: s.type, source: '', geometry: s.geometry, look: { color: s.color, opacity: s.opacity, label: s.label } });
  });
const mid = (loc) => loc.evaluate((e) => e.scrollIntoView({ block: 'center' })); // the sticky bar must not sit on the element we click or hover
scenario('borders (browser): form: "+N" is an outlined pill; the date message never sits under the Year pill; the Unknown | Exact track has no hover of its own (v4 18, 19, 20)', async (pg, S) => {
  await open(pg, S);
  await openVersionForm(pg);
  const f = pg.locator('#bdPanel');
  // 18: "+N" like the Year pill, not daisyUI's soft grey-blue box
  const more = f.locator('.ahm-more > summary:visible').first();
  ok((await more.count()) === 1, 'the form has a visible "+N" button');
  const m = await more.evaluate((e) => {
    const c = getComputedStyle(e);
    return { border: c.borderTopWidth, radius: parseFloat(c.borderTopLeftRadius), h: e.getBoundingClientRect().height };
  });
  eq('1px', m.border, '+N has a 1px border');
  ok(m.radius >= 14, '+N is a pill: ' + m.radius);
  eq(28, Math.round(m.h), '+N is 28px high');
  await mid(more);
  await more.hover();
  await pg.waitForTimeout(200);
  // 19: a long date message wraps in its own track; the Year pill is never on top of it, also at 360px
  const began = f.locator('.ahm-date').first();
  await mid(began.locator('input[type=radio]').nth(1));
  await began.locator('input[type=radio]').nth(1).click({ force: true });
  await pg.waitForTimeout(300); // the field redraws after the click
  ok(await f.locator('.ahm-date').first().locator('input[type=radio]').nth(1).isChecked(), 'Exact is chosen');
  for (const w of [400, 360]) {
    await pg.setViewportSize({ width: w, height: 860 });
    await began.locator('[data-f=y]').first().fill('0');
    await pg.waitForTimeout(150);
    const r = await began.evaluate((e) => {
      const a = e.querySelector('.ahm-fmt').getBoundingClientRect(),
        h = e.querySelector('[data-bind="preview"]'),
        b = h.getBoundingClientRect(),
        pane = document.querySelector('.body').getBoundingClientRect();
      return { text: h.textContent.trim(), apart: a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5, inside: b.left >= pane.left - 1 && b.right <= pane.right + 1 };
    });
    ok(/Year must be a whole number/.test(r.text), w + 'px: the message is shown: ' + r.text);
    ok(r.apart, w + 'px: the Year pill and the message do not overlap');
    ok(r.inside, w + 'px: the message stays inside the panel');
  }
  await pg.setViewportSize({ width: 400, height: 860 });
  // 20: no hover effect of our own on the Unknown | Exact track (owner: annoying); it must look as in Layers
  const seg = began.locator('.ahm-modes input'),
    look = (i) => seg.nth(i).evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, color: getComputedStyle(e).color, h: e.getBoundingClientRect().height }));
  const idle = await look(0);
  await mid(seg.nth(0));
  await seg.nth(0).hover();
  await pg.waitForTimeout(250);
  eq(await look(0), idle, 'hovering the unchecked segment changes nothing');
  ok(!/\.ahm-(modes|seg)[^{]*:hover/.test(require('fs').readFileSync(require('path').join(__dirname, '../../app/css/shapes.css'), 'utf8')), 'shapes.css has no :hover rule on the mode track');
});

scenario('borders (browser): an open form waits in its tab: in its row and as a full view', async (pg, S) => {
  await open(pg, S);
  const name = pg.locator('#shForm input[type=text]:visible').first();
  const away = () => pg.evaluate(() => (tab('rivers'), tab('shapes')));
  const id = await pg.evaluate(() => shapes.find((x) => x.type === 'kingdom').id);
  await pg.evaluate((i) => shOpen(i), id);
  await pg.click('#shList [data-shact=edit]');
  await name.fill('Typed in the row');
  await away();
  eq('Typed in the row', await name.inputValue());
  eq(true, await pg.locator('#shList #shForm').isVisible(), 'the form is in its row again');
  await pg.click('[data-shact=cancel]');
  await pg.evaluate((i) => shOpenForm({ id: null, kind: 'area', geometry: shapeById(i).geometry }), id);
  await name.fill('Typed in the full view');
  await pg.evaluate(() => tab('rivers'));
  eq(false, await pg.locator('#shForm').isVisible(), 'the other tab does not show it');
  await pg.evaluate(() => tab('shapes'));
  eq('Typed in the full view', await name.inputValue());
  eq(true, await pg.locator('#bdPanel #shForm').isVisible(), 'the full view is back');
});

scenario('borders (browser): a real double click on a closed row opens it and moves the map (T-143)', async (pg, S) => {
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

scenario('borders (browser): the data is loaded only after dist/ui.js has run', async (pg, S) => {
  await open(pg, S);
  let released = false;
  const early = [];
  pg.on('request', (r) => !released && ['fetch', 'xhr'].includes(r.resourceType()) && early.push(r.url()));
  await pg.route(/dist\/ui\.js/, async (route) => {
    await new Promise((done) => setTimeout(done, 800));
    released = true;
    await route.continue();
  });
  await pg.goto(S.base + '/?order=1');
  await pg.waitForFunction(() => shapes.length > 0);
  eq([], early, 'no data request before the bundle');
});

/* global fields, searchField */
scenario('borders (browser): the visibility switch and the search field have the markup of the shared classic controls', async (pg, S) => {
  await open(pg, S);
  const pair = await pg.evaluate(() => {
    const clean = (el) => el.outerHTML.replace(/<!--.*?-->/g, '').replace(/>\s+</g, '><');
    const tri = document.querySelector('#shList .ahm-tri'),
      input = tri.querySelector('input'),
      made = fields.tri({ name: input.name, value: tri.querySelector('input:checked').value, id: input.dataset.vis });
    const onScreen = (t) => [...t.querySelectorAll('input')].map((i) => [i.name, i.value, i.checked, i.dataset.vis, i.getAttribute('aria-label'), i.parentElement.title]);
    const field = document.querySelector('#rtQ').closest('.ex-search'),
      classic = searchField('rtQ', document.querySelector('#rtQ').placeholder, document.querySelector('#rtQ').getAttribute('aria-label'));
    const attrs = (el) => [...el.querySelectorAll('*')].map((n) => [n.localName, ...[...n.attributes].map((a) => a.name + '=' + a.value).filter((a) => !a.startsWith('value=')).sort()].join(' '));
    return { tri: [onScreen(tri), onScreen(made)], triBox: [attrs(tri).length, attrs(made).length, tri.className, made.className], field: [attrs(field), attrs(classic)], fieldBox: [field.className, clean(classic).includes('type="search"')] };
  });
  eq(pair.tri[1], pair.tri[0]);
  eq([pair.triBox[1], pair.triBox[3]], [pair.triBox[0], pair.triBox[2]]);
  eq(pair.field[1], pair.field[0]);
});

scenario('borders (browser): the look editor of a card is that of the shared classic control, and its numbers follow the sliders', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(() => shOpen(shapes.find((x) => x.type === 'kingdom').id));
  const pair = await pg.evaluate(() => {
    const el = document.querySelector('#shList .ahm-look'),
      s = shapeById(sh.open),
      made = fields.look({ prefix: 'sh', color: s.color, opacity: s.opacity, opLabel: 'Fill opacity', minOpacity: 0, width: null, label: s.label, disabled: false });
    const state = (root) => [...root.querySelectorAll('input, output')].map((i) => [i.localName, i.id, i.name, i.value, i.checked ?? null, i.disabled ?? null, i.min ?? null]);
    const text = (root) => [...root.querySelectorAll('h4, span')].map((n) => n.textContent.trim()).join('|');
    return { on: [state(el), text(el), el.querySelector('[data-widthrow]').hidden], made: [state(made), text(made), made.querySelector('[data-widthrow]').hidden] };
  });
  eq(pair.made, pair.on);
  await pg.locator('#shOp').evaluate((i) => ((i.value = '0.6'), i.dispatchEvent(new Event('input', { bubbles: true }))));
  eq('60%', await pg.locator('#shOpVal').textContent());
});

/* global lySet, layers, layerNotes, categories */
scenario('borders (browser): the layer section of a card is that of the shared classic control', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(() => {
    lySet([...layers, { id: 'layer-for-this-test', names: [{ lang: 'en', name: 'Trade' }], color: '#a12', members: [] }], layerNotes, categories);
    shOpen(shapes.find((x) => x.type === 'kingdom').id);
  });
  const pair = await pg.evaluate(() => {
    const el = document.querySelector('#shList .ahm-lysec');
    const names = (sel) => [...el.querySelectorAll(sel)].map((n) => n.textContent.trim());
    const items = [...el.querySelectorAll('.ex-chip')].map((c) => ({ id: c.dataset.lid, name: c.textContent.trim(), color: c.querySelector('[data-dot]').style.getPropertyValue('--c') })),
      free = [...el.querySelectorAll('[data-addly]')].map((b) => ({ id: b.dataset.lid, name: b.textContent.trim(), color: b.querySelector('[data-dot]').style.getPropertyValue('--c') }));
    const made = fields.layerSection(items, free, { can: true, label: names('.ex-sec')[0], onOpen() {}, onLeave() {}, onAdd() {} });
    const shape = (root) => [...root.querySelectorAll('*')].map((n) => [n.localName, ...[...n.attributes].map((a) => a.name + '=' + a.value.replace(/\s+/g, ' ').trim()).filter((a) => a !== 'style=').sort()].join(' '));
    return { on: shape(el), made: shape(made), free: free.length };
  });
  eq(pair.made, pair.on);
  ok(pair.free > 0, 'there is a layer to add to');
  await pg.click('#shList .ahm-addly-btn');
  await pg.locator('#shList [data-addly]', { hasText: 'Trade' }).click();
  await pg.waitForFunction(() => !document.querySelector('#shList .ahm-addly').open);
});

/* global LANGS, shapeKind */
scenario('borders (browser): the edit form has the names, type pills and dates of the shared classic controls, and saves them', async (pg, S) => {
  await open(pg, S);
  await pg.evaluate(() => {
    const s = shapes.find((x) => x.type === 'kingdom');
    shOpenForm({ id: s.id, kind: shapeKind(s.geometry), ...s });
  });
  await pg.waitForSelector('#shForm .ahm-name');
  const got = await pg.evaluate(() => {
    const form = document.querySelector('#shForm'),
      s = shapeById(sh.form.id);
    const names = [...form.querySelectorAll('[data-names] .ahm-name')].map((r) => [r.querySelector('.ahm-pills').dataset.value, r.querySelector('[data-value="name"]').value]);
    const dates = ['from', 'to'].map((w) => JSON.stringify(fields.dateRead(form.querySelector(`[data-${w}] .ahm-date`))));
    return {
      names,
      wantNames: s.names.map((n) => [n.lang, n.name]),
      dates,
      wantDates: [s.date_from, s.date_to].map((d) => JSON.stringify(d || null)),
      type: [form.querySelector('[data-type] .ahm-pills').dataset.value, s.type],
      icons: [...form.querySelectorAll('[data-type] .ahm-pill')].every((b) => b.firstElementChild.localName !== 'span'),
      add: form.querySelector('[data-act="addname"]').textContent.trim(),
    };
  });
  eq(got.wantNames, got.names);
  eq(got.wantDates, got.dates);
  eq(got.type[1], got.type[0]);
  ok(got.icons, 'every type pill has its marker');
  await pg.click('#shForm [data-act="addname"]');
  const last = pg.locator('#shForm [data-names] .ahm-name').last();
  eq('en', await last.locator('.ahm-pills').getAttribute('data-value'), 'a new name is in the language of the page');
  await last.locator('[data-value="name"]').fill('Another name');
  await pg.locator('#shForm [data-from] [data-modes] input[value="exact"]').check();
  await pg.locator('#shForm [data-from] input[data-f="y"]').first().fill('900');
  const sent = pg.waitForRequest((r) => r.method() === 'POST' && /shape/.test(r.url()));
  await pg.locator('#shForm [data-shact="save"]').click();
  const body = (await sent).postDataJSON();
  eq('Another name', body.names.at(-1).name);
  eq('exact', body.date_from.mode);
});

/* global shSend */
scenario('borders (browser): the list follows the state by itself, without a render call', async (pg, S) => {
  await open(pg, S);
  const id = await pg.evaluate(() => shapes.find((x) => x.type === 'kingdom').id);
  await pg.evaluate((i) => void shSend('open', { id: i }), id);
  await pg.waitForSelector(`#shList li.bd-open[data-sid="${id}"]`, { timeout: 2000 });
  await pg.evaluate(() => void shSend('close'));
  await pg.waitForSelector('#shList li.bd-open', { state: 'detached', timeout: 2000 });
});
