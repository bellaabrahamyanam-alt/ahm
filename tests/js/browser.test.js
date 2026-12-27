// Behaviour in a real browser (headless Chromium via Playwright) against the dev server on a throw-away copy of the data.
// The map library (MapLibre) is replaced by a stand-in, so map DRAWING is not exercised; everything else in the page is real.
// Skipped with --no-browser, or when Playwright / Chromium is not available.
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');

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

/** runs fn(page, server) on a fresh server and page; collects page errors and fails if there are any */
const daisyFile = () =>
  [process.env.AHM_DAISYUI_CSS, path.join(__dirname, '..', '..', 'app', 'node_modules', 'daisyui', 'daisyui.css')].filter(Boolean).find((f) => require('fs').existsSync(f));
async function scenario(name, seed, fn) {
  test(name, async () => {
    const pw = playwright();
    if (process.env.AHM_NO_BROWSER || !pw) return console.log('    (browser tests skipped)');
    const S = await start();
    if (seed) seed(S);
    let browser;
    try {
      browser = await pw.chromium.launch();
    } catch (e) {
      await S.stop();
      return console.log('    (Chromium not available: skipped)');
    }
    const pg = await browser.newPage();
    pg.setDefaultTimeout(8000);
    const errs = [];
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    pg.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console ' + m.text());
    });
    pg.on('dialog', (d) => d.accept());
    await pg.route('**/maplibre-gl*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '/* stand-in */' }));
    await pg.route((u) => !u.toString().startsWith(S.base) && !/maplibre-gl/.test(u.toString()), (r) => r.abort());
    const dz = daisyFile(); // daisyUI from node_modules when it exists (the CDN is blocked in the sandbox): the layout tests need its classes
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

// the old format: a date saved as whole seconds by the first version of the date model
const seedOldDate = (S) => {
  const f = path.join(S.root, 'data', 'places.geojson');
  const fc = JSON.parse(fs.readFileSync(f, 'utf8'));
  fc.features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [44, 40] }, properties: { id: '99999999-9999-4999-8999-999999999999', label: 'Intville', type: 'town', date_from: { fmt: 'y', ts: 0, mode: 'exact', ts_to: null }, date_to: null, height_m: null, names: [{ lang: 'en', name: 'Intville' }] } });
  fs.writeFileSync(f, JSON.stringify(fc));
};

// ---- the date block (fields.date) and the pills of the new forms ----
const dateBox = (end) => `#dPlaceForm [data-${end}] .ahm-date`;
const dateMode = (pg, box, mode) => pg.click(`${box} [data-modes] input[value="${mode}"]`);
const dateFmt = async (pg, box, fmt) => {
  await pg.click(`${box} .ahm-fmt summary`);
  await pg.click(`${box} .ahm-menu [data-fmt="${fmt}"]`);
};
const typePill = async (pg, code) => {
  const pill = pg.locator(`#dPlaceForm [data-type] [data-code="${code}"]`);
  if (await pill.isVisible()) return pill.click();
  await pg.click('#dPlaceForm [data-type] .ahm-more summary'); // the rest are in the +N menu
  await pg.click(`#dPlaceForm [data-type] [data-menu] input[value="${code}"]`);
};

scenario('browser: languages, optional dates in many formats, mountain height, notes, ISO storage', seedOldDate, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
    ok(!(await pg.content()).includes('colours.css'), 'index.html does not mention colours.css');
    ok(await pg.evaluate(()=>languages.length)===6, 'language dictionary loaded (6)');
    await pg.click('[data-tab=more]'); await pg.click('#more-lang > summary'); // Languages is a fold in More
    ok((await pg.locator('#langList li').count())===6, 'Languages tab lists 6');
    ok(await pg.locator('#lgNew').count()===1 && await pg.locator('#lgAdd').count()===0, 'admin sees the + Add language button, no form yet (dev has no login)');
    await pg.click('#lgNew'); ok(await pg.locator('#lgAdd').count()===1, '+ Add language opens the form');
    // add language
    await pg.fill('#lgCode','xcl'); await pg.fill('#lgName','Classical Armenian'); await pg.fill('#lgNative','Գրաբար'); await pg.click('#lgAdd'); await pg.waitForTimeout(500);
    ok((await pg.locator('#langList li').count())===7, 'language added -> 7');
    await pg.click('#lgNew'); await pg.fill('#lgCode','xcl'); await pg.fill('#lgName','dup'); await pg.click('#lgAdd'); await pg.waitForTimeout(400);
    ok(/already/.test(await pg.locator('#lgErr').innerText()), 'duplicate language refused: '+await pg.locator('#lgErr').innerText());
    // new place dialog
    await pg.evaluate(()=>openDlg('place',{lon:44.5,lat:40.1,name:'Testville'}));
    const langs = await pg.locator('#dPlaceForm .ahm-name [data-pills] [data-code]').count();
    eq(7, langs, 'the name language offers the 7 dictionary entries');
    // dates optional: save with unknown dates
    await typePill(pg, 'village');
    eq('none', await pg.getAttribute(dateBox('from'), 'data-mode'), 'date defaults to Unknown');
    await pg.click('#dSave'); await pg.waitForTimeout(800);
    ok(await pg.evaluate(()=>places.some(p=>p.names.some(n=>n.name==='Testville') && p.date_from===null && p.date_to===null)), 'place saved with no dates');
    // place with date in DD.MM.YYYY format, exact, and an end as a range of centuries
    await pg.evaluate(()=>openDlg('place',{lon:44.6,lat:40.2,name:'Datetown'}));
    await typePill(pg, 'town');
    await dateMode(pg, dateBox('from'), 'exact'); await dateFmt(pg, dateBox('from'), 'dmy');
    for (const [f, v] of [['d', '21'], ['m', '3'], ['y', '1500']]) await pg.fill(`${dateBox('from')} [data-f="${f}"]`, v);
    await dateMode(pg, dateBox('to'), 'range'); await dateFmt(pg, dateBox('to'), 'c');
    const g = pg.locator(`${dateBox('to')} .ahm-date-g`);
    await g.nth(0).locator('[data-f="n"]').fill('16'); await g.nth(1).locator('[data-f="n"]').fill('17');
    await pg.click('#dSave'); await pg.waitForTimeout(800);
    const dt=await pg.evaluate(()=>{const p=places.find(p=>p.names.some(n=>n.name==='Datetown')); return p&&[p.date_from,p.date_to,spanText(p.date_from,p.date_to)];});
    ok(dt && dt[0].fmt==='dmy' && dt[0].ts==='1500-03-21T00:00:00Z', 'dmy date stored as ISO 8601: '+JSON.stringify(dt));
    ok(dt && dt[1].ts==='1501-01-01T00:00:00Z' && dt[1].ts_to==='1601-01-01T00:00:00Z', 'range ends are ISO text: '+JSON.stringify(dt));
    ok(dt && dt[1].mode==='range' && dt[1].fmt==='c', 'century range stored');
    // bad date: 30 Feb
    await pg.evaluate(()=>openDlg('place',{lon:44.7,lat:40.3,name:'Badday'}));
    await dateMode(pg, dateBox('from'), 'exact'); await dateFmt(pg, dateBox('from'), 'ymd');
    for (const [f, v] of [['y', '2023'], ['m', '2'], ['d', '30']]) await pg.fill(`${dateBox('from')} [data-f="${f}"]`, v);
    await pg.click('#dSave'); await pg.waitForTimeout(300);
    ok(/no day 30/.test(await pg.locator('#dPlaceForm').innerText()), 'invalid day refused next to the field');
    // mountain: dates hidden, height shown
    await typePill(pg, 'mountain');
    ok(await pg.locator('#dPlaceForm [data-when]').isHidden() && await pg.locator('#dPlaceForm [data-height]').isVisible(), 'mountain: dates hidden, height shown');
    await pg.fill('#dPlaceForm [data-f="height"]','5137'); await pg.click('#dSave'); await pg.waitForTimeout(800);
    ok(await pg.evaluate(()=>places.some(p=>p.names.some(n=>n.name==='Badday')&&p.type==='mountain'&&p.height_m===5137&&p.date_from===null)), 'mountain saved with height 5137, no dates');
    // mountain without height
    await pg.evaluate(()=>openDlg('place',{lon:44.8,lat:40.4,name:'Nohigh'})); await typePill(pg, 'mountain'); await pg.click('#dSave'); await pg.waitForTimeout(700);
    ok(await pg.evaluate(()=>places.some(p=>p.names.some(n=>n.name==='Nohigh')&&p.height_m===null)), 'mountain saved without height');
    // note: the one inline note form (language pills, approx date), opened from the place card
    const pid=await pg.evaluate(()=>places.find(p=>p.names.some(n=>n.name==='Datetown')).id);
    await pg.evaluate(id=>show(id),pid); await pg.waitForTimeout(500);
    await pg.click('#list .ex-card [data-ex="addnote"], #detail .ex-card [data-ex="addnote"]'); await pg.waitForTimeout(300);
    ok((await pg.locator('.ex-nf [data-lang] .ahm-pill, .ex-nf [data-lang] .ahm-plus').count())>=1 && (await pg.locator('.ex-nf select').count())===0, 'note language is the pills, not a select');
    const nd = '.ex-nf .ahm-date';
    await dateMode(pg, nd, 'approx'); await dateFmt(pg, nd, 'm');
    await pg.fill(`${nd} [data-f="n"]`, '2'); await pg.check(`${nd} [data-era="BCE"]`);
    await pg.fill('.ex-nf [data-f="title"]','Millennium note'); await pg.fill('.ex-nf [data-f="text"]','body'); await pg.click('form:has(.ex-nf) [data-act="save"]'); await pg.waitForTimeout(800);
    ok(await pg.evaluate(()=>notes.some(n=>n.title==='Millennium note'&&n.date&&n.date.fmt==='m'&&n.date.mode==='approx')), 'note with approx millennium saved');
    // server rejects unknown language even if the UI is bypassed
    const r=await pg.evaluate(async()=>{const x=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({place:{lat:40,lon:44,type:'village',names:[{lang:'zz',name:'Q'}]}})}); return [x.status,(await x.json()).error];});
    ok(r[0]===400 && /not in the list/.test(r[1]), 'server refuses unknown language: '+r.join(' '));
    // every stored time stamp is ISO text; the seeded old integer date was upgraded
    const allIso=await pg.evaluate(()=>places.every(p=>[p.date_from,p.date_to].every(d=>!d||(typeof d.ts==='string'&&(d.ts_to===null||typeof d.ts_to==='string')))));
    ok(allIso,'all place dates in the browser use ISO time stamps');
    const iv=await pg.evaluate(()=>{const p=places.find(p=>p.names.some(n=>n.name==='Intville')); return p&&p.date_from;});
    ok(iv && iv.ts==='1970-01-01T00:00:00Z', 'old integer ts upgraded: '+JSON.stringify(iv));
    const raw=await (await pg.request.get('' + S.base + '/data/places.geojson')).text();
    ok(!/"ts": *-?\d+[,\s}]/.test(raw) && /"ts": *"[^"]+T00:00:00Z"/.test(raw), 'places.geojson on disk has ISO time stamps only');
    
});

scenario('browser: the Rivers tab lists only rivers, has its own add panel and finds rivers by name without saving them', null, async (pg, S) => {
  const dense = (x0, x1) => { const o = []; for (let x = x0; x <= x1 + 1e-9; x += 0.01) o.push([+x.toFixed(3), +(40 + (x - 44) * 0.2).toFixed(4)]); return o; }; // a river with a point every kilometre or so
  await pg.route('**/nominatim.openstreetmap.org/**', (r) =>
    r.fulfill({ contentType: 'application/json', body: JSON.stringify([
      { display_name: 'Araks, Armenia', osm_type: 'relation', osm_id: 1, type: 'river', addresstype: 'river', geojson: { type: 'MultiLineString', coordinates: [dense(44.0, 44.5), dense(44.5, 45.0)] } },
      { display_name: 'Araks, Turkey', osm_type: 'relation', osm_id: 2, type: 'river', addresstype: 'river', geojson: { type: 'LineString', coordinates: [[42.0, 39.9], [43.0, 40.0]] } },
    ]) }));
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  const saved = await pg.evaluate(async () => {
    const x = await fetch('/api/shape/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names: [{ lang: 'en', name: 'Test river' }], type: 'waterway', color: '#1e88e5', opacity: 1, label: true, source: '', date_from: null, date_to: null, width: 4, geometry: { type: 'LineString', coordinates: [[44.1, 40.0], [44.4, 40.1]] } }) });
    await shReload();
    return x.status;
  });
  ok(saved === 200, 'a river is saved through the shape endpoint');
  await pg.evaluate(() => tab('rivers'));
  ok(await pg.locator('#tab-shapes').isVisible() && (await pg.locator('.tabs .tab-active').innerText()) === 'Rivers', 'the Rivers tab shows the shapes panel and is the selected tab');
  ok(/1 of 1 rivers/.test(await pg.locator('#shCount').innerText()) && (await pg.locator('#shList li[data-sid]').count()) === 1, 'the Rivers list has the river');
  ok(/Add river/.test(await pg.locator('#shAdd').innerText()) && !/Add border/.test(await pg.locator('#shAdd').innerText()), 'the Rivers tab has the river add button, not the border one');
  await pg.click('#shAdd [data-shadd="open"]');
  await pg.fill('#shRvQ', 'Araks'); await pg.press('#shRvQ', 'Enter'); await pg.waitForTimeout(500);
  ok((await pg.locator('#shRvRes li[data-i]').count()) === 2, 'a search finds several rivers');
  ok((await pg.locator('#shRvRes [data-rvact="show"]').count()) === 2, 'found rivers have an eye (show on the map), no save');
  ok((await pg.locator('#shList li[data-sid]').count()) === 1, 'finding rivers saves nothing');
  const leg = await pg.evaluate(async () => {
    sh.draw = { kind: 'line', mode: 'new' }; // the drawing tool asks shRiverLeg for the points between two clicks
    sh.river.on = true; sh.river.clicks = [];
    const far = await shRiverLeg([10, 10], [10.1, 10]), farClicks = sh.river.clicks.length;
    const near = await shRiverLeg([44.1, 40.02], [44.4, 40.08]), nearClicks = sh.river.clicks.length;
    sh.draw = null;
    return { far, farClicks, near: near && near.length, nearClicks, first: near && near[0] };
  });
  ok(leg.far === null && leg.farClicks === 0, 'a click that gets no river section is kept in the line (not recorded to be dropped)');
  ok(leg.near > 25 && leg.nearClicks === 2 && leg.first[0] === 44.1, 'two clicks on the river give its points between them, and only then the clicks are recorded');
  await pg.click('[data-rvact="close"]');
  await pg.evaluate(() => tab('shapes'));
  ok(!/Test river/.test(await pg.locator('#shList').innerText()) && /Add border/.test(await pg.locator('#shAdd').innerText()), 'the Borders tab does not list the river and has its own add button');
  await pg.evaluate(() => tab('rivers'));
  await pg.click('#shList li[data-sid] .bd-ht');
  ok(/Test river/.test(await pg.locator('#shList').innerText()) && (await pg.locator('#shWidth').count()) === 1, 'the river card opens with a Width slider');
});

scenario('browser: tabs, sheets, filters, layers (only / hide / search / create / choose places / notes / delete), categories', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
    ok(await pg.locator('.tabs [data-tab]').count()===6 && await pg.locator('#more-maps #basemap').count()===1, 'six tabs (Explore, Borders, Routes, Rivers, Layers, More); Maps is a fold in More');
    await pg.evaluate(()=>tab('route')); ok(await pg.locator('#more-route').evaluate(e=>e.open) && !(await pg.locator('#more-maps').evaluate(e=>e.open)) && await pg.locator('#tab-more').isVisible(), 'tab(route) opens the Directions fold in More');
    await pg.evaluate(()=>tab('explore'));
    // selected types are shown inside Filters only: no chips under the Filters block
    await pg.evaluate(()=>{state.types.add('settlement');fillTypes();update();});
    ok(await pg.locator('#fActive .chip').count()===0, 'no chip for a selected type');
    ok(/1/.test(await pg.locator('#fcount').innerText()), 'the filter count shows the selected type');
    await pg.evaluate(()=>{state.types.clear();fillTypes();update();});
    // a place opens in the details dock under the list; its row stays in the list and is marked; the map does not move; no Back button
    const rows=await pg.locator('#list li[data-id]').count();
    await pg.click('#list li[data-id] >> nth=1'); await pg.waitForTimeout(300);
    ok(await pg.locator('#list li.ex-open .ex-card').isVisible(), 'the place card opens inside its row');
    ok(await pg.locator('#list li[data-id]').count()===rows, 'the other places stay in the list');
    ok(await pg.locator('[data-act=back]').count()===0, 'no Back button');
    await pg.click('#list li.ex-open .ex-h'); await pg.waitForTimeout(600); eq(0, await pg.locator('#list .ex-card').count(), 'the header folds the card');
    await pg.click('#list li[data-id] >> nth=0'); await pg.fill('#q','tu'); await pg.waitForTimeout(600); eq(0, await pg.locator('#list .ex-card').count(), 'typing in search closes the card');
    ok(await pg.locator('.clear[data-clearfor=q]').isVisible(), 'the search field shows its clear button');
    await pg.click('.clear[data-clearfor=q]'); ok(await pg.inputValue('#q')==='', 'the clear button empties the search');
    
    // The layer parts of this journey (filters, search, create, choose places, notes, delete) moved to tests/js/ui-layers.test.js (own selectors, same behaviour).
    ok(await pg.locator('#more-cat').count()===1 && await pg.locator('#tab-layers #catList').count()===0, 'categories are in the More tab, not in Layers');
    // categories (More tab): table rows, "Add" opens the fields, the pencil opens them under the row
    await pg.click('[data-tab=more]'); await pg.click('#more-cat > summary');
    ok(await pg.locator('#catList li').count()===5, '5 categories listed');
    ok(await pg.locator('#catAdd').count()===1 && await pg.locator('#catSave').count()===0, 'admin sees one Add button, no form yet');
    await pg.click('#catAdd'); ok(await pg.locator('#catSave').count()===1 && await pg.locator('#catCancel').count()===1, 'Add opens the fields with Save and Cancel');
    await pg.click('#catCancel'); ok(await pg.locator('#catAdd').count()===1, 'Cancel closes the fields');
    await pg.click('#catAdd'); await pg.fill('#catForm [data-value=name]','Pilgrimage'); await pg.click('#catSave'); await pg.waitForTimeout(500);
    ok(await pg.locator('#catList li').count()===6, 'category added');
    await pg.click('#catList li:has-text("Pilgrimage") [data-lyact=editcat]'); ok(await pg.locator('#catAdmin #catForm').count()===1 && await pg.locator('#catList li.mr-on:has-text("Pilgrimage")').count()===1, 'the pencil opens the fields under the list and marks the row');
    await pg.fill('#catForm [data-value=name]','Pilgrimages'); await pg.click('#catSave'); await pg.waitForTimeout(500);
    ok(await pg.locator('#catList li:has-text("Pilgrimages")').count()===1, 'category renamed');
    
});

scenario('browser: a new version of a border in one go: the outline opens for editing, Next asks the dates, Save makes a second version of the same series and leaves the first as it was', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  const old = await pg.evaluate(async () => { // the drawing tool needs the real map: a stand-in that hands back a moved outline
    AHM.map.drawShape = ({ coords }) => ({ remove() {}, points: () => [], getGeometry: () => { const r = coords.map((c) => [c[0] + 0.5, c[1] + 0.25]); return { type: 'Polygon', coordinates: [[...r, r[0]]] }; } });
    AHM.map.showPreview = () => {};
    await shReload();
    tab('shapes');
    const s = shapes.find((x) => x.type === 'kingdom');
    shOpen(s.id);
    return { id: s.id, geometry: JSON.stringify(s.geometry), n: shapes.length };
  });
  ok((await pg.locator('[data-shact=addversion]').innerText()).startsWith('New version'), 'the sheet has one button for a new version');
  await pg.click('[data-shact=addversion]');
  ok(await pg.evaluate(() => sh.draw && sh.draw.mode === 'version' && sh.draw.version.prevId !== undefined), 'the button opens the outline for editing (version mode), no form yet');
  ok(/New version: move the points/.test(await pg.locator('#bdPanel').innerText()) && /Next: dates/.test(await pg.locator('#shFinish').innerText()), 'the banner says what to do and the button is Next');
  eq(old.n, await pg.evaluate(() => shapes.length), 'nothing is saved yet');
  await pg.click('#shFinish');
  ok(/New version of/.test(await pg.locator('#bdPanel h3').innerText()), 'Next opens the details form titled as a new version');
  ok(/stays as it is/.test(await pg.locator('#bdPanel').innerText()), 'the form says the first version stays');
  await pg.click('#shForm [data-act=addname]');
  await pg.locator('#shForm [data-value=name]').last().fill('Later outline');
  await pg.click('[data-shact=save]'); await pg.waitForTimeout(800);
  const after = await pg.evaluate(() => shapes.map((s) => ({ id: s.id, series: s.series || null, geometry: JSON.stringify(s.geometry), names: s.names.map((n) => n.name) })));
  eq(old.n + 1, after.length, 'one shape was added');
  const first = after.find((s) => s.id === old.id), added = after.find((s) => s.id !== old.id && s.series === first.series);
  ok(first.series && added, 'both are versions of one series (the first joined it)');
  eq(old.geometry, first.geometry, 'the first version keeps its outline');
  ok(added.geometry !== first.geometry, 'the new version has the moved outline');
  ok(added.names.includes('Later outline'), 'the new name was saved');
  ok(/Versions in time · 2/i.test(await pg.locator('#shList').innerText()) && (await pg.locator('#shList [aria-current]').count()) >= 1, 'the sheet of the new version lists both versions and marks the open one');
  // Cancel in the drawing step brings the first version back
  await pg.evaluate((id) => shOpen(id), old.id);
  await pg.click('[data-shact=addversion]');
  await pg.evaluate(() => shCancelDraw());
  ok(await pg.evaluate((id) => !sh.draw && sh.open === id, old.id), 'cancelling returns to the version we started from');
  eq(old.n + 1, await pg.evaluate(() => shapes.length), 'cancelling saves nothing');
});

scenario('browser: the server names the unknown type in its error', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(800);
  const r = await pg.evaluate(async () => {
    const x = await fetch('/api/shape/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names: [{ lang: 'en', name: 'X' }], type: 'nonsense', color: '#336699', opacity: 0.5, label: true, source: '', date_from: null, date_to: null, geometry: { type: 'Polygon', coordinates: [[[44, 40], [44.5, 40], [44.5, 40.5], [44, 40]]] } }) });
    return { status: x.status, error: (await x.json()).error };
  });
  ok(r.status === 400 && /unknown border type “nonsense”/.test(r.error), 'the error names the type: ' + r.error);
});

scenario('browser: a new version of a route in one go: the path opens for editing, Next asks the dates, Save adds a second version of the series, the first is unchanged and ends the day before', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  const old = await pg.evaluate(async () => {
    const line = [[44.0, 40.0], [44.5, 40.2], [45.0, 40.1]];
    const x = await fetch('/api/shape/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names: [{ lang: 'en', name: 'Test road' }], type: 'trade', color: '#aa5500', opacity: 0.8, label: true, source: '', twoway: true, stops: [], date_from: null, date_to: null, geometry: { type: 'LineString', coordinates: line } }) });
    if (x.status !== 200) return { status: x.status, error: (await x.json()).error };
    await shReload();
    // the drawing tool needs the real map: a stand-in that hands back a moved path
    AHM.map.drawShape = ({ coords, ids }) => { let pts = coords.map((c) => [c[0] + 0.5, c[1] + 0.25]); return { remove() {}, undo() {}, count: () => pts.length, points: () => pts, ids: () => ids, flags: () => [], ready: async () => {} }; };
    const s = shapes.find((r) => r.names.some((n) => n.name === 'Test road'));
    rtOpen(s.id);
    return { id: s.id, geometry: JSON.stringify(s.geometry), n: shapes.length };
  });
  ok(old.id, 'the route was saved: ' + JSON.stringify(old));
  ok((await pg.locator('[data-rtact=addversion]').innerText()).startsWith('New version'), 'the route card has the button');
  await pg.click('[data-rtact=addversion]');
  ok(await pg.evaluate(() => rts.draw && rts.draw.mode === 'version'), 'the button opens the path for editing (version mode), no form yet');
  ok(/Next: dates/.test(await pg.locator('#rtFinish').innerText()) && /New version: move the points/.test(await pg.locator('#rtAdd').innerText()), 'banner and button say what to do');
  eq(old.n, await pg.evaluate(() => shapes.length), 'nothing is saved yet');
  await pg.click('#rtFinish');
  ok(/New version of/.test(await pg.locator('#rtForm h3.rt-title').innerText()) && /stays as it is/.test(await pg.locator('#rtForm').innerText()), 'Next opens the form titled as a new version');
  eq('Test road', await pg.locator('#rtNames .ahm-name input[type="text"]').first().inputValue(), 'the name is taken over');
  // the dates: began in the year 1200
  await pg.check('#rtForm [data-from] .ahm-date input[value=exact]'); await pg.fill('#rtForm [data-from] .ahm-date [data-f=y]', '1200');
  await pg.click('[data-rtact=save]'); await pg.waitForTimeout(900);
  const after = await pg.evaluate(() => shapes.map((s) => ({ id: s.id, series: s.series || null, geometry: JSON.stringify(s.geometry), color: s.color, to: s.date_to })));
  eq(old.n + 1, after.length, 'one route was added');
  const first = after.find((s) => s.id === old.id), added = after.find((s) => s.id !== old.id && s.series === first.series);
  ok(first.series && added, 'both are versions of one series');
  eq(old.geometry, first.geometry, 'the first version keeps its path');
  ok(added.geometry !== first.geometry, 'the new version has the moved path');
  eq('#aa5500', added.color, 'the look is taken over');
  ok(first.to !== null, 'the first version now ends before the new one: ' + JSON.stringify(first.to));
  ok(/Versions in time · 2/i.test(await pg.locator('#rtList li.rt-open').innerText()), 'the route card lists both versions');
  // Cancel in the drawing step returns to the route
  await pg.evaluate((id) => rtOpen(id), old.id);
  await pg.click('[data-rtact=addversion]');
  await pg.click('[data-rtadd=canceldraw]');
  ok(await pg.evaluate((id) => !rts.draw && rts.open === id, old.id), 'cancelling returns to the route we started from');
  eq(old.n + 1, await pg.evaluate(() => shapes.length), 'cancelling saves nothing');
});

scenario('browser: names over time (T-043): a name with a period saves in the place form, a wrong order is refused, nameAt picks the name of the moment', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => openDlg('place', { lon: 44.5, lat: 40.1, name: 'Newname' }));
  const rows = pg.locator('#dPlaceForm .ahm-name');
  eq(1, await rows.locator('[data-period]').count(), 'every name row has a Period part');
  await pg.click('#dPlaceForm [data-act="addname"]');
  eq(2, await rows.locator('[data-period]').count(), 'a row added with "Add another name" has it too');
  const row = rows.nth(1);
  await row.locator('[data-value="name"]').fill('Oldname');
  await row.locator('[data-act="period"]').click();
  const [from, to] = [row.locator('.ahm-date').nth(0), row.locator('.ahm-date').nth(1)];
  await from.locator('[data-modes] input[value="exact"]').click(); await from.locator('[data-f="y"]').fill('1300');
  await to.locator('[data-modes] input[value="exact"]').click(); await to.locator('[data-f="y"]').fill('1200');
  await typePill(pg, 'village');
  await pg.click('#dSave'); await pg.waitForTimeout(400);
  ok(/before|earlier|order|after/i.test(await pg.locator('#dPlaceForm').innerText()), 'a period that ends before it begins is refused next to the names');
  await to.locator('[data-f="y"]').fill('1500');
  await pg.click('#dSave'); await pg.waitForTimeout(800);
  const r = await pg.evaluate(() => {
    const p = places.find((x) => x.names.some((n) => n.name === 'Newname'));
    const sec = (y) => Date.parse(`${String(y).padStart(4, '0')}-06-01T00:00:00Z`) / 1000;
    return { names: p.names.map((n) => [n.name, !!n.date_from, !!n.date_to]), at1400: nameAt(p, 'en', sec(1400)), at1600: nameAt(p, 'en', sec(1600)), off: nameAt(p, 'en', null) };
  });
  eq(JSON.stringify([['Newname', false, false], ['Oldname', true, true]]), JSON.stringify(r.names), 'the period was saved on the second name only');
  eq('Oldname', r.at1400, 'inside its period the old name is the name');
  eq('Newname', r.at1600, 'outside every period the first name is the name');
  eq('Newname', r.off, 'with no moment (time bar off) the first name, as before');
});

scenario('browser: foundation: the Period / Moment footer, language and type pills, the date format menu', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  ok((await pg.locator('#foot').count()) === 1 && (await pg.locator('#tbOpen, #timebar').count()) === 0, 'the footer is there and the old time bar is gone');
  eq('Any', (await pg.locator('#ftRange').innerText()).trim(), 'Period reads Any at the start');
  eq(48, await pg.locator('#ftBars i').count(), 'the histogram has 48 steps');
  const bar0 = await pg.evaluate(() => document.querySelector('#ftBars i'));
  await pg.evaluate(() => { const f = document.querySelector('#ftFrom'); f.value = '400'; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => periodActive()), 'moving the handle sets the Period filter');
  ok(!/Any/.test(await pg.locator('#ftRange').innerText()), 'the footer shows the new range');
  eq(48, await pg.locator('#ftBars i').count(), 'still 48 bars after a redraw');
  await pg.click('#ftClear'); await pg.waitForTimeout(200);
  ok(!(await pg.evaluate(() => periodActive())) && /Any/.test(await pg.locator('#ftRange').innerText()), 'the cross resets the Period to Any');
  await pg.evaluate(() => document.querySelector('#ftModeMoment').click()); await pg.waitForTimeout(200);
  ok(await pg.locator('#ftDate').isVisible() && (await pg.evaluate(() => AHM.state.get('time').at)) !== null, 'Moment shows the Moment controls and sets the moment');
  ok(!(await pg.locator('#ftFrom').isVisible()), 'the Period handles are hidden in Moment');
  await pg.evaluate(() => document.querySelector('#ftSpeed input[value="50"]').click());
  eq(50, await pg.evaluate(() => AHM.state.get('time').speed), 'the speed buttons set the speed');
  await pg.evaluate(() => document.querySelector('#ftModePeriod').click()); await pg.waitForTimeout(200);
  ok(/Any/.test(await pg.locator('#ftRange').innerText()) && (await pg.evaluate(() => AHM.state.get('time').at)) === null, 'Period returns to the Period footer');
  await pg.evaluate(() => openDlg('place', { lon: 44.5, lat: 40.1, name: 'Pillville' }));
  await pg.click('#dPlaceForm .ahm-name [data-pills] [data-code="hy"]');
  eq('hy', await pg.locator('#dPlaceForm .ahm-name .ahm-pills').getAttribute('data-value'), 'a language pill sets the value');
  await typePill(pg, 'village');
  eq('village', await pg.locator('#dPlaceForm [data-type] .ahm-pills').getAttribute('data-value'), 'a type pill sets the type');
  const box = dateBox('from'), menu = pg.locator(`${box} .ahm-menu`);
  await dateMode(pg, box, 'exact');
  await pg.click(`${box} .ahm-fmt summary`);
  ok(await menu.isVisible(), 'the format button opens the menu');
  await pg.click(`${box} .ahm-menu [data-fmt="dmy"]`);
  eq('dmy', await pg.getAttribute(box, 'data-fmt'), 'choosing a format in the menu sets the format');
  ok(!(await menu.isVisible()), 'the menu closes after the choice');
});

scenario('browser: the period filter is the shared date block: empty is no limit, one format for both ends', null, async (pg, S) => {
  await pg.setViewportSize({ width: 1280, height: 900 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  await pg.click('#fbtn');
  eq([null, null], await pg.evaluate(() => periodBounds()), 'empty fields set no limit');
  await pg.fill('#fFrom [data-f="y"]', '500');
  ok(await pg.evaluate(() => { const [a, b] = periodBounds(); return a !== null && b === null; }), 'a typed year limits one end');
  await pg.click('#fFrom .ahm-fmt summary');
  await pg.click('#fFrom .ahm-menu [data-fmt="c"]');
  eq('c', await pg.getAttribute('#fTo .ahm-date', 'data-fmt'), 'the format is copied to the other end');
  eq(null, await pg.evaluate(() => periodBounds()[1]), 'the empty end stays without a limit');
});

scenario('browser: foundation v2: kit fills templates, states, field errors, list keeps rows', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(800);
  const r = await pg.evaluate(() => {
    const box = document.createElement('div'); document.body.append(box);
    const out = {};
    kit.state(box, 'error', 'Could not load <b>x</b>', () => (window.__retried = true));
    out.errText = box.textContent.trim().startsWith('Could not load <b>x</b>') && !box.querySelector('b'); // text, never markup
    box.querySelector('[data-retry]').click(); out.retried = window.__retried === true;
    kit.state(box, 'empty', 'Nothing here'); out.empty = !!box.querySelector('p') && box.textContent.includes('Nothing here');
    kit.state(box, 'loading', 'Loading'); out.skeleton = box.querySelectorAll('.skeleton').length === 3;
    kit.state(box, 'down', 'Service down'); out.downNoRetry = box.querySelector('[data-retry]').hidden === true;
    const inp = document.createElement('input'); inp.className = 'input'; box.replaceChildren(inp);
    kit.invalid(inp, 'Required'); out.inv = inp.classList.contains('input-error') && inp.getAttribute('aria-invalid') === 'true' && /Required/.test(box.textContent);
    kit.clear(box); out.cleared = !inp.classList.contains('input-error') && box.querySelectorAll('[data-field-error]').length === 0;
    const ul = document.createElement('ul'); document.body.append(ul);
    kit.list(ul, [{ id: 1 }, { id: 2 }], 't-toast', (n, it) => kit.fill(n, { text: 'n' + it.id }));
    const first = ul.children[0];
    kit.list(ul, [{ id: 2 }, { id: 1 }, { id: 3 }], 't-toast', (n, it) => kit.fill(n, { text: 'n' + it.id }));
    out.keyed = ul.children[1] === first && [...ul.children].map((c) => c.dataset.id).join() === '2,1,3';
    kit.list(ul, [{ id: 3 }], 't-toast', () => {}); out.removed = ul.children.length === 1;
    return out;
  });
  for (const k of Object.keys(r)) ok(r[k] === true, 'kit: ' + k);
});

scenario('browser: foundation v2: confirm (five texts of s068/s069), toast, Escape and Cancel', null, async (pg, S) => {
  await pg.goto(S.base + '/'); await pg.waitForTimeout(800);
  const ask = (kind, vars) => pg.evaluate(([k, v]) => { window.__r = null; dialogs.confirm(k, v).then((x) => (window.__r = x)); }, [kind, vars]);
  const texts = {
    delete: ['Delete “Kingdom of Urartu”?', 'Delete', { name: 'Kingdom of Urartu' }],
    'remove-type': ['Remove the type “Fortress”?', 'Remove', { name: 'Fortress' }],
    'delete-layer': ['Delete the layer “Artaxiad capitals”?', 'Delete', { name: 'Artaxiad capitals' }],
    import: ['Import 8 shapes as borders?', 'Import', { count: 8, type: 'Territory or area' }],
    'discard-route': ['Discard this route?', 'Discard', {}],
  };
  for (const [kind, [title, okText, vars]] of Object.entries(texts)) {
    await ask(kind, vars);
    ok(await pg.locator('.ahm-cbar').isVisible(), kind + ': open');
    eq(title, (await pg.locator('.ahm-cbar b').innerText()).trim(), kind + ': title');
    eq(okText, (await pg.locator('.ahm-cbar [data-ok]').innerText()).trim(), kind + ': ok button');
    eq(kind !== 'import', await pg.locator('.ahm-cbar [data-ok]').evaluate((e) => e.classList.contains('btn-error')), kind + ': danger colour');
    await pg.click('.ahm-cbar [data-ok]'); await pg.waitForTimeout(50);
    eq(true, await pg.evaluate(() => window.__r), kind + ': OK answers true');
  }
  await ask('delete', { name: 'X' }); await pg.click('.ahm-cbar [data-cancel]'); await pg.waitForTimeout(50);
  eq(false, await pg.evaluate(() => window.__r), 'Cancel answers false');
  await ask('delete', { name: 'X' }); await pg.keyboard.press('Escape'); await pg.waitForTimeout(50);
  eq(false, await pg.evaluate(() => window.__r), 'Escape answers false');
  await pg.evaluate(() => dialogs.toast('Saved', 'ok', 300));
  ok(await pg.locator('#ahm-toasts .alert').isVisible(), 'the toast shows');
  await pg.waitForTimeout(500);
  eq(0, await pg.locator('#ahm-toasts .alert').count(), 'and goes away by itself');
});

scenario('browser: foundation v2: rail (60px, tooltips, Period dot), logo toggle, tabs', null, async (pg, S) => {
  await pg.setViewportSize({ width: 1100, height: 860 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1000);
  ok(await pg.locator('#side .tabs.tabs-border .tab').count() === 6, 'six daisyUI tabs');
  eq('true', await pg.locator('.tabs [data-tab="explore"]').getAttribute('aria-selected'), 'Explore is the selected tab');
  await pg.click('#ahmLogo'); await pg.waitForTimeout(400);
  eq(60, Math.round(await pg.locator('#side').evaluate((e) => e.getBoundingClientRect().width)), 'closed: the rail is 60px');
  ok(await pg.locator('#rail').isVisible() && !(await pg.locator('#side .tabs').isVisible()), 'closed: rail shown, tab bar hidden');
  eq('Borders: opens the panel on this tab', await pg.locator('.tooltip:has([data-rail="shapes"])').getAttribute('data-tip'), 'tooltip says what a click does');
  ok(await pg.locator('#railDot').evaluate((e) => e.hidden), 'no dot while the Period is Any');
  await pg.evaluate(() => { periodSetField('from', { fmt: 'y', ts: '0100-01-01T00:00:00Z', mode: 'exact', ts_to: null }); document.querySelector('#fFrom').dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.waitForTimeout(200);
  ok(!(await pg.locator('#railDot').evaluate((e) => e.hidden)), 'a Period filter puts the dot on the clock');
  await pg.click('[data-rail="routes"]'); await pg.waitForTimeout(400);
  ok(!(await pg.evaluate(() => document.body.classList.contains('collapsed'))) && await pg.locator('#tab-routes').isVisible(), 'a rail icon opens the panel on that tab');
  await pg.click('#collapse'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => document.body.classList.contains('collapsed')), 'the chevron closes the panel');
});

scenario('browser: foundation v2: phone bottom sheet, handle, Time button', null, async (pg, S) => {
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1000);
  const box = await pg.locator('#side').boundingBox();
  ok(box.width >= 389 && box.y > 100, 'the panel is a bottom sheet');
  ok(await pg.locator('#resizer').isVisible(), 'the grab handle is there');
  await pg.click('#collapse'); await pg.waitForTimeout(400);
  ok(await pg.locator('#expand').isVisible() && await pg.locator('#ahmTime').isVisible(), 'hidden: the handle tab and the Time button stay');
  await pg.click('#expand'); await pg.waitForTimeout(400);
  ok((await pg.locator('#side').boundingBox()).y < 844 - 100, 'the handle tab opens the sheet again');
});

scenario('browser: foundation v2: fields (date, pills +N, language filter, names, style editor, form, note, row)', null, async (pg, S) => {
  await pg.setViewportSize({ width: 400, height: 860 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1000);
  const r = await pg.evaluate(() => {
    const out = {}, host = document.createElement('div'); host.style.width = '360px'; document.body.append(host);
    // date: write -> read gives the same value; BCE; format change keeps the typed date; unknown is null
    const d0 = { fmt: 'y', ts: '0500-01-01T00:00:00Z', mode: 'exact', ts_to: null };
    const d = fields.date(d0); host.append(d);
    out.dateSame = JSON.stringify(fields.dateRead(d)) === JSON.stringify(d0);
    d.querySelector('[data-era="BCE"]').checked = true; d.querySelector('[data-era="BCE"]').dispatchEvent(new Event('change', { bubbles: true }));
    out.bce = fields.dateRead(d).ts.startsWith('-') || /^-/.test(fields.dateRead(d).ts) || /BCE/.test(d.querySelector('[data-bind="preview"]').textContent);
    d.querySelector('[data-fmt="dmy"]').click();
    out.fmt = d.dataset.fmt === 'dmy' && fields.dateRead(d) !== undefined;
    const u = fields.date(null); out.unknown = fields.dateRead(u) === null;
    const range = fields.date({ fmt: 'y', ts: '0100-01-01T00:00:00Z', mode: 'range', ts_to: '0200-01-01T00:00:00Z' }); host.append(range);
    out.range = range.querySelectorAll('.ahm-date-g').length === 2 && fields.dateRead(range).mode === 'range';
    const bad = fields.date({ fmt: 'y', ts: '0100-01-01T00:00:00Z', mode: 'exact', ts_to: null }); host.append(bad); bad.querySelector('[data-f="y"]').value = '';
    out.safe = fields.dateSafe(bad) === null && bad.classList.contains('ahm-bad');
    // pills: all fit -> no +N; many -> +N, selected pill stays visible
    const langs = ['en', 'hy', 'ru', 'fa', 'tr', 'ar', 'ka', 'de', 'fr'].map((c) => ({ code: c, name: c.toUpperCase() + ' language' }));
    const few = fields.pills(langs.slice(0, 2), 'en'); host.append(few); fields.fit(few);
    out.noPlus = few.querySelector('.ahm-more').hidden === true;
    const many = fields.pills(langs, 'fr'); host.style.width = '230px'; host.append(many); fields.fit(many);
    const shown = many._pills.filter((b) => !b.hidden).map((b) => b.dataset.code);
    out.plus = !many.querySelector('.ahm-more').hidden && /^\+\d+$/.test(many.querySelector('[data-bind="more"]').textContent) && shown.includes('fr') && shown.length < 9;
    out.noWrap = many.getBoundingClientRect().height < 50;
    let changed = 0; many.addEventListener('change', () => changed++);
    many._pills.find((b) => !b.hidden).click(); out.pick = changed === 1 && many.dataset.value === shown[0];
    // names with a period
    const names = document.createElement('div'); host.append(names);
    fields.nameList(names, langs, [{ lang: 'en', name: 'Ani' }, { lang: 'hy', name: 'Անի', date_from: d0, date_to: null }]);
    fields.nameAdd(names, 'ru'); out.names = names.querySelectorAll('.ahm-name').length === 3;
    out.read = JSON.stringify(fields.readNames(names).map((n) => [n.lang, n.name, !!n.date_from])) === JSON.stringify([['en', 'Ani', false], ['hy', 'Անի', true]]);
    const row = names.children[0]; row.querySelector('[data-act="period"]').click();
    out.periodOpen = row.querySelectorAll('.ahm-date').length === 2 && row.querySelector('[data-bind="periodBtn"]').textContent === 'Done';
    row.querySelector('[data-act="period"]').click(); out.periodDone = row.querySelector('[data-period-body]').hidden;
    names.children[1].querySelector('[data-act="up"]').click(); out.up = names.children[0].querySelector('[data-value="name"]').value === 'Անի';
    names.children[0].querySelector('[data-act="del"]').click(); out.del = names.querySelectorAll('.ahm-name').length === 2;
    // style editor, four kinds
    const kinds = {}; for (const k of ['point', 'line', 'area', 'river']) { const e = fields.styleEditor(k, '#b3261e', null, [{ name: 'castle' }]); host.append(e); kinds[k] = [...e.querySelectorAll('[data-sec]')].filter((s) => !s.hidden).map((s) => s.dataset.sec).join(); }
    out.kinds = JSON.stringify(kinds) === JSON.stringify({ point: 'point,size', line: 'width,opacity,pattern,arrow', area: 'fill,width,pattern', river: 'width,opacity,pattern' });
    const pe = fields.styleEditor('point', '#b3261e', { symbol: 'castle', size: 9 }, [{ name: 'castle' }]); host.append(pe);
    out.styleRead = JSON.stringify(fields.readStyle(pe)) === JSON.stringify({ color: '#b3261e', style: { symbol: 'castle', size: 9 } });
    const ae = fields.styleEditor('area', '#115098', { fill_opacity: 0.3, outline: { width: 3, pattern: 'dashed', opacity: 1 } }); host.append(ae);
    out.areaRead = JSON.stringify(fields.readStyle(ae)) === JSON.stringify({ color: '#115098', style: { fill_opacity: 0.3, outline: { width: 3, pattern: 'dashed', opacity: 1 } } });
    // language filter
    const lf = fields.langFilter(langs.map((l, i) => ({ ...l, count: 10 - i })), []); host.append(lf);
    lf.querySelector('[data-code]').click(); out.filterOne = JSON.stringify(lf.selected()) === JSON.stringify(['en']);
    lf.querySelector('[data-act="clear"]').click(); out.filterClear = lf.selected().length === 0;
    out.filterMore = !lf.querySelector('.ahm-more').hidden && /^\+5/.test(lf.querySelector('[data-bind="more"]').textContent);
    // form, note, row
    const f = fields.form('Edit', { danger: true }); host.append(f); out.form = f.querySelector('[data-act="save"]').classList.contains('btn-error') && f.querySelector('h3').textContent === 'Edit';
    const short = fields.note({ title: 'T', lang: 'en', text: 'short' }), long = fields.note({ title: 'T', lang: 'en', text: 'word '.repeat(80) });
    host.append(short, long);
    out.moreHidden = short.querySelector('[data-more]').hidden; long.querySelector('[data-more]').click();
    out.moreOpen = !long.querySelector('p').classList.contains('ex-clamp') && /less/.test(long.querySelector('[data-more]').textContent);
    const li = fields.row({ id: 7, title: '<b>x</b>', sub: 's', count: 2 }); host.append(li);
    out.rowText = li.querySelector('[data-bind="title"]').textContent === '<b>x</b>' && !li.querySelector('b') && li.dataset.id === '7';
    return out;
  });
  for (const k of Object.keys(r)) ok(r[k] === true, 'fields: ' + k);
});

// ---- one component, one look: the same date block and the same pop-ups in every tab ----
scenario('browser: the date block, its format menu and the +N picker look the same in the place form, the border form and the layer form', null, async (pg, S) => {
  await pg.setViewportSize({ width: 420, height: 1200 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  const probe = async (root) => pg.evaluate((root) => {
    const r = document.querySelector(root), cs = (sel, props) => {
      const e = r.querySelector(sel); if (!e) return 'missing ' + sel;
      const c = getComputedStyle(e); return props.map((p) => c[p]).join('|');
    };
    const d = r.querySelector('.ahm-date');
    return {
      modes: cs('.ahm-modes', ['backgroundColor', 'borderRadius', 'height']),
      fmt: cs('.ahm-fmt > summary', ['backgroundColor', 'height', 'fontSize', 'borderRadius']),
      menu: cs('.ahm-fmt .ahm-menu', ['backgroundColor', 'borderRadius', 'fontSize', 'paddingTop', 'borderTopWidth', 'width']),
      item: cs('.ahm-fmt .ahm-menu li > button', ['minHeight', 'fontSize', 'paddingLeft', 'color']),
      title: cs('.ahm-fmt .ahm-menu li.menu-title', ['fontSize', 'textTransform', 'letterSpacing']),
      input: cs('.ahm-date-g input[type="number"]', ['height', 'backgroundColor', 'borderRadius']),
      era: cs('.ahm-date-g .ahm-seg', ['height', 'backgroundColor']),
      name: cs('.ahm-name', ['backgroundColor', 'borderRadius', 'paddingTop', 'borderTopWidth']),
      pill: cs('.ahm-name .ahm-pill:not(.btn-primary)', ['height', 'backgroundColor', 'borderRadius', 'fontSize', 'fontWeight']),
      pillOn: cs('.ahm-name .ahm-pill.btn-primary', ['height', 'backgroundColor', 'color']),
      nameInput: cs('.ahm-name [data-value="name"]', ['height', 'backgroundColor', 'borderRadius', 'fontSize']),
      addName: cs('[data-act="addname"], [data-rtact="addname"]', ['borderTopStyle', 'color', 'fontSize', 'height']),
      menuOnTop: (() => { d.querySelector('.ahm-fmt .ahm-menu').scrollIntoView({ block: 'center' }); const m = d.querySelector('.ahm-fmt .ahm-menu').getBoundingClientRect(), c = document.elementFromPoint(m.left + 20, m.top + 20); return !!c && d.querySelector('.ahm-menu').contains(c); })(),
    };
  }, root);
  const openDate = async (root) => {
    await pg.click(`${root} .ahm-date [data-modes] input[value="exact"]`);
    await pg.click(`${root} .ahm-date .ahm-fmt summary`);
    await pg.waitForTimeout(200);
  };
  const seen = {};
  await pg.evaluate(() => openDlg('place', { lon: 44.6, lat: 40.2, name: 'X' }));
  await openDate('#dPlaceForm'); seen.place = await probe('#dPlaceForm');
  await pg.evaluate(() => document.querySelector('#dlg').close());
  await pg.click('[data-tab="shapes"]');
  await pg.evaluate(() => shOpen(shapes.find((x) => x.type === 'kingdom').id));
  await pg.click('#shList .bd-open [data-shact=edit]'); await pg.waitForTimeout(500);
  await openDate('#shForm'); seen.border = await probe('#shForm');
  await pg.click('[data-tab="routes"]');
  await pg.evaluate(() => {
    const p = places.slice(0, 2);
    shapes = shapes.concat([{ id: 'rx', type: 'trade', color: '#c9a227', opacity: 0.85, label: true, twoway: true, names: [{ lang: 'en', name: 'Test road' }], date_from: null, date_to: null, source: '',
      stops: p.map((x) => x.id), geometry: { type: 'LineString', coordinates: p.map((x) => [x.lon, x.lat]) } }]);
    rts.keys = null; update(); rtOpen && rtOpen('rx');
  });
  await pg.waitForTimeout(500);
  await pg.click('#rtList .rt-open [data-rtact=edit], #rtList .rt-open button[title^="Edit names"]'); await pg.waitForTimeout(500);
  await openDate('#rtFormView'); seen.route = await probe('#rtFormView');
  await pg.click('[data-tab="layers"]'); await pg.click('#lyNew'); await pg.waitForTimeout(500);
  await openDate('#ly-form-view'); seen.layer = await probe('#ly-form-view');
  for (const k of ['border', 'route', 'layer']) for (const p of Object.keys(seen.place)) eq(seen.place[p], seen[k][p], `${k}: ${p} is the same as in the place form`);
  ok(seen.place.menuOnTop && seen.border.menuOnTop && seen.route.menuOnTop && seen.layer.menuOnTop, 'the open format menu is drawn on top of the form');
});

scenario('browser: the pinned bottom button ("Add border", "Add route", "Add river", "Add layer") looks the same in every tab', null, async (pg, S) => {
  await pg.setViewportSize({ width: 420, height: 900 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  const seen = {};
  for (const tab of ['shapes', 'routes', 'rivers', 'layers']) {
    await pg.click(`[data-tab="${tab}"]`); await pg.waitForTimeout(500);
    seen[tab] = await pg.evaluate((tab) => {
      const b = [...document.querySelectorAll(`#tab-${tab === 'rivers' ? 'shapes' : tab} .ahm-pin:not([hidden]) > .btn-primary`)].find((e) => e.offsetParent);
      if (!b) return 'no pinned button';
      const c = getComputedStyle(b), p = getComputedStyle(b.parentElement);
      return [c.height, c.borderRadius, c.fontSize, c.fontWeight, c.backgroundColor, p.position, p.borderTopWidth].join('|');
    }, tab);
  }
  for (const t of ['routes', 'rivers', 'layers']) eq(seen.shapes, seen[t], `${t}: the pinned button is the same as in Borders`);
  ok(!/no pinned/.test(seen.shapes), 'Borders has one: ' + seen.shapes);
});

scenario('browser: forms keep Save | Cancel at the bottom of the panel, the timeline is not in Layers, rows of chips have room', null, async (pg, S) => {
  await pg.setViewportSize({ width: 420, height: 700 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  await pg.click('[data-tab="layers"]'); await pg.waitForTimeout(400);
  eq('none', await pg.evaluate(() => getComputedStyle(document.querySelector('#foot')).display), 'no timeline in Layers');
  await pg.click('#lyNew'); await pg.waitForTimeout(500);
  const at = (scrolled) => pg.evaluate((scrolled) => {
    const bar = document.querySelector('#lyFormBox .ahm-pin'), pane = document.querySelector('.pane').getBoundingClientRect();
    if (scrolled) document.querySelector('#lyFormBox').scrollIntoView({ block: 'end' });
    const b = bar.getBoundingClientRect(), last = [...document.querySelectorAll('#lyFormBox [data-from], #lyFormBox [data-to]')].pop().getBoundingClientRect();
    return { bottomGap: Math.round(pane.bottom - b.bottom), lastAboveBar: last.bottom <= b.top + 1 };
  }, scrolled);
  eq(0, (await at(false)).bottomGap, 'the bar sits on the bottom edge of the panel');
  const body = pg.locator('.body').first();
  await body.evaluate((e) => (e.scrollTop = e.scrollHeight));
  await pg.waitForTimeout(200);
  const end = await at(false);
  eq(0, end.bottomGap, 'and stays there while the form is scrolled');
  ok(end.lastAboveBar, 'the last field can be scrolled clear of the bar');
  const gaps = await pg.evaluate(() => {
    const box = document.createElement('div'); // the real elements are in other tabs: measure the same classes in a scratch box inside the panel
    box.innerHTML = '<div class="bd-vlist" data-vlist></div><div class="ex-chips"></div><p class="ex-hint" hidden></p><div class="ex-add"></div>';
    document.querySelector('#side').append(box);
    const r = { vlist: parseFloat(getComputedStyle(box.querySelector('[data-vlist]')).rowGap), addTop: parseFloat(getComputedStyle(box.querySelector('.ex-add')).marginTop) };
    box.remove();
    return r;
  });
  ok(gaps.vlist >= 6, 'wrapped version chips have a row gap: ' + gaps.vlist);
  ok(gaps.addTop >= 8, 'the Add to a layer button is not glued to the chips: ' + gaps.addTop);
});

scenario('browser: the panel reopens at its width with its logo, and Borders keeps its open card when you visit Rivers', null, async (pg, S) => {
  await pg.setViewportSize({ width: 1100, height: 700 });
  await pg.goto(S.base + '/'); await pg.waitForTimeout(1200);
  const width = () => pg.evaluate(() => Math.round(document.getElementById('side').getBoundingClientRect().width));
  const open0 = await width();
  await pg.click('#side button[aria-label*="ollapse"], #side button[title*="ollapse"], #collapse'); await pg.waitForTimeout(400);
  eq(60, await width(), 'collapsed: the 60 px rail');
  const logo = await pg.evaluate(() => { const r = document.querySelector('#side .ahm-logo, #side #ahmLogo').getBoundingClientRect(); return r.width > 20 && r.left >= 0 && r.right <= 60; });
  ok(logo, 'the logo is inside the rail');
  await pg.click('#side .ahm-logo, #side #ahmLogo, #side button[aria-label*="xpand"], #side button[aria-label*="pen"]'); await pg.waitForTimeout(400);
  eq(open0, await width(), 'reopened at the width it had');
  eq('', await pg.evaluate(() => document.documentElement.style.getPropertyValue('--side-w')), 'the pinned-bar code does not touch the width variable of the layout');
  // each tab keeps its own open card
  await pg.click('[data-tab="shapes"]'); await pg.waitForTimeout(300);
  const id = await pg.evaluate(() => shapes.find((x) => x.type === 'kingdom').id);
  await pg.evaluate((id) => shOpen(id), id); await pg.waitForTimeout(300);
  await pg.click('[data-tab="rivers"]'); await pg.waitForTimeout(300);
  await pg.click('[data-tab="shapes"]'); await pg.waitForTimeout(300);
  eq(id, await pg.evaluate(() => sh.open), 'the open border is still open after a visit to Rivers');
});


scenario('solid: dist/ui.js renders one element, hidden, that reads the store', null, async (pg, S) => {
  await pg.goto(S.base);
  await pg.waitForSelector('[data-ahm-ui="explore"]', { state: 'attached' });
  eq(1, await pg.locator('[data-ahm-ui]').count());
  ok(!(await pg.locator('[data-ahm-ui]').isVisible()), 'no visible change');
});

// ---- the list tabs: paths without a test before T-136 ----
/** A border, a river and a route, made through the app. */
const seedListItems = async (pg, S) => {
  await pg.goto(S.base);
  await pg.waitForFunction(() => typeof sh !== 'undefined' && sh.loaded);
  return pg.evaluate(async () => {
    const make = (name, type, geometry, more) =>
      postJSON(shUrl().shapeSave, { names: [{ lang: 'en', name }], type, color: '#aa3344', opacity: 0.6, label: true, date_from: null, date_to: null, source: '', geometry, ...more });
    const line = { type: 'LineString', coordinates: [[44, 40], [44.5, 40.2]] };
    const border = await make('Seed border', 'kingdom', { type: 'Polygon', coordinates: [[[44, 40], [45, 40], [45, 41], [44, 40]]] });
    const river = await make('Seed river', 'waterway', line);
    const route = await make('Seed route', 'trade', line, { stops: [], twoway: true });
    return { border: border.id, river: river.id, route: route.id };
  });
};
const ownValue = (pg, sel) => pg.locator(sel).first().inputValue();

scenario('browser: a link to a route or a river opens its card although the data came before dist/ui.js', null, async (pg, S) => {
  const ids = await seedListItems(pg, S);
  await pg.route(/js\/map\/map\.js/, async (route) => {
    const res = await route.fetch(); // no map library here: the fit that follows a link would fail
    await route.fulfill({ response: res, body: (await res.text()) + '\n;AHM.map.fitTo = () => {};' });
  });
  await pg.route(/dist\/ui\.js/, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  await pg.goto(S.base + '/?a#route-' + ids.route);
  await pg.waitForSelector(`#rtList li.rt-open[data-sid="${ids.route}"] .rt-card`);
  await pg.goto(S.base + '/?b#border-' + ids.river);
  await pg.waitForSelector(`#shList li[data-sid="${ids.river}"] .bd-open, #shList li.bd-open[data-sid="${ids.river}"]`);
});

scenario('browser: an open form keeps what was typed while another tab is looked at', null, async (pg, S) => {
  const ids = await seedListItems(pg, S);
  await pg.goto(S.base + '/?c');
  await pg.waitForFunction(() => sh.loaded);
  await pg.evaluate((id) => (tab('shapes'), shOpen(id)), ids.border);
  await pg.locator('#shList .bd-open button[title^="Edit"]').first().click();
  await pg.fill('#shForm [data-value="name"]', 'Typed, not saved');
  for (const t of ['routes', 'rivers', 'layers', 'shapes']) await pg.click(`[data-tab="${t}"]`);
  ok(await pg.locator('#shForm').isVisible(), 'the border form is on screen again');
  eq('Typed, not saved', await ownValue(pg, '#shForm [data-value="name"]'));
  await pg.evaluate((id) => rtOpen(id), ids.route);
  await pg.click('#rtList [data-rtact="edit"]');
  await pg.fill('#rtForm [data-value="name"]', 'Route typed');
  for (const t of ['shapes', 'routes']) await pg.click(`[data-tab="${t}"]`);
  ok(await pg.locator('#rtForm').isVisible(), 'the route form is on screen again');
  eq('Route typed', await ownValue(pg, '#rtForm [data-value="name"]'));
});

scenario('browser: a reader without edit rights gets no control that changes a border, a river or a route', null, async (pg, S) => {
  const ids = await seedListItems(pg, S);
  await pg.route(/js\/config\.js/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()) + '\n;AHM_CONFIG.canEdit = false;' });
  });
  await pg.goto(S.base + '/?d');
  await pg.waitForFunction(() => sh.loaded);
  const editing = () =>
    pg.evaluate(() =>
      [...document.querySelectorAll('#side button, #side input, #side select')]
        .filter((e) => e.checkVisibility() && !e.closest('[hidden]'))
        .map((e) => e.getAttribute('title') || e.getAttribute('aria-label') || e.textContent.trim())
        .filter((t) => /^(Add|Edit|Delete|Save|New version|Reverse|Draw|Import)/i.test(t)) // "Find a river" is for readers too (s079)
    );
  for (const [tab, id] of [['shapes', ids.border], ['rivers', ids.river]]) {
    await pg.click(`[data-tab="${tab}"]`);
    eq([], await editing(), tab + ' list');
    await pg.click(`#shList li[data-sid="${id}"] .bd-ht`);
    await pg.waitForSelector('#shList .bd-open');
    eq([], await editing(), tab + ' card');
  }
  await pg.click('[data-tab="routes"]');
  eq([], await editing(), 'routes list');
  await pg.click(`#rtList li[data-sid="${ids.route}"] .rt-name`);
  await pg.waitForSelector('#rtList .rt-card');
  eq([], await editing(), 'routes card');
});
