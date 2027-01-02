/* global AHM, AHM_CONFIG, CSS, HTMLButtonElement, UI_SWATCHES, dateToTs, document, isRoute, label, lySet, places, rtClose, rtFail, rtFinishDraw, rtNative, rtOpen, rtRenderList, rtRenderView, rtRoad, rtStartDraw, rts, sh, shapes, tab, update, window */ // page globals, used inside pg.evaluate
// Routes tab (tasks/routes.md): the markup rule runs in node, the screens run in a real browser (Chromium via Playwright, MapLibre stubbed),
// the same pattern as ui-layers.test.js. The records of the frames are put into the page by seed(), never into data files.
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- rule: no markup built from strings in the rendering code of this tab ----
const SINKS = /\.innerHTML|\binnerHTML\s*[:=]|outerHTML\s*\+?=[^=]|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser|\besc\s*\(/;
const TAG = /(['"`])(?:(?!\1)[^\\\n]|\\.)*<\/?[a-zA-Z][^'"`\n]*\1|`[^`]*<\/?[a-zA-Z][^`]*`/;
const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1');
const markupFromStrings = (src) => [SINKS, TAG].filter((r) => r.test(noComments(src))).length > 0;

test('ui-routes: the markup scan finds planted violations', () => {
  for (const bad of ["a.innerHTML = x;", "a.insertAdjacentHTML('beforeend', x);", "const h = '<li>' + x + '</li>';", 'const h = `\n<div class="a">${x}</div>`;', 'x = esc(name);', 'a.outerHTML = x;'])
    ok(markupFromStrings('const ok = 1;\n' + bad), 'planted: ' + bad);
  ok(!markupFromStrings("const a = n.outerHTML; if (x < y) b = 'c'; // <li> in a comment"), 'clean code passes');
});

test('ui-routes: tabs/routes and core/routes.js build no markup from strings; the regions have no inline style or handler; no <section> in a template; the css is scoped', () => {
  for (const f of ['app/js/sidebar/tabs/routes/commands.js', 'app/js/sidebar/tabs/routes/legacy.js', 'app/js/sidebar/tabs/routes/bridge.js', 'app/js/core/routes.js']) ok(!markupFromStrings(read(f)), f);
  const html = read('app/index.html'),
    region = (n) => html.slice(html.indexOf(`<!-- ahm:region ${n} -->`), html.indexOf(`<!-- /ahm:region ${n} -->`)),
    own = region('tab-routes') + region('tpl-routes');
  ok(!/\sstyle="/.test(own) && !/\son[a-z]+="/.test(own), 'no inline style, no inline handler');
  ok(!/<section/.test(region('tpl-routes')), 'a template never holds a <section>');
  const css = read('app/css/routes.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const loose = css.split('\n').filter((l) => /^[^\s}@]/.test(l) && !/^(#side\b|\.pane:has\(#tab-routes)/.test(l));
  eq([], loose, 'rules start with #side (the one .pane:has rule hides the shared footer under this tab only)');
});

function seed() {
  const P = (id, name, lon, lat) => ({ id, type: 'settlement', lon, lat, names: [{ lang: 'en', name }], name });
  const mine = [P('van', 'Van', 43.38, 38.49), P('tushpa', 'Tushpa', 43.34, 38.5), P('artashat', 'Artashat', 44.55, 39.95), P('dvin', 'Dvin', 44.58, 40.0), P('bitlis', 'Bitlis', 42.1, 38.4)];
  places = places.filter((p) => !mine.some((m) => m.names[0].name === label(p, 'en'))).concat(mine);
  rts.keys = null;
  const at = (id) => { const p = mine.find((m) => m.id === id) ; return [p.lon, p.lat]; };
  const R = (id, name, type, color, stops, extra = {}, mid = []) => {
    const c = stops.map(at); c.splice(1, 0, ...mid);
    return { id, type, color, opacity: 0.85, label: true, source: '', stops, twoway: true, names: [{ lang: 'en', name }], date_from: null, date_to: null, geometry: { type: 'LineString', coordinates: c }, ...extra };
  };
  const y = (y) => ({ fmt: 'y', mode: 'exact', ts: dateToTs('y', { era: y < 0 ? 'BCE' : 'CE', y: Math.abs(y) }), ts_to: null });
  shapes = shapes.filter((s) => !isRoute(s)).concat([
    R('va', 'Van – Artashat road', 'trade', '#c9a227', ['van', 'tushpa', 'artashat'], { twoway: false, source: 'osrm:driving', series: 'S', date_from: y(-550), date_to: y(-300), width: 3, names: [{ lang: 'en', name: 'Van – Artashat road' }, { lang: 'hy', name: 'Վան – Արտաշատ ճանապարհ' }] }, [[43.5, 39], [43.8, 39.3], [44, 39.5], [44.3, 39.8]]),
    R('mt', 'March of Tigranes', 'military', '#b3261e', ['bitlis', 'dvin'], { twoway: false, date_from: y(-83), date_to: y(-69) }),
    R('vt', 'Van – Tushpa road', 'trade', '#c9a227', ['van', 'tushpa']),
    R('ro', 'Royal road', 'road', '#475b66', ['tushpa', 'bitlis', 'artashat']),
    R('la', 'Lake road', 'trade', '#2c6291', ['van', 'dvin'], {}, [[45.5, 39]]),
    R('tr', 'Trade road', 'trade', '#587535', ['dvin', 'artashat']),
    R('va2', 'Van – Artashat road', 'trade', '#c9a227', ['van', 'artashat'], { series: 'S', date_from: y(-300), date_to: y(300) }),
  ]);
  sh.loaded = true;
  lySet([{ id: 'L1', names: [{ lang: 'en', name: 'Artaxiad capitals' }], descriptions: [], category: '', color: '#587535', date_from: null, date_to: null, members: [{ shape: 'va' }] }, { id: 'L2', names: [{ lang: 'en', name: 'Urartian forts' }], descriptions: [], category: '', color: '#b3261e', date_from: null, date_to: null, members: [] }], [], []);
  AHM_CONFIG.canEdit = true;
  update();
}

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

function scenario(name, fn, init) {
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
    try {
      const pg = await browser.newPage({ viewport: { width: 1100, height: 900 } });
      pg.setDefaultTimeout(8000);
      const errs = [];
      pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
      pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push('console ' + m.text()));
      await pg.route('**/maplibre-gl*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '/* stand-in */' }));
      await pg.route(
        (u) => !u.toString().startsWith(S.base) && !/maplibre-gl/.test(u.toString()),
        (r) => r.abort()
      );
      const dz = daisy();
      if (dz) await pg.route('**/daisyui@*/daisyui.css', (r) => r.fulfill({ contentType: 'text/css', path: dz }));
      await pg.addInitScript(STUB);
      if (init) await pg.addInitScript(init);
      await pg.goto(S.base + '/');
      await pg.waitForTimeout(1200);
      await pg.addScriptTag({ content: seed.toString() });
      await pg.evaluate(() => {
        /* global seed */
        document.querySelector('aside').style.width = '400px';
        tab('routes');
        seed();
        // every POST is recorded and answered; the reload after a save only redraws, so the seeded records stay
        window.__posts = [];
        const get = window.fetch.bind(window);
        window.fetch = async (url, o) => {
          if (o && o.method === 'POST') {
            window.__posts.push({ url: String(url), body: JSON.parse(o.body) });
            return { ok: true, json: async () => ({ ok: true, id: 'NEW' }) };
          }
          return get(url, o);
        };
        window.rtReload = window.lyReload = async () => {
          sh.loaded = true;
          rts.loadError = '';
          update();
          rtRenderView();
        };
        // a stand-in for the drawing tool, which needs the real map
        window.__n = 0;
        AHM.map.drawShape = (o, changed) => {
          window.__changed = changed;
          return {
            remove() {},
            undo() {
              window.__n = Math.max(0, window.__n - 1);
              changed();
            },
            ready: async () => {},
            count: () => window.__n,
            points: () => [[43.38, 38.49], [43.6, 38.9], [44, 39.4], [44.55, 39.95]].slice(0, window.__n),
            ids: () => ['van', null, null, 'artashat'].slice(0, window.__n),
            flags: () => [],
          };
        };
        window.__expand = null;
      });
      await fn(pg, S);
      eq([], errs, 'page errors');
    } finally {
      await browser.close();
      await S.stop();
    }
  });
}
const text = (pg, sel) => pg.locator(sel).innerText();
const shown = (pg, sel) => pg.locator(sel).isVisible();
const posts = (pg) => pg.evaluate(() => window.__posts);
const draw = (pg, n) =>
  pg.evaluate((k) => {
    window.__n = k;
    window.__changed();
  }, n);
const answer = (pg, name) => pg.locator('.ahm-cbar').getByRole('button', { name, exact: true }).click();

scenario('ui-routes browser: path finder: ways found, collapsed subtitle, no path, each input error, swap, clear', async (pg) => {
  await pg.click('#rtFind');
  eq('Choose both places.', await text(pg, '#rtFindErr'));
  eq('true', await pg.getAttribute('#rtFrom', 'aria-invalid'));
  await pg.fill('#rtFrom', 'Van');
  await pg.fill('#rtTo', 'Van');
  await pg.click('#rtFind');
  eq('The start and the end are the same place.', await text(pg, '#rtFindErr'));
  await pg.fill('#rtFrom', 'Vann');
  await pg.fill('#rtTo', 'Artashat');
  await pg.press('#rtTo', 'Enter');
  ok(/“Vann” is not a place of the map\. Choose the start/.test(await text(pg, '#rtFindErr')), 'unknown place');
  await pg.fill('#rtFrom', 'Van');
  await pg.click('#rtFind');
  ok(!(await shown(pg, '#rtFindErr')), 'the error is gone');
  ok(/ways?, shortest first\./.test(await text(pg, '#rtWayCount')), 'count line');
  ok((await pg.locator('#rtFound .rt-way').count()) >= 2, 'way cards');
  eq('Van → Artashat', await pg.locator('#rtFindSub').textContent());
  await pg.click('#rtFinder > summary');
  eq(null, await pg.getAttribute('#rtFinder', 'open'), 'folded');
  eq('Van → Artashat', await text(pg, '#rtFindSub'));
  await pg.click('#rtFinder > summary');
  await pg.click('#rtSwap');
  eq('Artashat', await pg.inputValue('#rtFrom'));
  await pg.evaluate(() => {
    shapes.filter(isRoute).forEach((s) => (s.twoway = false));
  });
  await pg.click('#rtFind');
  eq('No path', await text(pg, '#rtFindSub'));
  ok(/No chain of routes leads from Artashat to Van\./.test(await text(pg, '#rtNoPath')), 'no path text');
  await pg.click('#rtToClear');
  eq('', await pg.inputValue('#rtTo'));
  await pg.click('#rtFindClear');
  eq('', await pg.inputValue('#rtFrom'));
  ok(await shown(pg, '#rtFindHelp'), 'help is back');
});

scenario('ui-routes browser: path finder: a start set by the place card is swapped and cleared; the place list follows the places', async (pg) => {
  const names = () => pg.evaluate(() => [...document.querySelectorAll('#rtPlaceList option')].map((o) => o.value));
  const inputs = async () => [await pg.inputValue('#rtFrom'), await pg.inputValue('#rtTo')];
  ok((await names()).includes('Van'), 'place names offered');
  await pg.evaluate(() => window.rtFindFrom('van'));
  await pg.click('#rtSwap');
  eq(['', 'Van'], await inputs());
  await pg.click('#rtFindClear');
  eq(['', ''], await inputs());
  await pg.fill('#rtTo', 'Dvin');
  await pg.click('#rtToClear');
  eq('', await pg.inputValue('#rtTo'));
  await pg.evaluate(() => window.rtFindFrom('van'));
  await pg.fill('#rtTo', 'Nowhere');
  await pg.click('#rtFind');
  eq(['Van', 'Nowhere'], await inputs(), 'an error keeps both texts');
  await pg.evaluate(() => {
    places = places.filter((p) => p.id !== 'van');
    rts.keys = null;
    rtRenderList();
  });
  ok(!(await names()).includes('Van'), 'a removed place leaves the list');
});

/** Waits until the finder stops folding or unfolding. */
const finderStill = (pg) => pg.waitForFunction(() => !document.querySelector('#rtFinder').getAnimations({ subtree: true }).length);
/** '' when a click in the middle of the element reaches it, else what is there and the size of the finder. */
const coveredBy = (pg, sel) =>
  pg.evaluate((s) => {
    const el = document.querySelector(s);
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect(),
      top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (el.contains(top)) return '';
    const finder = document.querySelector('#rtFinder'),
      box = (n) => [n.getBoundingClientRect().top, n.getBoundingClientRect().height].map(Math.round);
    return JSON.stringify({ top: top?.id || top?.className, open: finder.open, finder: box(finder), button: box(el), block: window.getComputedStyle(finder, '::details-content').blockSize });
  }, sel);

scenario('ui-routes browser: rtFindFrom (the place card) opens the finder with that place as the start', async (pg) => {
  const inputs = async () => [await pg.inputValue('#rtFrom'), await pg.inputValue('#rtTo')];
  const findFrom = () =>
    pg.evaluate(() => {
      tab('explore');
      window.rtFindFrom('van');
    });
  await pg.fill('#rtTo', 'Artashat');
  await pg.evaluate(() => rtOpen('mt'));
  await findFrom();
  ok(await shown(pg, '#rtFrom'), 'the Routes tab with the finder');
  eq(null, await pg.evaluate(() => rts.open), 'the open card is left');
  eq(['Van', 'Artashat'], await inputs());
  eq('rtTo', await pg.evaluate(() => document.activeElement.id));
  // folded: it unfolds by an animation, so wait for that
  await pg.click('#rtFinder > summary');
  await finderStill(pg);
  await findFrom();
  await finderStill(pg);
  eq('rtTo', await pg.evaluate(() => document.activeElement.id), 'the destination has the focus after unfolding');
  eq('', await coveredBy(pg, '#rtFind'), 'the finder is fully unfolded');
  await pg.click('#rtFind');
  ok((await pg.locator('#rtFound .rt-way').count()) >= 1, 'the search runs from there');
});

scenario('ui-routes browser: list, search, type chips, eye, intro More, no results and Reset filters', async (pg) => {
  const rows = pg.locator('#rtList .rt-item');
  eq(7, await rows.count());
  eq('7 of 7 routes', await text(pg, '#rtCount'));
  await pg.click('#rtMore');
  ok(await shown(pg, '#rtIntroMore'), 'more text');
  await pg.fill('#rtQ', 'march');
  eq(1, await rows.count());
  ok(/March of Tigranes[\s\S]*one way · Bitlis → Dvin/.test(await rows.first().innerText()), 'row text');
  await pg.fill('#rtQ', '');
  await pg.click('#rtTypes [data-t="military"]');
  eq(1, await rows.count());
  await pg.click('#rtTypes [data-t="military"]');
  await pg.locator('#rtList li[data-sid="mt"] .ahm-tri label').nth(1).click();
  ok(await pg.evaluate(() => rts.hidden.has('mt') && !rts.open), 'the eye hides the route and does not open it');
  await pg.fill('#rtQ', 'Silk');
  ok((await shown(pg, '#rtNoMatch')) && /^0 of 7/.test(await text(pg, '#rtCount')), 'no results');
  await pg.click('#rtReset');
  eq('', await pg.inputValue('#rtQ'));
  eq(7, await rows.count());
});

async function cardActions(pg) {
  await pg.locator('#rtList [data-sid="va"] .rt-name').click();
  const card = pg.locator('#rtList li.rt-open');
  const t = await card.innerText();
  ok(/Versions in time · 2/i.test(t) && /Places on the way/i.test(t) && /4 free waypoints/.test(t) && /OSRM/.test(t), t);
  eq('Artaxiad capitals', (await card.locator('[data-layers] button').first().innerText()).trim());
  ok(!(await shown(pg, '#rtList li.rt-open .ahm-addly > .ahm-menu')), 'menu closed');
  await pg.click('#rtList li.rt-open .ahm-addly summary');
  ok(await shown(pg, '#rtList li.rt-open .ahm-addly > .ahm-menu'), 'menu opens');
  await pg.locator('#rtList li.rt-open [data-addly]').first().click();
  await pg.waitForFunction(() => window.__posts.length === 1);
  eq({ id: 'L2', add: ['va'] }, (await posts(pg))[0].body.layer_members);
  await pg.locator('#rtList li.rt-open input[name="rtSw"][value="' + (await pg.evaluate(() => UI_SWATCHES[0])) + '"]').check({ force: true });
  await pg.waitForFunction(() => window.__posts.length === 2);
  eq(await pg.evaluate(() => UI_SWATCHES[0]), (await posts(pg))[1].body.color);
  await pg.click('#rtList li.rt-open [data-rtact="reverse"]');
  await pg.waitForFunction(() => window.__posts.length === 3);
  eq(['artashat', 'tushpa', 'van'], (await posts(pg))[2].body.stops);
  await pg.click('#rtList li.rt-open [data-rtact="delete"]');
  await answer(pg, 'Cancel');
  eq(3, (await posts(pg)).length, 'Cancel deletes nothing');
  await pg.click('#rtList li.rt-open [data-rtact="delete"]');
  await answer(pg, 'Delete');
  await pg.waitForFunction(() => window.__posts.length === 4);
  eq({ id: 'va' }, (await posts(pg))[3].body);
}
scenario('ui-routes browser: card: version chips, layer menu, colour, reverse, delete with the confirm', async (pg) => {
  await pg.locator('#rtList [data-sid="va"] .rt-name').click();
  await pg.locator('#rtList li.rt-open [data-vlist] button').nth(1).click();
  eq('va2', await pg.evaluate(() => rts.open));
  await pg.evaluate(() => rtClose());
  await cardActions(pg);
});
scenario(
  'ui-routes browser: without invoker commands and anchor positioning the layer menu still opens and adds',
  async (pg) => {
    ok(await pg.evaluate(() => !rtNative()), 'the feature is off');
    await cardActions(pg);
  },
  () => {
    delete HTMLButtonElement.prototype.commandForElement;
    delete HTMLButtonElement.prototype.command;
    const sup = CSS.supports.bind(CSS);
    CSS.supports = (...a) => (a[0] === 'anchor-name' ? false : sup(...a));
    // Chromium would still run the attributes: take them away as a browser without them would ignore them
    document.addEventListener('click', (e) => e.target.closest && e.target.closest('[commandfor]') && e.preventDefault(), true);
  }
);

scenario('ui-routes browser: drawing: live hint, Finish disabled until valid, both errors, Undo, Cancel with the confirm', async (pg) => {
  await pg.click('[data-rtadd="new"]');
  eq('Drawing the route', await text(pg, '#rtDrawTitle'));
  ok(await pg.isDisabled('#rtFinish'), 'disabled');
  eq('Click the map to set the start (A).', await text(pg, '#rtDrawInfo'));
  await draw(pg, 1);
  ok(/^Start set\./.test(await text(pg, '#rtDrawInfo')), 'one point');
  await pg.evaluate(() => rtFinishDraw());
  ok(await shown(pg, '#rtNeed'), 'needs two points');
  await draw(pg, 4);
  ok(/^4 points · \d+ km\./.test(await text(pg, '#rtDrawInfo')), 'four points');
  ok(!(await shown(pg, '#rtNeed')) && !(await pg.isDisabled('#rtFinish')), 'valid');
  await pg.evaluate(async () => {
    window.route = async () => {
      throw Error('OSRM is down');
    };
    rts.roads = true;
    await rtRoad([43, 38], [44, 39]);
  });
  ok(await shown(pg, '#rtNoRoad'), 'straight line notice');
  await pg.click('[data-rtadd="undo"]');
  ok(/^3 points/.test(await text(pg, '#rtDrawInfo')), 'undo');
  await pg.click('[data-rtadd="canceldraw"]');
  await answer(pg, 'Cancel');
  ok(await pg.evaluate(() => !!rts.draw), 'still drawing');
  await pg.click('[data-rtadd="canceldraw"]');
  await answer(pg, 'Discard');
  await pg.waitForFunction(() => !rts.draw);
  eq(0, (await posts(pg)).length);
  await pg.evaluate(() => rtStartDraw({ mode: 'edit', id: 'va' }));
  eq('Editing the path', await text(pg, '#rtDrawTitle'));
  eq('Save path', await text(pg, '#rtFinish'));
});

scenario('ui-routes browser: save form: banner, places, both ways, Back to the map, Discard with the confirm, Save route', async (pg) => {
  const open = async () => {
    await pg.click('[data-rtadd="new"]');
    await draw(pg, 4);
    await pg.click('#rtFinish');
    await pg.waitForSelector('#rtForm');
  };
  await open();
  ok(/Save the route[\s\S]*km · 4 points\. Places are matched from the ends\.[\s\S]*free point/i.test(await text(pg, '#rtForm')), 'banner and chips');
  await pg.click('#rtForm [data-rtact="back"]');
  ok(await pg.evaluate(() => !!rts.draw && !rts.form), 'back to the map');
  await pg.click('#rtFinish');
  await pg.click('#rtForm [data-rtact="cancel"]');
  await answer(pg, 'Cancel');
  ok(await shown(pg, '#rtForm'), 'kept');
  await pg.click('#rtForm [data-rtact="cancel"]');
  await answer(pg, 'Discard');
  await pg.waitForFunction(() => !rts.form);
  eq(0, (await posts(pg)).length);
  await open();
  const two = await pg.isChecked('#rtTwo');
  await pg.click('#rtTwo');
  await pg.fill('#rtNames .ahm-name input[type="text"]', 'Salt road');
  await pg.click('#rtForm [data-rtact="save"]');
  await pg.waitForFunction(() => window.__posts.length === 1);
  const b = (await posts(pg))[0].body;
  eq(!two, b.twoway);
  eq('Salt road', b.names[0].name);
  eq(['van', 'artashat'], b.stops);
  eq(4, b.geometry.coordinates.length);
});

scenario('ui-routes browser: save form: "both ways" follows the type until the person sets it; Save waits for the answer', async (pg) => {
  await pg.click('[data-rtadd="new"]');
  await draw(pg, 4);
  await pg.click('#rtFinish');
  await pg.waitForSelector('#rtForm');
  const pick = (code) =>
    pg.evaluate((c) => {
      const row = document.querySelector('#rtForm [data-type] [data-code="' + c + '"]');
      row.hidden = false; // a pill that does not fit is in the "+N" menu
      row.click();
    }, code);
  await pick('military');
  ok(!(await pg.isChecked('#rtTwo')), 'a march runs one way');
  await pick('road');
  ok(await pg.isChecked('#rtTwo'), 'a road runs both ways');
  await pg.click('#rtTwo');
  await pick('trade');
  ok(!(await pg.isChecked('#rtTwo')), 'what the person set stays');
  await pg.fill('#rtNames .ahm-name input[type="text"]', 'Salt road');
  await pg.evaluate(() => {
    window.__fetch = window.fetch;
    window.fetch = () => new Promise((done) => (window.__answer = () => done({ ok: false, status: 500, json: async () => ({ error: 'disk full' }) })));
  });
  await pg.click('#rtForm [data-rtact="save"]');
  await pg.waitForFunction(() => !!window.__answer);
  ok(await pg.isDisabled('#rtForm [data-rtact="save"]'), 'disabled while it saves');
  await pg.evaluate(() => window.__answer());
  await pg.waitForSelector('#rtForm [data-rtact="save"]:not([disabled])');
});

scenario('ui-routes browser: a save error stays on the form', async (pg) => {
  await pg.click('[data-rtadd="new"]');
  await draw(pg, 4);
  await pg.click('#rtFinish');
  await pg.evaluate(() => {
    window.fetch = async () => ({ ok: false, status: 500, json: async () => ({ error: 'disk full' }) });
  });
  await pg.click('#rtForm [data-rtact="save"]');
  await pg.waitForSelector('#rtErr', { state: 'visible' });
  ok(/disk full/.test(await text(pg, '#rtErr')), 'message');
  ok(!(await pg.isDisabled('#rtForm [data-rtact="save"]')), 'can try again');
});

scenario('ui-routes browser: a save error of an edit stays on the edit form; a new card or form starts without it', async (pg) => {
  await pg.evaluate(() => rtOpen('mt'));
  await pg.click('#rtList li.rt-open [data-rtact="edit"]');
  await pg.evaluate(() => {
    window.__fetch = window.fetch;
    window.fetch = async () => ({ ok: false, status: 500, json: async () => ({ error: 'disk full' }) });
  });
  await pg.click('#rtForm [data-rtact="save"]');
  await pg.waitForSelector('#rtFormView [role="alert"]:visible', { timeout: 3000 });
  ok(/disk full/.test(await text(pg, '#rtFormView [role="alert"]:visible')), 'message on the form');
  await pg.click('#rtForm [data-rtact="cancel"]');
  eq(0, await pg.locator('#tab-routes .rt-alert[role="alert"]:visible').count(), 'the card starts clean');
  await pg.click('#rtList li.rt-open [data-rtact="reverse"]');
  await pg.waitForSelector('#rtList li.rt-open [role="alert"]:visible');
  ok(/disk full/.test(await text(pg, '#rtList li.rt-open [role="alert"]:visible')), 'message on the card');
  await pg.evaluate(() => (window.fetch = window.__fetch));
  await pg.click('#rtList li.rt-open [data-rtact="edit"]');
  eq(0, await pg.locator('#tab-routes .rt-alert[role="alert"]:visible').count(), 'the form starts clean');
});

scenario('ui-routes browser: states: nothing yet, loading, could not load and Try again', async (pg) => {
  await pg.evaluate(() => {
    sh.loaded = false;
    rtRenderList();
  });
  ok(await shown(pg, '#rtLoading'), 'loading');
  await pg.evaluate(() => rtFail(Error('HTTP 500')));
  eq('Could not load routes (HTTP 500).', await text(pg, '#rtLoadErrText'));
  ok(!(await shown(pg, '#rtLoading')), 'no skeleton under the error');
  await pg.evaluate(() => {
    sh.loaded = true;
    window.rtReload = async () => {
      rts.loadError = '';
      update();
    };
  });
  await pg.click('#rtRetry');
  await pg.waitForSelector('#rtLoadErr', { state: 'hidden' });
  await pg.evaluate(() => {
    shapes = shapes.filter((s) => !isRoute(s));
    update();
  });
  ok((await shown(pg, '#rtNone')) && /No routes yet/.test(await text(pg, '#rtNone')), 'nothing yet');
});

scenario('ui-routes browser: nothing overflows at 400 px, nor in a 320 px panel; long names stay on one line', async (pg) => {
  for (const w of [400, 320]) {
    await pg.evaluate(async (px) => {
      document.querySelector('aside').style.width = px + 'px';
      shapes.find((s) => s.id === 'mt').names[0].name = 'A very long route name '.repeat(6);
      update();
      await new Promise((r) => window.requestAnimationFrame(() => window.requestAnimationFrame(r))); // the pinned bar takes the new panel width from a ResizeObserver (kit.js), one frame later
    }, w);
    const wide = () => pg.evaluate(() => [...document.querySelectorAll('#tab-routes *')].filter((e) => e.offsetParent && !e.closest('.rt-chips, .ahm-pills, .sr-only, .ahm-sr') && e.getBoundingClientRect().right > document.querySelector('aside').getBoundingClientRect().right + 1).map((e) => e.tagName + '.' + e.className));
    eq([], await wide(), 'list at ' + w);
    ok((await pg.locator('#rtList [data-sid="mt"] .rt-name').boundingBox()).height < 24, 'one line');
    await pg.evaluate(() => rtOpen('va'));
    eq([], await wide(), 'card at ' + w);
    await pg.evaluate(() => rtClose());
  }
});

test('ui-routes browser: the production bundle starts without a script error and the tabs fill', async () => {
  const pw = playwright();
  if (!pw || process.argv.includes('--no-browser')) return;
  const S = await start((root) => {
    fs.cpSync(path.join(ROOT, 'app', 'dist'), path.join(root, 'app', 'dist'), { recursive: true });
    const f = path.join(root, 'app', 'index.html');
    fs.writeFileSync(
      f,
      fs
        .readFileSync(f, 'utf8')
        .replace(/<!-- ahm:css -->[\s\S]*?<!-- \/ahm:css -->/, '<link rel="stylesheet" href="dist/app.min.css">')
        .replace(/<!-- ahm:js -->[\s\S]*?<!-- \/ahm:js -->/, '<script src="dist/app.min.js"></script>')
    );
  });
  const b = await pw.chromium.launch();
  try {
    const pg = await b.newPage(),
      errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route('**/maplibre-gl*.js', (r) => r.fulfill({ contentType: 'application/javascript', body: STUB }));
    await pg.route(/cdn\.jsdelivr\.net.*\.css/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
    await pg.goto(S.base + '/');
    await pg.waitForTimeout(1500);
    eq([], errs, 'no page error');
    ok((await pg.locator('#list li').count()) > 0, 'the place list is filled');
  } finally {
    await b.close();
    await S.stop();
  }
});

scenario('ui-routes browser: the date format menus of the save form open inside the panel', async (pg) => {
  await pg.click('[data-rtadd="new"]');
  await draw(pg, 4);
  await pg.click('#rtFinish');
  await pg.waitForSelector('#rtForm');
    const out = await pg.evaluate(async () => {
      const side = document.querySelector('#side').getBoundingClientRect();
      return [...document.querySelectorAll('#rtFormView .ahm-fmt')].map((d) => {
        d.closest('[data-from], [data-to]').querySelector('input[value=approx]').click();
        d.open = true;
        const r = d.querySelector('.ahm-menu').getBoundingClientRect();
        d.open = false;
        return r.width > 0 && r.left >= side.left && r.right <= side.right;
      });
    });
  eq([true, true], out);
});

/** Records what the tab asks the map to do. */
const spyMap = (pg) =>
  pg.evaluate(() => {
    window.__map = [];
    for (const k of ['fitTo', 'focusPoint', 'previewShape', 'highlightShape', 'showFound']) AHM.map[k] = (...a) => window.__map.push([k, ...a]);
  });
const mapCalls = (pg, name) => pg.evaluate((n) => window.__map.filter((c) => c[0] === n).length, name);

scenario('ui-routes browser: card and row: fit, place and join chips, look sliders, add note, double click, keyboard, search closes', async (pg) => {
  await spyMap(pg);
  await pg.click('#rtFit');
  eq(1, await mapCalls(pg, 'fitTo'), 'fit the list');
  // the event on the open card's row; a real double click on a closed row has its own scenario (T-139)
  await pg.locator('#rtList [data-sid="ro"] .rt-row').dispatchEvent('dblclick');
  eq('ro', await pg.evaluate(() => rts.open));
  eq(2, await mapCalls(pg, 'fitTo'), 'a double click moves the map');
  const card = '#rtList li.rt-open ';
  await pg.click(card + '[data-rtact="fit"]');
  await pg.locator(card + '[data-rtact="place"]').first().click();
  eq(1, await mapCalls(pg, 'focusPoint'), 'a place chip shows the place');
  await pg.locator(card + '#rtOp').fill('0.5');
  eq('50%', await pg.locator(card + '#rtOpVal').textContent()); // inputValue would read the slider of the label
  await pg.waitForFunction(() => window.__posts.length === 1);
  eq(0.5, (await posts(pg))[0].body.opacity);
  ok((await mapCalls(pg, 'previewShape')) >= 1, 'the look is previewed');
  await pg.click(card + '[data-rtact="addnote"]');
  ok((await pg.locator(card + '.rt-notes textarea').count()) >= 1, 'a note form');
  const join = pg.locator(card + '.rt-card > div:not([data-vlist]) [data-rtact="open"]').first();
  const to = await join.getAttribute('data-sid');
  await join.click();
  eq(to, await pg.evaluate(() => rts.open), 'a join chip opens that route');
  await pg.locator('#rtList li.rt-open .rt-ht').press('Enter');
  eq(null, await pg.evaluate(() => rts.open), 'Enter folds the card');
  await pg.locator('#rtList [data-sid="mt"] .rt-ht').press(' ');
  eq('mt', await pg.evaluate(() => rts.open), 'Space opens it');
  await pg.fill('#rtQ', 'road');
  eq(null, await pg.evaluate(() => rts.open), 'searching goes back to the list');
});

scenario('ui-routes browser: finder ways and legs, form names and places, Edit path and New version', async (pg) => {
  await spyMap(pg);
  await pg.fill('#rtFrom', 'Van');
  await pg.fill('#rtTo', 'Artashat');
  await pg.click('#rtFind');
  await pg.locator('#rtFound .rt-way').nth(1).locator('.rt-wpick').click();
  eq('true', await pg.locator('#rtFound .rt-way').nth(1).locator('.rt-wpick').getAttribute('aria-pressed'));
  await pg.locator('#rtFound .rt-way .rt-chip').first().click();
  ok(await pg.evaluate(() => !!rts.open), 'a leg opens its route');
  await pg.evaluate(() => rtOpen('mt'));
  await pg.click('#rtList li.rt-open [data-rtact="edit"]');
  const names = await pg.locator('#rtNames .ahm-name').count();
  await pg.click('#rtForm [data-rtact="addname"]');
  eq(names + 1, await pg.locator('#rtNames .ahm-name').count());
  const focused = await mapCalls(pg, 'focusPoint');
  await pg.locator('#rtForm [data-rtact="place"]').first().click();
  eq(focused + 1, await mapCalls(pg, 'focusPoint'), 'a place of the form is shown once');
  await pg.click('#rtForm [data-rtact="cancel"]');
  await pg.click('#rtList li.rt-open [data-rtact="editpath"]');
  eq('Editing the path', await text(pg, '#rtDrawTitle'));
  await draw(pg, 4);
  await pg.click('#rtFinish');
  await pg.waitForFunction(() => window.__posts.length === 1);
  eq(4, (await posts(pg))[0].body.geometry.coordinates.length);
  await pg.waitForSelector('#rtList li.rt-open');
  await pg.click('#rtList li.rt-open [data-rtact="addversion"]');
  eq('Next: dates', await text(pg, '#rtFinish'));
  await draw(pg, 4);
  await pg.click('#rtFinish');
  ok(/New version of “March of Tigranes”/.test(await text(pg, '#rtForm')), 'the version form');
  await pg.click('#rtForm [data-rtact="save"]');
  await pg.waitForFunction(() => window.__posts.length >= 2);
});

scenario('ui-routes browser: Edit and Cancel keep the place of a scrolled card', async (pg) => {
  await pg.setViewportSize({ width: 1280, height: 720 });
  await pg.evaluate(() => rtOpen('mt'));
  const top = () => pg.evaluate(() => document.querySelector('#side .body').scrollTop);
  // opening the card scrolls to it smoothly: wait until that has stopped, or it moves the 96 away
  for (let last = -1, now = await top(); now !== last; now = await top()) {
    last = now;
    await pg.waitForTimeout(150);
  }
  await pg.evaluate(() => (document.querySelector('#side .body').scrollTop = 96));
  eq(96, await top(), 'the card is scrolled');
  await pg.click('#rtList li.rt-open [data-rtact="edit"]'); // a real click, as the owner does it
  await pg.waitForSelector('#rtForm');
  eq(96, await top(), 'the form opens at the same place');
  await pg.click('#rtForm [data-rtact="cancel"]');
  await pg.waitForSelector('#rtList li.rt-open [data-rtact="edit"]');
  eq(96, await top(), 'and Cancel returns to it');
});

scenario('ui-routes browser: a real double click on a closed route row opens it and moves the map (T-139)', async (pg) => {
  await spyMap(pg);
  let fits = 0;
  for (const id of ['ro', 'mt']) {
    await pg.evaluate(() => rtClose());
    // the first click moves the rows, so the second one lands on another element
    await pg.locator(`#rtList [data-sid="${id}"] .rt-name`).dblclick();
    eq(id, await pg.evaluate(() => rts.open), 'its card is open');
    eq(++fits, await mapCalls(pg, 'fitTo'), 'the map moved once');
  }
  eq(0, (await posts(pg)).length, 'nothing under the pointer was pressed');
  eq(0, await pg.locator('#rtForm').count());
  await pg.click('#rtList li.rt-open .rt-name');
  eq(null, await pg.evaluate(() => rts.open), 'the next single click works as before');
});

/* global fields, ROUTE_TYPE_LIST, SHAPE_TYPES */
scenario('ui-routes browser: the type pills of the form are those of the shared classic control, also from the "+N" menu', async (pg) => {
  await pg.click('#rtList li .rt-ht');
  await pg.click('#rtList li.rt-open [data-rtact="edit"]');
  await pg.waitForSelector('#rtForm .ahm-pill');
  const pair = await pg.evaluate(() => {
    const el = document.querySelector('#rtForm [data-type] .ahm-pills'),
      made = fields.typePills(ROUTE_TYPE_LIST.map((t) => ({ code: t, name: SHAPE_TYPES[t].label })), el.dataset.value);
    const of = (root) => ({
      value: root.dataset.value,
      pills: [...root.querySelectorAll('.ahm-pill')].map((b) => [b.dataset.code, b.textContent.trim(), b.title, b.getAttribute('aria-pressed'), b.classList.contains('btn-primary')]),
      menu: [...root.querySelectorAll('[data-menu] li')].map((li) => [li.querySelector('input').value, li.textContent.trim()]),
    });
    return { on: of(el), made: of(made), fits: el.querySelector('[data-pills]').scrollWidth <= el.clientWidth + 1 };
  });
  eq(pair.made, pair.on);
  ok(pair.fits, 'what does not fit is in the menu');
  const value = () => pg.getAttribute('#rtForm [data-type] .ahm-pills', 'data-value');
  const other = await pg.evaluate(() => document.querySelector('#rtForm [data-type] .ahm-pill[aria-pressed="false"]:not([hidden])').dataset.code);
  await pg.click(`#rtForm [data-type] .ahm-pill[data-code="${other}"]`);
  eq(other, await value());
  if (await pg.locator('#rtForm [data-type] .ahm-more').isVisible()) {
    await pg.click('#rtForm [data-type] .ahm-more summary');
    const li = pg.locator('#rtForm [data-type] [data-menu] li:visible input').first(),
      code = await li.getAttribute('value');
    await li.check();
    eq(code, await value());
    eq(true, await pg.locator(`#rtForm [data-type] .ahm-pill[data-code="${code}"]`).isVisible(), 'the chosen type gets a place in the row');
    eq(false, await pg.locator('#rtForm [data-type] .ahm-more').evaluate((d) => d.open));
  }
});

/* global LANGS, languages */
scenario('ui-routes browser: the names of the form work as the shared classic list: markup, add, move up, delete, period', async (pg) => {
  await pg.click('#rtList li .rt-ht');
  await pg.click('#rtList li.rt-open [data-rtact="edit"]');
  await pg.waitForSelector('#rtNames .ahm-name');
  const shape = (sel) =>
    pg.evaluate((s) => {
      const el = s ? document.querySelector(s) : null;
      const root = el || document.createElement('div');
      if (!el) fields.nameList(root, languages, fields.readNames(document.querySelector('#rtNames')));
      return [...root.querySelectorAll('.ahm-name')].map((r) => ({
        lang: r.querySelector('.ahm-pills').dataset.value,
        name: r.querySelector('[data-value="name"]').value,
        pills: [...r.querySelectorAll('.ahm-pill')].map((b) => [b.dataset.code, b.textContent.trim(), b.title]),
        buttons: [...r.querySelectorAll('button[data-act]')].map((b) => [b.dataset.act, b.textContent.trim(), b.title]),
        period: r.querySelector('[data-period]').textContent.replace(/\s+/g, ' ').trim(),
      }));
    }, sel);
  eq(await shape(null), await shape('#rtNames'));
  const names = () => pg.$$eval('#rtNames .ahm-name [data-value="name"]', (all) => all.map((i) => i.value));
  const count = (await names()).length;
  await pg.click('#rtForm [data-rtact="addname"]');
  await pg.locator('#rtNames .ahm-name [data-value="name"]').last().fill('Second name');
  eq(count + 1, (await names()).length);
  await pg.locator('#rtNames .ahm-name').last().locator('[data-act="up"]').click();
  eq('Second name', (await names())[count - 1]);
  const row = pg.locator('#rtNames .ahm-name').nth(count - 1);
  await row.locator('[data-act="period"]').click();
  eq('Done', (await row.locator('[data-act="period"]').textContent()).trim());
  eq(true, await row.locator('[data-period-body]').isVisible());
  await row.locator('[data-act="period"]').click();
  eq('Set', (await row.locator('[data-act="period"]').textContent()).trim());
  eq(false, await row.locator('[data-act="del"]').isVisible(), 'the first name cannot be removed');
  await pg.locator('#rtNames .ahm-name').last().locator('[data-act="del"]').click();
  eq(count, (await names()).length);
  eq('Second name', (await names())[count - 1]);
});

/* global Event */
scenario('ui-routes browser: the date fields of the form behave as the shared classic date field, step by step', async (pg) => {
  await pg.click('#rtList li .rt-ht');
  await pg.click('#rtList li.rt-open [data-rtact="edit"]');
  await pg.waitForSelector('#rtForm [data-from] .ahm-date');
  await pg.evaluate(() => {
    // a classic field with the same start, next to the one of the form
    const now = document.querySelector('#rtForm [data-from] .ahm-date'),
      box = document.createElement('div');
    box.id = 'classicDate';
    box.append(fields.date(fields.dateRead(now)));
    document.querySelector('#rtForm [data-from]').after(box);
  });
  const state = (sel) =>
    pg.evaluate((s) => {
      const el = document.querySelector(s);
      let read;
      try {
        read = fields.dateRead(el, 'Began');
      } catch (e) {
        read = e.message;
      }
      return {
        data: [el.dataset.mode, el.dataset.fmt],
        modes: [...el.querySelectorAll('[data-modes] input')].map((i) => [i.value, i.checked, i.getAttribute('aria-label')]),
        menu: [...el.querySelectorAll('[data-menu] li')].map((li) => li.textContent.trim() + (li.querySelector('.menu-active') ? ' *' : '')),
        fields: [...el.querySelectorAll('[data-body] input[data-f], [data-body] select')].map((i) => [i.dataset.f, i.hidden, i.hidden ? '' : i.value]),
        era: [...el.querySelectorAll('[data-era]')].map((i) => i.checked),
        text: [el.querySelector('summary').textContent.trim(), el.querySelector('[data-bind="preview"]').textContent, el.querySelector('[data-bind="preview"]').classList.contains('text-error')],
        labels: [...el.querySelectorAll('.ahm-date-g .ahm-hint:not([hidden])')].map((x) => x.textContent),
        read,
      };
    }, sel);
  const both = async (what, act) => {
    const out = [];
    for (const sel of ['#classicDate .ahm-date', '#rtForm [data-from] .ahm-date']) {
      await act(pg.locator(sel), sel);
      out.push(await state(sel));
    }
    eq(out[0], out[1], what);
  };
  await both('at the start', async () => {});
  await both('exact', (d) => d.locator('[data-modes] input[value="exact"]').check());
  await both('a year', (d) => d.locator('input[data-f="y"]').first().fill('1200'));
  await both('BCE', (d) => d.locator('[data-era="BCE"]').first().check());
  await both('another format', async (d) => {
    await d.locator('summary').click();
    await d.locator('[data-menu] [data-fmt="ymd"]').click();
  });
  await both('a month and a day', async (d) => {
    await d.locator('select[data-f="mname"], input[data-f="m"]').locator('visible=true').first().evaluate((i) => ((i.value = '3'), i.dispatchEvent(new Event('change', { bubbles: true }))));
    await d.locator('input[data-f="d"]').first().fill('45');
  });
  await both('a day that is right', (d) => d.locator('input[data-f="d"]').first().fill('5'));
  await both('a range', (d) => d.locator('[data-modes] input[value="range"]').check());
  await both('the end of the range', (d) => d.locator('input[data-f="y"]').nth(1).fill('100'));
  await both('unknown again', (d) => d.locator('[data-modes] input[value="none"]').check());
});
