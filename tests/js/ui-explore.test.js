// Explore tab (tasks/explore.md): list, search, filters, states. Markup is static in index.html (regions tab-explore, tpl-explore); the scripts clone templates.
// Real browser (Chromium via Playwright, MapLibre stubbed).
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');

// ---- rule: no markup built from strings (scanner has a self-test) ----
const BAD = /innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment|\besc\(/;
test('ui-explore: the scanner finds a planted violation', () => {
  ok(BAD.test('el.innerHTML = "<b>" + x'), 'innerHTML');
  ok(BAD.test('el.insertAdjacentHTML("beforeend", s)'), 'insertAdjacentHTML');
  ok(BAD.test('`<i>${esc(t)}</i>`'), 'esc()');
  ok(!BAD.test('el.textContent = x'), 'a clean line passes');
});
test('ui-explore: searchfield.js and places.js build no markup; the regions have no inline style or handler and no <section> in a template', () => {
  for (const f of ['searchfield.js', 'places.js']) ok(!BAD.test(fs.readFileSync(path.join(ROOT, 'app/js/sidebar', f), 'utf8')), f + ' builds no markup');
  const html = fs.readFileSync(path.join(ROOT, 'app/index.html'), 'utf8');
  const region = (n) => html.slice(html.indexOf(`<!-- ahm:region ${n} -->`), html.indexOf(`<!-- /ahm:region ${n} -->`));
  const mine = region('tab-explore') + region('tpl-explore');
  ok(!/\sstyle="/.test(mine) && !/\son[a-z]+="/.test(mine), 'no inline style, no inline handler');
  ok(!/<section/.test(region('tpl-explore')), 'no <section> in a template');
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
      await pg.evaluate(() => tab('explore'));
      await fn(pg, S);
      eq([], errs, 'page errors');
    } finally {
      await browser.close();
      await S.stop();
    }
  });
}
const E = (pg, f, ...a) => pg.evaluate(f, ...a);
const names = (pg) => E(pg, () => [...document.querySelectorAll('#list .ex-nm')].map((n) => n.textContent));

scenario('ui-explore: list rows come from the template; search filters, highlights and the count follows; x clears', async (pg) => {
  const all = await names(pg);
  ok(all.length >= 5, 'rows: ' + all.length);
  eq(String(all.length), await E(pg, () => document.querySelector('#countN').textContent), 'count number');
  await pg.fill('#q', all[0].slice(0, 3));
  const some = await names(pg);
  ok(some.length >= 1 && some.length <= all.length && some.includes(all[0]), 'search keeps the match');
  ok((await E(pg, () => document.querySelector('#countT').textContent)).startsWith('of '), 'filtered count reads "of N places"');
  await pg.click('#tab-explore .ex-clear');
  eq(all.length, (await names(pg)).length, 'x restores the list');
});

scenario('ui-explore: sort menu (popover) switches A-Z / By date; fit map calls the map', async (pg) => {
  await pg.click('#exSortBtn');
  ok(await E(pg, () => document.querySelector('#exSortMenu').matches(':popover-open')), 'menu opens');
  await pg.click('#exSortMenu [data-sort="date"]');
  eq('date', await E(pg, () => document.querySelector('#sort').value), 'sort value');
  ok(!(await E(pg, () => document.querySelector('#exSortMenu').matches(':popover-open'))), 'menu closes');
  const a = await names(pg);
  await pg.click('#exSortBtn');
  await pg.click('#exSortMenu [data-sort="name"]');
  const b = await names(pg);
  eq([...a].sort().join(), [...b].sort().join(), 'same places, other order');
  eq(true, await E(pg, () => { let n = 0; AHM.map.fitTo = () => n++; document.querySelector('#fit').click(); return n === 1; }), 'fit');
});

scenario('ui-explore: type and certainty chips filter, show in the active bar with the red count, and are removed one by one or by Clear all', async (pg) => {
  await pg.click('#exFilterBtn');
  ok(await pg.isVisible('#exFilters'), 'filters open');
  const total = (await names(pg)).length;
  await pg.click('#typeChips [data-chip]');
  const one = (await names(pg)).length;
  ok(one < total, 'a type filters');
  eq('1', await E(pg, () => document.querySelector('#fcount').textContent), 'badge');
  eq(1, await pg.locator('#fActive .ex-act').count(), 'one active chip');
  await pg.click('#fActive .ex-act [data-clear]');
  eq(total, (await names(pg)).length, 'chip removal restores');
  await pg.click('#typeChips [data-chip]');
  await pg.click('#certChips [data-chip]');
  ok(await pg.isVisible('#exClearAll'), 'Clear all shown');
  await pg.click('#exClearAll');
  eq(total, (await names(pg)).length, 'Clear all');
  ok(!(await pg.isVisible('#activeBar')), 'bar hidden again');
});

scenario('ui-explore: language chips: one language at a time, counts shown, the "+N" picker lists the rest; the chip is removable', async (pg) => {
  await pg.click('#exFilterBtn');
  const chips = await pg.locator('#langHost [data-code]').count();
  ok(chips >= 1 && chips <= 5, 'at most 5 chips: ' + chips);
  await pg.click('#langHost [data-code]');
  const code = await E(pg, () => document.querySelector('#lang').value);
  ok(code, 'lang set');
  eq(1, await pg.locator('#fActive .ex-act').count(), 'chip');
  await pg.click('#fActive .ex-act [data-clear]');
  eq('', await E(pg, () => document.querySelector('#lang').value), 'lang cleared');
  if (await pg.locator('#langHost details.ahm-more:not([hidden])').count()) {
    await pg.click('#langHost details.ahm-more > summary');
    await pg.locator('#langHost [data-menu] input').first().check();
    ok(await E(pg, () => document.querySelector('#lang').value !== ''), 'picker sets the language');
    await pg.click('#langHost [data-act="clear"]');
    eq('', await E(pg, () => document.querySelector('#lang').value), 'Clear');
  }
});

scenario('ui-explore: no match shows the empty state; Reset filters restores everything; loading and error states', async (pg) => {
  const total = (await names(pg)).length;
  await pg.fill('#q', 'zzzzqq');
  ok(await pg.isVisible('#exState .ex-empty'), 'empty state');
  ok(!(await pg.isVisible('#list')), 'list hidden');
  await pg.click('#exState [data-reset]');
  eq(total, (await names(pg)).length, 'reset');
  eq('', await E(pg, () => document.querySelector('#q').value), 'search cleared');
  await E(pg, () => exState('loading'));
  eq(3, await pg.locator('#exState .skeleton').count(), 'three skeleton bars');
  let again = 0;
  await E(pg, () => exState('error', 'Could not load data (HTTP 500).', () => (window.__again = 1)));
  ok((await pg.textContent('#exState')).includes('HTTP 500'), 'error text');
  await pg.click('#exState [data-again]');
  eq(1, await E(pg, () => window.__again), 'Try again calls the retry');
  await E(pg, () => exState(null));
  ok(await pg.isVisible('#list'), 'list back');
});

scenario('ui-explore: opening a row opens the place; a second click folds it; #lang and the other tabs still work; 400 px panel has no overflow', async (pg) => {
  await pg.click('#list li >> nth=0');
  ok(await E(pg, () => !document.querySelector('#detail').hidden), 'detail open');
  ok(await pg.locator('#list li.on').count() === 1, 'row marked');
  await pg.click('#list li.on');
  ok(await E(pg, () => document.querySelector('#detail').hidden), 'folded');
  await E(pg, () => { tab('layers'); tab('explore'); });
  await pg.evaluate(() => (document.querySelector('aside').style.width = '400px'));
  const over = await E(pg, () => [...document.querySelectorAll('#tab-explore *')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > document.querySelector('aside').getBoundingClientRect().right + 1).map((e) => e.className));
  eq([], over, 'nothing sticks out');
});

scenario('ui-explore: modern CSS support in this browser, and the behaviour does not depend on it', async (pg) => {
  const sup = await E(pg, () => ({
    popover: 'popover' in HTMLElement.prototype,
    commandfor: 'commandForElement' in HTMLButtonElement.prototype,
    anchor: CSS.supports('position-anchor: --a'),
    marginTrim: CSS.supports('margin-trim: block'),
    has: CSS.supports('selector(:has(a))'),
  }));
  console.log('    support:', JSON.stringify(sup));
  // fallback path: the menu button works through the delegated handler when invoker commands are missing
  await pg.click('#exSortBtn');
  await pg.click('#exSortMenu [data-sort="date"]');
  eq('date', await E(pg, () => document.querySelector('#sort').value), 'sort works');
});

scenario('ui-explore: the place card (names, layers, notes from the kit) opens, shows the editor buttons, locates, enlarges and folds', async (pg) => {
  await pg.evaluate(() => (AHM_CONFIG.canEdit = true));
  const id = await E(pg, () => places.find((p) => (by[p.id] || []).length)?.id);
  await E(pg, (i) => show(i), id);
  await pg.waitForSelector('#detail .ex-card [data-notes] .ahm-note');
  ok(await pg.isVisible('#detail .ex-cn'), 'name');
  ok((await pg.locator('#detail [data-names] .ex-nmx').count()) >= 1, 'names with language tags');
  ok((await pg.locator('#detail .ahm-note').count()) >= 1, 'notes use the kit note');
  ok(await pg.isVisible('#detail [data-act=editplace]'), 'editor: edit place');
  ok(await pg.isVisible('#detail [data-act=note]'), 'editor: Add note');
  eq(true, await E(pg, () => { let n = 0; AHM.map.focusPlace = () => n++; document.querySelector('#detail [data-act=locate]').click(); return n === 1; }), 'locate');
  await pg.click('#detail [data-act=dockmax]');
  ok(await E(pg, () => document.querySelector('#dock').classList.contains('max')), 'enlarged');
  await pg.click('#detail [data-act=dockmax]');
  await pg.click('#detail [data-act=closedetail]');
  ok(await pg.isHidden('#detail'), 'folded');
});

scenario('ui-explore: visitor: no edit buttons, a log-in line instead', async (pg) => {
  await pg.evaluate(() => { AHM_CONFIG.canEdit = false; AHM_CONFIG.loggedIn = false; });
  await E(pg, () => show(places[0].id));
  await pg.waitForSelector('#detail .ex-card [data-hint]:not([hidden])');
  ok(!(await pg.isVisible('#detail [data-act=editplace]')), 'no edit place');
  ok(!(await pg.isVisible('#detail [data-act=note]')), 'no Add note');
  ok(!(await pg.isVisible('#detail [data-act=editnote]')), 'no edit note');
  ok((await pg.textContent('#detail [data-hint]')).includes('Log in'), 'log in line');
});

scenario('ui-explore: notes list: language chips with counts, sort by date, 3 per page with "1–3 of 8"', async (pg) => {
  const id = await E(pg, () => {
    const p = places[0];
    for (let i = 0; i < 8; i++) notes.push({ id: 'nx' + i, place: p.id, lang: ['en', 'ru', 'hy'][i % 3], title: 'Note ' + i, date: null, text: 'Text ' + i });
    by[p.id] = notes.filter((n) => n.place === p.id);
    return p.id;
  });
  const total = await E(pg, (i) => by[i].length, id);
  await E(pg, (i) => show(i), id);
  await pg.waitForSelector('#detail [data-nlangs] [data-chip]');
  eq(String(total), (await pg.textContent('#detail [data-nlangs] [data-chip] small')).trim(), 'All count');
  eq(3, await pg.locator('#detail .ahm-note').count(), '3 per page');
  ok((await pg.textContent('#detail .ex-range')).includes('1–3 of ' + total), 'range text');
  await pg.click('#detail [data-pg="next"]');
  ok((await pg.textContent('#detail .ex-range')).startsWith('4–'), 'page 2');
  await pg.click('#detail [data-nlangs] [data-chip] >> nth=1');
  const first = await pg.textContent('#detail .ahm-note h4');
  await pg.click('#detail [data-notesort]');
  ok(first !== (await pg.textContent('#detail .ahm-note h4')) || (await pg.locator('#detail .ahm-note').count()) === 1, 'sort reverses the order');
  ok((await pg.locator('#detail [data-nlangs] .on').count()) === 1, 'one language chip is on');
});
