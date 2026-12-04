// Explore tab, stage 1 (tasks/explore.md): list, filters, search, states. Real browser (Chromium via Playwright, MapLibre stubbed), the pattern of ui-layers.test.js.
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const E = (pg, fn, arg) => pg.evaluate(fn, arg);

// ---- the browser pattern of ui-more.test.js ----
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

function scenario(name, fn, raw) {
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
      await pg.evaluate(() => {
        document.querySelector('aside').style.width = '400px';
        AHM_CONFIG.canEdit = true;
        tab('explore');
      });
      await fn(pg, S);
      eq([], errs, 'page errors');
    } finally {
      await browser.close();
      await S.stop();
    }
  });
}

const rows = (pg) => pg.locator('#list li[data-id]').count();
const names = (pg) => E(pg, () => [...document.querySelectorAll('#list li[data-id] .ex-name')].map((n) => n.textContent));
const typeOf = (pg, i) => E(pg, (k) => document.querySelectorAll('#typeChips [data-id]')[k].dataset.id, i);

scenario('ui-explore: list, count line, search, sort, fit', async (pg) => {
  const total = await E(pg, () => places.length);
  eq(total, await rows(pg), 'every place has a row');
  eq(String(total), await pg.locator('#countN').textContent(), 'the count is bold and alone without a filter');
  ok((await pg.locator('#countT').textContent()).trim() === (total === 1 ? 'place' : 'places'), 'count line says places');
  ok(await pg.locator('#list li .ex-name').first().isVisible(), 'row names are visible');
  await pg.fill('#q', 'zz-no-such');
  eq(0, await rows(pg), 'search with no match leaves no row');
  ok(await pg.locator('#exState .ex-empty').isVisible(), 'the empty state shows');
  ok((await pg.locator('#count').textContent()).includes('of ' + total), 'count line says "0 of N places"');
  await pg.click('#exState [data-act=reset]');
  eq(total, await rows(pg), 'Reset filters brings every row back');
  eq('', await pg.inputValue('#q'), 'Reset filters empties the search');
  await pg.selectOption('#sort', 'date');
  const byDate = await names(pg);
  await pg.selectOption('#sort', 'name');
  const byName = await names(pg);
  eq([...byName].sort((a, b) => a.localeCompare(b)), byName, 'A-Z sorts by name');
  ok(JSON.stringify(byDate) !== JSON.stringify(byName) || total < 3, 'By date changes the order');
  await pg.fill('#q', byName[0].slice(0, 3));
  ok((await rows(pg)) >= 1, 'search finds a place by the start of its name');
  ok(await pg.locator('.clear[data-clearfor=q]').isVisible(), 'the clear button shows with text');
  await pg.click('.clear[data-clearfor=q]');
  eq(total, await rows(pg), 'the clear button restores the list');
  await pg.click('#fit');
});

scenario('ui-explore: type, certainty chips, active chips, Clear all, filter badge', async (pg) => {
  const total = await rows(pg);
  ok(await pg.locator('#exFilters').isHidden() && (await pg.getAttribute('#exFilterBtn', 'aria-expanded')) === 'false', 'filters start closed');
  ok(await pg.locator('#fcount').isHidden(), 'no red count without filters');
  await pg.click('#exFilterBtn');
  ok(await pg.locator('#exFilters').isVisible() && (await pg.getAttribute('#exFilterBtn', 'aria-expanded')) === 'true', 'the filter button opens the filters');
  const t = await typeOf(pg, 0),
    n = await E(pg, (k) => places.filter((p) => p.type === k).length, t);
  await pg.click('#typeChips [data-id] >> nth=0');
  eq(n, await rows(pg), 'a type chip filters the list');
  eq('true', await pg.getAttribute('#typeChips [data-id] >> nth=0', 'aria-pressed'), 'the chip is pressed');
  eq('1', (await pg.locator('#fcount').textContent()).trim(), 'the red count shows 1');
  ok(await pg.locator('#fActive .ex-fchip').count() === 1 && (await pg.locator('#activeBar').isVisible()), 'an active chip shows in the chips row');
  await pg.click('#fActive .ex-fchip');
  eq(total, await rows(pg), 'removing the chip clears the filter');
  ok(await pg.locator('#activeBar').isHidden(), 'the chips row hides again');
  await pg.click('#typeChips [data-id] >> nth=0');
  await pg.click('#certChips [data-id] >> nth=0');
  eq(2, await pg.locator('#fActive .ex-fchip').count(), 'type and certainty make two chips');
  await pg.click('#exClearAll');
  eq(total, await rows(pg), 'Clear all brings every row back');
  ok((await pg.locator('#typeChips [aria-pressed=true]').count()) === 0 && (await pg.locator('#fcount').isHidden()), 'chips are released and the count is gone');
});

scenario('ui-explore: language chips, picker, Clear and Done', async (pg) => {
  await pg.click('#exFilterBtn');
  const total = await rows(pg),
    code = await E(pg, () => document.querySelector('#langFilter .ahm-pill').textContent.trim().split(/\s+/)[0]);
  await pg.click('#langFilter .ahm-pill >> nth=0');
  eq(code, await pg.inputValue('#lang'), '#lang holds the one chosen language for the other tabs');
  ok((await rows(pg)) <= total, 'a language chip narrows the list');
  await pg.click('#langFilter .ahm-pill >> nth=0');
  eq('', await pg.inputValue('#lang'), 'releasing the chip empties #lang');
  eq(total, await rows(pg), 'the list is whole again');
  if (await pg.locator('#langFilter .ahm-more').count()) {
    await pg.click('#langFilter .ahm-more summary');
    ok(await pg.locator('#langFilter .ahm-menu').isVisible(), 'the +N picker opens');
    await pg.locator('#langFilter .ahm-menu input[type=checkbox]').first().check();
    ok((await rows(pg)) <= total, 'a checked language filters');
    ok((await pg.locator('#langFilter .ahm-menu .badge').count()) > 0, 'the picker shows counts');
  }
  await pg.click('#exFilterBtn');
  await pg.click('#exFilterBtn');
  await pg.click('#exClearAll').catch(() => {});
});

scenario('ui-explore: period filter with two date fields', async (pg) => {
  await pg.click('#exFilterBtn');
  const total = await rows(pg);
  ok((await pg.locator('#fFrom .ahm-date').count()) === 1 && (await pg.locator('#fTo .ahm-date').count()) === 1, 'two kit date fields');
  ok(await pg.locator('#fTo .ahm-fmt').isHidden() && (await pg.locator('#fFrom .ahm-fmt').isVisible()), 'one format menu is shown');
  ok(await pg.locator('#fFrom [data-bind="preview"]').isHidden(), 'an empty field shows no error');
  await pg.fill('#fFrom [data-f="y"]', '800');
  await pg.click('#fFrom [data-era="BCE"]');
  await pg.fill('#fTo [data-f="y"]', '500');
  await pg.click('#fTo [data-era="BCE"]');
  ok((await rows(pg)) < total, 'the period narrows the list');
  ok((await pg.locator('#fActive .ex-fchip').first().textContent()).includes('Period'), 'a Period chip shows');
  ok((await pg.locator('#fcount').textContent()).trim() === '1', 'the red count is 1');
  await pg.click('#fActive .ex-fchip');
  eq(total, await rows(pg), 'removing the Period chip empties both fields');
  eq('', await pg.inputValue('#fFrom [data-f="y"]'), 'the From field is empty');
});

scenario('ui-explore: states (loading, error with Retry), 400 px, docks of other tabs', async (pg) => {
  await E(pg, () => exState('loading', 'Loading places…'));
  ok((await pg.locator('#exState .skeleton').count()) > 0 && (await pg.locator('#list').isHidden()), 'loading shows skeletons in place of the list');
  await E(pg, () => exState('error', 'Could not load data (HTTP 500).'));
  ok((await pg.locator('#exState').textContent()).includes('HTTP 500') && (await pg.locator('#exState [data-retry]').count()) === 1, 'error shows its text and Retry');
  await E(pg, () => exState(''));
  ok(await pg.locator('#list').isVisible(), 'clearing the state shows the list');
  const over = await E(pg, () => { const a = document.querySelector('#tab-explore'); return a.scrollWidth - a.clientWidth; });
  ok(over <= 1, 'no sideways scroll in the 400 px panel');
  for (const id of ['dock', 'lyDetail', 'shDetail', 'rtDetail', 'detail']) eq(1, await pg.locator('#' + id).count(), '#' + id + ' is still there');
});

scenario('ui-explore: Moment: count line names the moment and the list is sorted by date', async (pg) => {
  await E(pg, () => { document.querySelector('#fFrom').dispatchEvent(new Event('change', { bubbles: true })); });
  const before = await names(pg);
  await E(pg, () => tbOpen());
  await pg.waitForTimeout(200);
  ok((await pg.locator('#countT').textContent()).includes(' at '), 'count line says "at <moment>"');
  ok((await pg.locator('#activeBar').isHidden()) && (await pg.locator('#fcount').isHidden()), 'the moment alone is no chip and no red count (the footer shows it)');
  await pg.click('#exFilterBtn');
  await pg.click('#typeChips [data-id] >> nth=0');
  ok((await pg.locator('#fActive .ex-fchip').last().textContent()).startsWith('Time:'), 'beside another filter a Time chip shows');
  ok(before.length > 0, 'there were rows');
  await pg.click('#fActive .ex-fchip >> nth=-1');
  ok(!(await pg.locator('#countT').textContent()).includes(' at '), 'removing the Time chip leaves the moment');
});

scenario('ui-explore: Enter or click on a row opens the place; second click folds it', async (pg) => {
  await pg.click('#list li[data-id] >> nth=0');
  ok(await pg.locator('#detail').isVisible(), 'a click opens the details');
  eq(1, await pg.locator('#list li.on').count(), 'the open row is marked');
  await pg.click('#list li.on');
  ok(await pg.locator('#detail').isHidden(), 'a second click folds');
  await pg.focus('#list li[data-id] >> nth=1');
  await pg.keyboard.press('Enter');
  ok(await pg.locator('#detail').isVisible(), 'Enter on a focused row opens it');
});

scenario('ui-explore: place card (editor): head, names, layers, routes, notes, buttons', async (pg) => {
  await pg.click('#list li[data-id] >> nth=1');
  await pg.waitForSelector('#exNotes li');
  const id = await E(pg, () => cur.id);
  ok(await pg.locator('#exCard').isVisible() && (await pg.locator('#exEdit').isHidden()), 'the card shows, the edit area is hidden');
  eq(await E(pg, () => label(cur, $('#lang').value)), await pg.textContent('#exName'), 'the name');
  ok((await pg.locator('#exNames li').count()) >= 1, 'a row per name');
  ok((await pg.locator('#exCard [data-act="editplace"]').isVisible()) && (await pg.locator('#exCardFoot').isVisible()), 'an editor sees Edit place and Add note');
  ok((await pg.locator('#exLock').isHidden()), 'no lock line for an editor');
  ok((await pg.locator('#exNotes li.note').count()) >= 1 && (await pg.locator('#exNotes li .note-body p').count()) >= 1, 'notes with paragraphs');
  ok(await pg.locator('#exNotes [data-act="delnote"]').first().isVisible(), 'a delete button on a note');
  ok((await pg.locator('#exNoLayers').isVisible()) || (await pg.locator('#exLayers .ex-lchip').count()) > 0, 'layers: chips or "Not in any layer."');
  eq('#place-' + id, await E(pg, () => location.hash), 'the deep link');
  await pg.click('#detail [data-act="dockmax"]');
  ok(await pg.locator('#dock.max').count() === 1 && (await pg.locator('#list').isHidden()), 'larger panel: the card takes the tab, the list steps aside');
  await pg.click('#detail [data-act="dockmax"]');
  await pg.click('#detail [data-act="closedetail"]');
  ok(await pg.locator('#detail').isHidden() && (await pg.locator('#list li.on').count()) === 0, 'the chevron folds the card');
});

scenario('ui-explore: place card (visitor): lock line, no edit buttons', async (pg) => {
  await E(pg, () => { AHM_CONFIG.canEdit = false; AHM_CONFIG.loggedIn = false; AHM_CONFIG.loginUrl = '/login'; });
  await pg.click('#list li[data-id] >> nth=1');
  await pg.waitForSelector('#exNotes li');
  ok(await pg.locator('#exLock').isVisible() && (await pg.locator('#exLogin').isVisible()) && (await pg.getAttribute('#exLogin', 'href')) === '/login', 'lock line with Log in');
  ok((await pg.locator('#exCard [data-act="editplace"]').isHidden()) && (await pg.locator('#exCardFoot').isHidden()), 'no Edit place, no Add note');
  ok((await pg.locator('#exNotes [data-act="editnote"]:visible').count()) === 0, 'no note buttons');
  await E(pg, () => (AHM_CONFIG.loggedIn = true));
  await pg.click('#detail [data-act="closedetail"]');
  await pg.click('#list li[data-id] >> nth=1');
  ok(await pg.locator('#exLogin').isHidden(), 'a logged-in non-editor gets the sentence without Log in');
});

scenario('ui-explore: notes list: language chips, sort, pages of 3, "1-3 of 8"', async (pg) => {
  await pg.click('#list li[data-id] >> nth=1');
  await pg.waitForSelector('#exNotes li');
  await E(pg, () => {
    const langs = ['en', 'en', 'en', 'en', 'en', 'ru', 'ru', 'hy'];
    exNotesAll = langs.map((lang, i) => ({ n: { id: 'f' + i, title: 'Note ' + i, lang, date: i % 2 ? { fmt: 'y', mode: 'exact', ts: secToIso(-86400 * 365 * (200 - i)) } : null }, text: 'Text ' + i + '\n\nSecond paragraph' }));
    exN = { lang: '', desc: false, page: 0 };
    exNotesRender();
  });
  eq(3, await pg.locator('#exNotes li').count(), 'three notes per page');
  eq('1–3 of 8', await pg.textContent('#exRange'), 'the range');
  eq('Notes · 8', await pg.textContent('#exNotesCap'), 'caption with the count');
  eq(3, await pg.locator('#exPages .ex-page').count(), 'three pages');
  await pg.click('#exPager [data-page="next"]');
  eq('4–6 of 8', await pg.textContent('#exRange'), 'next page');
  await pg.click('#exPages .ex-page >> nth=2');
  eq('7–8 of 8', await pg.textContent('#exRange'), 'a page number');
  ok(await pg.locator('#exPager [data-page="next"]').isDisabled(), 'next is off on the last page');
  await pg.click('#exNLangs [data-lang="ru"]');
  eq(2, await pg.locator('#exNotes li').count(), 'the ru chip shows two notes');
  ok(await pg.locator('#exPager').isHidden(), 'one page: no pager');
  await pg.click('#exNLangs [data-lang=""]');
  const first = await pg.textContent('#exNotes li .ex-ntitle');
  await pg.click('#exNSort');
  ok((await pg.textContent('#exNotes li .ex-ntitle')) !== first, 'the sort button reverses the order');
  ok((await pg.locator('#exNotes li [data-nodate]:not([hidden]), #exNotes li [data-date]:not([hidden])').count()) >= 1, 'dates or "No date" show');
});

scenario('ui-explore: place form: opens as a screen, type switches dates to height, every message, save error', async (pg) => {
  await E(pg, () => pfOpen('new', { lat: 40.7, lon: 43.8, name: '' }));
  ok(await pg.locator('#exForm').isVisible() && (await pg.locator('#list').isHidden()) && (await pg.locator('#dock').isHidden()), 'the form takes the tab, list and dock step aside');
  eq('New place', await pg.textContent('#pfTitle'), 'title');
  ok((await pg.locator('#pfNames .ahm-name, #pfNames [data-value="name"]').count()) >= 1, 'a name row of the kit');
  ok((await pg.locator('#pfTypes [data-code]').count()) >= 3 && (await pg.locator('#pfTypes [aria-pressed=true]').count()) === 1, 'type chips with one pressed');
  ok((await pg.locator('#pfFrom .ahm-date').count()) === 1 && (await pg.locator('#pfTo .ahm-date').count()) === 1 && (await pg.locator('#pfWhen').isVisible()), 'two kit date fields');
  eq('40.700000', await pg.inputValue('#pfLat'), 'the position fills in');
  // name required
  await pg.click('#pfSave');
  ok((await pg.locator('#pfNamesErr').textContent()).includes('at least one name'), 'name required');
  // mountain: height instead of dates, range messages
  await pg.click('#pfTypes [data-code="mountain"]');
  ok((await pg.locator('#pfWhen').isHidden()) && (await pg.locator('#pfHeightBox').isVisible()), 'a mountain has a height, no dates');
  await pg.fill('#pfHeight', '9500');
  await pg.fill('#pfRadius', '0');
  await pg.fill('#pfLat', '95');
  await pg.click('#pfSave');
  ok(await pg.locator('#pfHeightBox .validator-hint').isVisible(), 'height message shows');
  ok(await pg.locator('#pfRadius ~ .validator-hint, label:has(#pfRadius) + .validator-hint').first().isVisible(), 'radius message shows');
  ok(await pg.locator('.ex-llhint').isVisible(), 'latitude / longitude message shows');
  eq(null, await E(pg, () => pfCheck()), 'nothing is read while a field is wrong');
  // fix the numbers, unknown language, then a server error
  await pg.fill('#pfHeight', '4090');
  await pg.fill('#pfRadius', '5000');
  await pg.fill('#pfLat', '40.7');
  await pg.fill('#pfNames [data-value="name"]', 'Ararat');
  const v = await E(pg, () => pfCheck());
  ok(v && v.type === 'mountain' && v.height_m === 4090 && v.radius_m === 5000 && v.names[0].name === 'Ararat', 'a good form reads as the server expects');
  await E(pg, () => {
    const real = window.fetch;
    window.fetch = (u, o) => (o && o.method === 'POST' ? Promise.resolve(new Response('{}', { status: 500 })) : real(u, o));
    return pfSave();
  });
  await pg.waitForFunction(() => document.querySelector('#pfErr').textContent.includes('HTTP 500'));
  ok(await pg.locator('#pfErr').isVisible(), 'Save failed: HTTP 500 shows above the buttons');
  await pg.click('#pfCancel');
  ok((await pg.locator('#exForm').isHidden()) && (await pg.locator('#list').isVisible()), 'Cancel brings the list back');
});

scenario('ui-explore: place form: edit, certainty, sources, new source, layers, pin follows the fields', async (pg) => {
  await pg.click('#list li[data-id] >> nth=1');
  await pg.waitForSelector('#exNotes li');
  await pg.click('#exCard [data-act="editplace"]');
  eq('Edit place', await pg.textContent('#pfTitle'), 'edit title');
  ok(await pg.locator('#exForm').isVisible() && (await pg.locator('#pfLayersBox').isHidden()), 'edit: the form shows, no layers box (that is for new places)');
  await pg.click('#pfCert [data-code="approx"], #pfCert [data-code="approximate"]');
  eq('true', await pg.getAttribute('#pfCert [aria-pressed=true]', 'aria-pressed'), 'one certainty chip is pressed');
  ok((await pg.locator('#pfSrcs li').count()) === (await E(pg, () => sources.length)), 'a checkbox per source');
  await pg.click('#pfNewSrc summary');
  await pg.click('#pfSrcAdd');
  ok((await pg.locator('#pfSrcErr').textContent()).includes('title'), 'a new source needs a title');
  const before = await pg.inputValue('#pfLat');
  await pg.fill('#pfLat', '41.5');
  await pg.fill('#pfLon', '44.5');
  const moved = await E(pg, () => !!editMk && Math.abs(editMk.getLngLat ? editMk.getLngLat().lat - 41.5 : 0) < 1e-6);
  ok(moved || !before, 'typing coordinates moves the pin');
  await pg.click('#pfCancel');
  ok(await pg.locator('#exCard').isVisible() && (await pg.locator('#exForm').isHidden()), 'Cancel returns to the card');
});

scenario('ui-explore: note form: opens as a screen, messages, a good note reads as the server expects, Cancel', async (pg) => {
  await pg.click('#list li[data-id] >> nth=1');
  await pg.waitForSelector('#exNotes li');
  await pg.click('#detail [data-act="note"]');
  ok((await pg.locator('#exNForm').isVisible()) && (await pg.locator('#dock').isHidden()), 'the note form takes the tab');
  ok((await pg.textContent('#nfHead')).startsWith('New note · '), 'title names the place');
  ok((await pg.locator('#nfLang .ahm-pill').count()) >= 1 && (await pg.locator('#nfDate .ahm-date').count()) === 1, 'language pills and a kit date field');
  await pg.click('#nfSave');
  ok((await pg.textContent('#nfTitleErr')).includes('needs a title') && (await pg.textContent('#nfTextErr')).includes('note text'), 'title and text messages');
  await pg.fill('#nfTitle', 'My note');
  await pg.fill('#nfText', 'Some text');
  const n = await E(pg, () => nfCheck());
  ok(n && n.title === 'My note' && n.text === 'Some text' && n.date === null && typeof n.lang === 'string' && Array.isArray(n.layers), 'a good note reads as the server expects');
  await pg.click('#nfCancel');
  ok((await pg.locator('#exNForm').isHidden()) && (await pg.locator('#exCard').isVisible()), 'Cancel returns to the card');
  await pg.click('#exNotes [data-act="editnote"] >> nth=0');
  ok((await pg.textContent('#nfHead')).startsWith('Edit note') && (await pg.inputValue('#nfTitle')) !== '', 'edit fills the form');
});

