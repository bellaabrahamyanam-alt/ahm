/* global Event, location, rtCur, rtStyle, shapeById, AHM, AHM_CONFIG, CSS, HTMLButtonElement, UI_SWATCHES, dateToTs, document, isRoute, label, lySet, places, rtClose, rtFail, rtFinishDraw, rtNative, rtOpen, rtRenderList, rtRenderView, rtRoad, rtStartDraw, rts, sh, shapes, tab, update, window */ // page globals, used inside pg.evaluate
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

test('ui-routes: routes.js and core/routes.js build no markup from strings; the regions have no inline style or handler; no <section> in a template; the css is scoped', () => {
  for (const f of ['app/js/sidebar/routes.js', 'app/js/core/routes.js']) ok(!markupFromStrings(read(f)), f);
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

// ---- pinned before shapes.js and routes.js shared their look-save and delete code (refactor/simplify-sidebar): they pass on the code before and after ----
scenario('ui-routes browser: look saves fill the range first, a failed save puts the old look back with the error, the direction redraws the list, Delete closes the card and clears the address and reloads the layers', async (pg) => {
  await pg.locator('#rtList [data-sid="va"] .rt-name').click();
  const wait = () => pg.waitForTimeout(250);
  // a change event alone (no input event) fills the range: only rtStyle does it, before the answer of the server
  const fill = await pg.evaluate(async () => {
    const r = document.querySelector('#rtOp'),
      before = r.style.getPropertyValue('--mr-fill');
    r.value = '0.4';
    r.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((x) => setTimeout(x, 200));
    return { before, after: r.style.getPropertyValue('--mr-fill'), want: ((r.value - r.min) / (r.max - r.min)) * 100 + '%', opacity: rtCur().opacity };
  });
  ok(fill.before !== fill.want, 'the range did not have the new fill yet: ' + JSON.stringify(fill));
  eq({ after: fill.want, opacity: 0.4 }, { after: fill.after, opacity: fill.opacity }, 'the fill follows the value and the shape has it');
  const change = (v, okay) =>
    pg.evaluate(
      async ([v, okay]) => {
        const get = window.fetch;
        if (!okay) window.fetch = async (u, o) => (o && o.method === 'POST' ? { ok: false, status: 500, json: async () => ({ error: 'boom' }) } : get(u, o));
        const r = document.querySelector('#rtOp');
        r.value = v;
        r.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((x) => setTimeout(x, 250));
        window.fetch = get;
        const e = document.querySelector('#rtErr');
        return { shape: rtCur().opacity, field: document.querySelector('#rtOp').value, err: e.textContent, shown: !e.parentElement.hidden };
      },
      [v, okay],
    );
  eq({ shape: 0.4, field: '0.4', err: 'Save failed: boom', shown: true }, await change('0.9', false), 'the old look is back in the shape and in the field, the message is shown');
  eq({ shape: 0.9, field: '0.9', err: '', shown: false }, await change('0.9', true), 'a good save keeps the value and hides the message');
  // a route that is changed to one way shows it in its row once the card is closed, and back
  await pg.evaluate(() => rtClose());
  const dir = (twoway) =>
    pg.evaluate(async (t) => {
      window.__posts.length = 0;
      await rtStyle(shapeById('va'), { twoway: t });
      return [document.querySelector('#rtList [data-sid="va"] .rt-row').innerText.includes('one way'), window.__posts[0].body.twoway];
    }, twoway);
  eq([false, true], await dir(true), 'both ways: no "one way" in the row, the save carries it');
  eq([true, false], await dir(false), 'one way: the list is drawn again with "one way", the save carries it');
  // delete
  await pg.locator('#rtList [data-sid="va"] .rt-name').click();
  eq('#route-va', await pg.evaluate(() => location.hash), 'the open card is in the address');
  await pg.evaluate(() => {
    window.__lr = 0;
    const o = window.lyReload;
    window.lyReload = async (...a) => (window.__lr++, o(...a));
  });
  await pg.click('#rtList li.rt-open [data-rtact="delete"]');
  await answer(pg, 'Delete');
  await pg.waitForFunction(() => window.__lr === 1);
  await wait();
  eq({ open: null, hash: '', lr: 1 }, await pg.evaluate(() => ({ open: rts.open, hash: location.hash, lr: window.__lr })), 'Delete closes the card, clears the address and reloads the layers');
});
