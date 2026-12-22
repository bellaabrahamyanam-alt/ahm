/* global blankPlace, lyOpt, lyReload, lyShapeSection, mrShapeImg, pfLayerRows, SHAPE_TYPES, shIconSrc, AHM_CONFIG, closeDetail, cur, document, getComputedStyle, languages, layerNotes, layers, lyById, lyFail, lyLoaded, lyMembers, lyOpen, lyRender, lyRenderState, lySet, lyStartEdit, lyState, notes, openDlg, places, run, searchOptions, shapes, tab, update, window */ // page globals, used inside pg.evaluate
// Layers tab (tasks/layers.md): the rule test runs in node; the screens run in a real browser (Chromium via Playwright, MapLibre stubbed),
// the same pattern as ui-more.test.js. Data is put into the page with lySet(), so the tests do not depend on the sample layers of the dev server.
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- rule: no markup built from strings in the rendering code of this tab ----
test('ui-layers: layers.js builds no markup outside the marked legacy block; the regions have no inline style or handler; no <section> in a template', () => {
  const src = read('app/js/sidebar/layers.js'),
    a = src.indexOf('// ahm:legacy-start'),
    b = src.indexOf('// ahm:legacy-end');
  ok(a > 0 && b > a, 'the legacy block (helpers other tabs still call) is marked');
  const mine = src.slice(0, a) + src.slice(b);
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment/.test(mine), 'no markup from strings');
  ok(!/\besc\(/.test(mine), 'no esc()');
  ok(!/<[a-z][^>]*>/i.test(mine.replace(/\/\/.*$/gm, '').replace(/`[^`]*`/g, (m) => (/<[a-z]/i.test(m) ? '<!>' : m)).replace(/'[^'\n]*'/g, '')), 'no tag in a script string');
  const html = read('app/index.html'),
    region = (n) => html.slice(html.indexOf(`<!-- ahm:region ${n} -->`), html.indexOf(`<!-- /ahm:region ${n} -->`)),
    own = region('tab-layers') + region('tpl-layers');
  ok(!/\sstyle="/.test(own) && !/\son[a-z]+="/.test(own), 'no inline style, no inline handler');
  ok(!/<section/.test(region('tpl-layers')), 'a template never holds a <section> (tab() hides every section of the panel)');
  const css = read('app/css/layers.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const loose = css.split('\n').filter((l) => /^[^\s}@]/.test(l) && !/^#side\b/.test(l));
  ok(loose.length === 0, 'every rule of layers.css starts with #side: ' + loose.slice(0, 2).join(' | '));
  for (const id of ['t-ly-card', 't-ly-desc', 't-ly-prow', 't-ly-pick', 't-ly-chip', 't-ly-form', 't-ly-descrow', 't-sw']) ok(html.includes(`<template id="${id}">`), id + ' exists');
});

test('ui-layers: dev server: layer_note_delete archives ONE note, updates the index, refuses an unknown or malformed note', async () => {
  const s = await start();
  try {
    await fetch(s.base + '/data/places.geojson');
    const L0 = s.data('layers.json').layers[0].id,
      note = (title) => ({ layer_note: { layer_id: L0, note: { lang: 'en', title, text: 'x' } } }),
      a = (await s.post('/api/layer/save', note('first'))).json.id,
      b = (await s.post('/api/layer/save', note('second'))).json.id,
      dir = path.join(s.root, 'data', 'layer-notes', L0),
      arch = path.join(s.root, 'dev', 'archive');
    ok(fs.existsSync(path.join(dir, a + '.md')) && fs.existsSync(path.join(dir, b + '.md')), 'two notes stored');
    const r = await s.post('/api/layer/save', { layer_note_delete: { layer_id: L0, id: a } });
    eq(200, r.status, JSON.stringify(r.json));
    ok(!fs.existsSync(path.join(dir, a + '.md')) && fs.existsSync(path.join(dir, b + '.md')), 'only the chosen note is gone');
    ok(fs.readdirSync(arch).some((f) => f.startsWith(`layer-note-${L0}-${a}-`)), 'a copy is in the archive');
    const idx = s.data('layer-notes/index.json').notes;
    ok(!idx.some((n) => n.id === a) && idx.some((n) => n.id === b), 'the index follows');
    for (const bad of [{ layer_id: L0, id: a }, { layer_id: L0, id: '../x' }, { layer_id: 'nope', id: b }, { layer_id: L0 }]) {
      const x = await s.post('/api/layer/save', { layer_note_delete: bad });
      ok(x.status === 400 && /unknown note/.test(x.json.error || ''), JSON.stringify(bad) + ' -> ' + x.status + ' ' + JSON.stringify(x.json));
    }
  } finally {
    await s.stop();
  }
});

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
      if (raw) {
        await pg.evaluate(() => tab('layers'));
        await fn(pg, S);
        eq([], errs, 'page errors');
        return;
      }
      await pg.evaluate(() => {
        document.querySelector('aside').style.width = '400px';
        AHM_CONFIG.canEdit = true;
        AHM_CONFIG.canLayerAdmin = true;
        // every POST is recorded and answered; reads go to the dev server as usual
        window.__posts = [];
        const get = window.fetch.bind(window);
        window.fetch = async (url, o) => {
          if (o && o.method === 'POST') {
            window.__posts.push({ url: String(url), body: JSON.parse(o.body) });
            return { ok: true, json: async () => ({ ok: true, id: 'NEW' }) };
          }
          return get(url, o);
        };
        // lyReload() would fetch the dev server's own layers and replace the three below: after a save it only redraws
        window.lyReload = async () => {
          lyRender();
          update();
        };
        // three layers like frame s085: one with seven places and two borders, one hidden, one with a category
        const m = (ids, sh) => [...ids.map((p) => ({ place: p })), ...sh.map((s) => ({ shape: s }))];
        const L = (id, name, category, color, members) => ({ id, names: [{ lang: 'en', name }], descriptions: [], category, color, date_from: null, date_to: null, members });
        const pid = places.slice(0, 8).map((p) => p.id),
          sid = shapes.slice(0, 2).map((s) => s.id);
        const big = L('A', 'Campaign of Tigranes II', 'c2', '#2c6291', m(pid.slice(0, 7), sid));
        big.descriptions = [{ lang: 'en', text: 'Tigranes the Great’s campaigns into Syria and Cappadocia, 83–69 BCE.' }];
        lySet(
          [L('B', 'Urartian fortresses', 'c1', '#b3261e', m(pid.slice(0, 3), sid.slice(0, 1))), big, L('C', 'Artaxiad capitals', 'c1', '#587535', m(pid.slice(3, 7), []))],
          [{ id: 'n1', layer: 'A', lang: 'en', title: 'Sources', date: null, text: 'Plutarch, Lucullus 21–29.' }],
          [{ id: 'c1', names: [{ lang: 'en', name: 'State or kingdom' }] }, { id: 'c2', names: [{ lang: 'en', name: 'Military campaign' }] }]
        );
        tab('layers');
      });
      await fn(pg, S);
      eq([], errs, 'page errors');
    } finally {
      await browser.close();
      await S.stop();
    }
  });
}
const E = (pg, f, ...a) => pg.evaluate(f, ...a);
const card = (id) => `#lyList li[data-lid="${id}"]`;
const overflow = (pg) =>
  E(pg, () => {
    const box = document.querySelector('#tab-layers').getBoundingClientRect();
    return [...document.querySelectorAll('#tab-layers *')].filter((e) => e.offsetParent && !e.closest('.ahm-pin') && !e.classList.contains('ahm-native') && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > box.right + 1).map((e) => e.id || e.className).slice(0, 5);
  });

scenario('ui-layers: list (s085): three cards sorted by name, colour edge, category in capitals, counts, one join per card, Add layer pinned; nothing sticks out of 400 px', async (pg) => {
  eq(3, await pg.locator('#lyList > li').count());
  eq(['Artaxiad capitals', 'Campaign of Tigranes II', 'Urartian fortresses'], await pg.locator('#lyList .ly-name').allInnerTexts());
  eq('3 layers', (await pg.locator('#lyCountLine').innerText()).trim());
  ok(/places?/.test(await pg.locator(card('B') + ' .ly-meta').innerText()) && /1 border/.test(await pg.locator(card('B') + ' .ly-meta').innerText()), 'meta: places and borders');
  eq('STATE OR KINGDOM', (await pg.locator(card('B') + ' .ly-catname').innerText()).toUpperCase());
  ok(await E(pg, () => document.querySelector('#lyList li[data-lid="B"]').style.getPropertyValue('--ly-c') === '#b3261e'), 'the colour edge comes from the layer colour');
  eq(3, await pg.locator(card('B') + ' .ahm-tri input[type=radio]').count(), 'show, only, hide');
  eq('show', await pg.locator(card('B') + ' .ahm-tri input:checked').getAttribute('value'));
  ok(await pg.locator('#lyNew').isVisible(), 'Add layer is shown to an editor');
  eq([], await overflow(pg), 'no element sticks out of the 400 px panel');
});

scenario('ui-layers: show / only / hide: the three-state join changes the filters, the look follows, a hidden layer is greyed, the Explore chip appears', async (pg) => {
  await pg.click(card('B') + ' .ahm-tri label:nth-child(2)');
  eq(['B'], await E(pg, () => [...lyState.only]));
  eq('only', await pg.locator(card('B') + ' .ahm-tri input:checked').getAttribute('value'));
  await pg.click(card('B') + ' .ahm-tri label:nth-child(3)');
  eq([[], ['B']], await E(pg, () => [[...lyState.only], [...lyState.hide]]), 'hide replaces only');
  eq('hide', await E(pg, () => document.querySelector('#lyList li[data-lid="B"]').dataset.state));
  ok(Number(await pg.locator(card('B') + ' .ly-title').evaluate((e) => getComputedStyle(e).opacity)) < 1, 'the hidden layer is greyed');
  eq(1, await pg.locator('#lyActive .ly-fchip').count(), 'the filter shows in Explore as one chip');
  ok(/not in/.test(await pg.locator('#lyActive .ly-fchip').innerText()));
  await pg.click(card('B') + ' .ahm-tri label:nth-child(1)');
  eq([[], []], await E(pg, () => [[...lyState.only], [...lyState.hide]]), 'show removes the filter');
  eq(0, await pg.locator('#lyActive .ly-fchip').count());
});

scenario('ui-layers: search (name and category name) and the category select filter the cards; "of N layers"', async (pg) => {
  await pg.fill('#lyQ', 'military');
  eq(['Campaign of Tigranes II'], await pg.locator('#lyList .ly-name').allInnerTexts(), 'the category name is searchable');
  eq('1 of 3 layers', (await pg.locator('#lyCountLine').innerText()).trim());
  await pg.fill('#lyQ', 'zzzz');
  eq(0, await pg.locator('#lyList > li').count());
  ok(await pg.locator('#lyEmpty').isVisible() && /No layers match/.test(await pg.locator('#lyEmpty').innerText()));
  await pg.fill('#lyQ', '');
  await pg.selectOption('#lyCat', 'c1');
  eq(2, await pg.locator('#lyList > li').count(), 'the category select');
});

scenario('ui-layers: card (s086): opens in place, three places then "+ 4 more", borders, notes, tools; a second click on the title closes it', async (pg) => {
  await pg.click(card('A') + ' .ly-title');
  eq(3, await pg.locator('#lyList > li').count(), 'the other cards stay: the open one unfolds in place, as in Borders');
  ok(await pg.locator(card('A') + ' [data-detail]').isVisible(), 'detail visible');
  eq(3, await pg.locator(card('A') + ' [data-places] > li').count());
  eq('+ 4 more', (await pg.locator(card('A') + ' [data-lyact=more]').innerText()).trim());
  await pg.click(card('A') + ' [data-lyact=more]');
  eq(7, await pg.locator(card('A') + ' [data-places] > li').count(), 'all seven');
  ok(/places · 7/i.test(await pg.locator(card('A') + ' [data-bind=placesCap]').innerText()), 'places caption');
  eq(2, await pg.locator(card('A') + ' [data-shapes] > li').count(), 'borders and routes');
  eq(0, await pg.locator(card('A') + ' [data-shapes] [data-lyact=leave]:visible').count(), 'no x on borders');
  ok(/Tigranes the Great/.test(await pg.locator(card('A') + ' .ly-descs').innerText()), 'description shown');
  eq(1, await pg.locator(card('A') + ' [data-notes] .ex-note').count(), 'the note is the Foundation note');
  eq('Sources', (await pg.locator(card('A') + ' [data-notes] h4').innerText()).trim());
  for (const a of ['editlayer', 'editplaces', 'fit', 'delete', 'addnote']) ok(await pg.locator(card('A') + ` [data-lyact=${a}]`).isVisible(), a + ' is there for an administrator');
  ok(await pg.locator(card('A') + ' [data-login]').isHidden(), 'no login line for an editor');
  eq([], await overflow(pg));
  // the old global rules of sidebar.css must not reach the card: li.on::before bar, li b accent colour
  const look = await E(pg, () => {
    const li = document.querySelector('#lyList li[data-lid="A"]'),
      name = li.querySelector('.ly-name');
    return { bar: getComputedStyle(li, '::before').content === '""' ? 'bar' : getComputedStyle(li, '::before').content, onClass: li.classList.contains('on'), nameColor: getComputedStyle(name).color, cardColor: getComputedStyle(li).color };
  });
  eq({ bar: 'bar', onClass: false }, { bar: look.bar, onClass: look.onClass }, 'the colour edge is the straight bar of the shared card look (no leaked li.on rule)');
  eq(look.cardColor, look.nameColor, 'the layer name is not drawn in the link colour');
  await pg.click(card('A') + ' .ly-title');
  eq(3, await pg.locator('#lyList > li').count(), 'the list is back');
  eq(null, await E(pg, () => lyState.open));
});

scenario('ui-layers: a place x takes it out of the layer; a place row opens the place', async (pg) => {
  await pg.click(card('A') + ' .ly-title');
  const first = await pg.locator(card('A') + ' [data-places] > li').first().getAttribute('data-pid');
  await pg.locator(card('A') + ' [data-places] > li').first().locator('[data-lyact=leave]').click();
  await pg.waitForTimeout(300);
  eq({ layer_members: { id: 'A', remove: [first] } }, (await E(pg, () => window.__posts)).pop().body);
  await pg.locator(card('A') + ' [data-places] > li').first().locator('.mr-lname').click();
  eq(true, await E(pg, () => !!cur), 'the place card is open');
});

scenario('ui-layers: choose places and borders (s087): +N / -N chips, find field, "Nothing matches.", Save places sends one request, Cancel changes nothing', async (pg) => {
  await pg.click(card('A') + ' .ly-title');
  await pg.click(card('A') + ' [data-lyact=editplaces]');
  ok(await pg.locator('#ly-pick-view').isVisible() && (await pg.locator('#ly-list-view').isHidden()), 'the pick view replaces the list');
  eq(true, await E(pg, () => lyState.editing === 'A'));
  const boxes = await pg.locator('#lyPick li').count();
  ok(boxes > 3, 'places listed: ' + boxes);
  eq('+0', (await pg.locator('#lyAdd').innerText()).trim());
  eq('−0', (await pg.locator('#lyRem').innerText()).trim());
  const ids = await E(pg, () => places.slice(0, 10).map((p) => p.id));
  await pg.locator(`#lyPick li[data-pid="${ids[8]}"] input`).check();
  await pg.locator(`#lyPick li[data-pid="${ids[9]}"] input`).check();
  await pg.locator(`#lyPick li[data-pid="${ids[0]}"] input`).uncheck();
  eq('+2', (await pg.locator('#lyAdd').innerText()).trim());
  eq('−1', (await pg.locator('#lyRem').innerText()).trim());
  await pg.fill('#lyPickQ', 'zzzzzz');
  ok(await pg.locator('#lyPickEmpty').isVisible() && /Nothing matches/.test(await pg.locator('#lyPickEmpty').innerText()));
  await pg.fill('#lyPickQ', '');
  eq([], await overflow(pg));
  await pg.click('[data-lyact=saveplaces]');
  await pg.waitForTimeout(400);
  const sent = (await E(pg, () => window.__posts)).filter((p) => p.body.layer_members);
  eq(1, sent.length, 'one request');
  eq({ id: 'A', add: [ids[8], ids[9]].sort(), remove: [ids[0]] }, { ...sent[0].body.layer_members, add: sent[0].body.layer_members.add.slice().sort() });
  eq(null, await E(pg, () => lyState.editing), 'choosing is over after saving');
  // Cancel changes nothing and sends nothing
  await E(pg, () => (window.__posts.length = 0));
  await pg.click(card('A') + ' [data-lyact=editplaces]').catch(() => E(pg, () => (lyOpen('A'), lyStartEdit())));
  await pg.click('[data-lyact=cancelplaces]');
  eq(0, (await E(pg, () => window.__posts)).length);
  ok(await pg.locator('#ly-list-view').isVisible());
});

scenario('ui-layers: form (s088): name is required (inline error, nothing sent), then names, a description per language, category, dates, colour are sent as before', async (pg) => {
  await pg.click('#lyNew');
  ok(await pg.locator('#ly-form-view').isVisible() && (await pg.locator('#ly-list-view').isHidden()));
  eq('Add layer', (await pg.locator('#ly-form-view .ahm-title').innerText()).trim());
  ok(await pg.locator('#lyFormBox [data-ferr]').isHidden(), 'no error yet');
  await pg.click('#lyFormBox [data-act=save]');
  ok(await pg.locator('#lyFormBox [data-ferr]').isVisible() && /Give the layer at least one name\./.test(await pg.locator('#lyFormBox [data-ferr]').innerText()));
  eq(0, (await E(pg, () => window.__posts)).length, 'nothing is sent without a name');
  await pg.fill('#lyFormBox [data-value=name]', 'Hammurabi campaigns');
  ok(await pg.locator('#lyFormBox [data-ferr]').isHidden(), 'typing a name clears the error');
  await pg.click('#lyFormBox [data-act=adddesc]');
  await pg.fill('#lyFormBox .ly-descrow textarea', 'Wars of Babylon.');
  await pg.selectOption('#lyFCat', 'c2');
  await pg.click('#lyFormBox [data-swatches] label >> nth=2');
  ok(await pg.locator('#lyUseColor').isChecked(), 'choosing a swatch ticks "use a colour"');
  eq([], await overflow(pg));
  await pg.click('#lyFormBox [data-act=save]');
  await pg.waitForTimeout(500);
  const sent = (await E(pg, () => window.__posts)).filter((p) => p.body.layer);
  eq(1, sent.length);
  const l = sent[0].body.layer;
  eq([{ lang: 'en', name: 'Hammurabi campaigns' }], l.names);
  eq([{ lang: 'en', text: 'Wars of Babylon.' }], l.descriptions);
  eq('c2', l.category);
  eq(null, l.date_from);
  eq(null, l.date_to);
  ok(/^#[0-9a-f]{6}$/i.test(l.color), 'colour ' + l.color);
  ok(await pg.locator('#ly-form-view').isHidden(), 'the form is closed after saving');
});

scenario('ui-layers: form edit: the layer fills the fields; Cancel closes without sending', async (pg) => {
  await pg.click(card('A') + ' .ly-title');
  await pg.click(card('A') + ' [data-lyact=editlayer]');
  eq('Edit layer', (await pg.locator('#ly-form-view .ahm-title').innerText()).trim());
  eq('Campaign of Tigranes II', await pg.locator('#lyFormBox [data-value=name]').inputValue());
  eq('Tigranes the Great’s campaigns into Syria and Cappadocia, 83–69 BCE.', await pg.locator('#lyFormBox .ly-descrow textarea').inputValue());
  eq('c2', await pg.locator('#lyFCat').inputValue());
  ok(await pg.locator('#lyUseColor').isChecked());
  eq('#2c6291', await pg.locator('#lyFormBox [data-swatches] input:checked').inputValue(), 'a stored colour is kept even when it is not one of the swatches');
  await pg.click('#lyFormBox [data-act=cancel]');
  ok(await pg.locator('#ly-form-view').isHidden() && (await pg.locator('#ly-list-view').isVisible()));
  eq(0, (await E(pg, () => window.__posts)).length);
});

scenario('ui-layers: delete (s069): the confirm modal with the layer name; Cancel sends nothing, Delete sends one request', async (pg) => {
  await pg.click(card('A') + ' .ly-title');
  await pg.click(card('A') + ' [data-lyact=delete]');
  ok(await pg.locator('.ahm-cbar').isVisible());
  ok(/Delete the layer “Campaign of Tigranes II”\?/.test(await pg.locator('.ahm-cbar b').innerText()));
  ok(/Its places and their notes stay on the map\. A copy is archived\./.test(await pg.locator('.ahm-cbar').innerText()));
  await pg.click('.ahm-cbar [data-cancel]');
  eq(0, (await E(pg, () => window.__posts)).length, 'Cancel sends nothing');
  await pg.click(card('A') + ' [data-lyact=delete]');
  await pg.click('.ahm-cbar [data-ok]');
  await pg.waitForTimeout(400);
  eq([{ id: 'A' }], (await E(pg, () => window.__posts)).map((p) => p.body));
});

scenario('ui-layers: visitor: no Add layer, no edit tools, the login line is shown, the three-state join still works', async (pg) => {
  await E(pg, () => {
    AHM_CONFIG.canEdit = false;
    AHM_CONFIG.canLayerAdmin = false;
    lyRender();
  });
  ok(await pg.locator('#ly-add').isHidden(), 'no Add layer');
  await pg.click(card('A') + ' .ly-title');
  for (const a of ['editlayer', 'editplaces', 'delete', 'addnote']) ok(await pg.locator(card('A') + ` [data-lyact=${a}]`).isHidden(), a + ' is hidden');
  ok(await pg.locator(card('A') + ' [data-lyact=fit]').isVisible(), 'Fit map stays');
  ok(await pg.locator(card('A') + ' [data-places] [data-lyact=leave]').first().isHidden(), 'no x on places');
  eq('Log in to change layers.', (await pg.locator(card('A') + ' [data-login]').innerText()).trim());
  await pg.click(card('A') + ' .ahm-tri label:nth-child(2)');
  eq(['A'], await E(pg, () => [...lyState.only]));
});

scenario('ui-layers: states: loading skeleton, load error with Retry, empty list', async (pg) => {
  await E(pg, () => {
    lyLoaded = false;
    lyRenderState();
  });
  eq(3, await pg.locator('#ly-list-view [data-state] .skeleton').count(), 'loading skeleton');
  await E(pg, () => lyFail(new Error('HTTP 500')));
  ok(/Could not load the layers \(HTTP 500\)\./.test(await pg.locator('#ly-list-view [data-state] .alert').innerText()));
  ok(await pg.locator('#ly-list-view [data-state] [data-retry]').isVisible(), 'Retry');
  await E(pg, () => lySet([], [], []));
  eq(0, await pg.locator('#ly-list-view [data-state] > *').count(), 'the state block is gone');
  ok(/No layers yet\./.test(await pg.locator('#lyEmpty').innerText()));
  eq('0 layers', (await pg.locator('#lyCountLine').innerText()).trim());
});

scenario('ui-layers: layer names and descriptions are text, never markup', async (pg) => {
  await E(pg, () => {
    const bad = { id: 'X', names: [{ lang: 'en', name: '<img src=x onerror=alert(1)>' }], descriptions: [{ lang: 'en', text: '<script>alert(1)</script>' }], category: null, color: null, date_from: null, date_to: null, members: [] };
    lySet([bad], [], []);
    lyOpen('X');
  });
  eq('<img src=x onerror=alert(1)>', (await pg.locator('#lyList .ly-name').innerText()).trim());
  eq(0, await pg.locator('#lyList img, #lyList script').count(), 'no element made from the text');
  ok(/<script>/.test(await pg.locator('#lyList .ly-descs').innerText()));
});

// The whole journey against the real dev server (no stubbed data, no stubbed POST): the replacement of the layers part of browser.test.js.
scenario('ui-layers: journey on the real server: Only / Hide change the search, chip removes the filter, create, choose places, note, place details, delete', async (pg) => {
  const lis = '#lyList > li[data-lid]';
  eq(1, await pg.locator(lis).count(), 'the sample layer is listed');
  ok((await pg.locator('#more-cat').count()) === 1 && (await pg.locator('#tab-layers #catList').count()) === 0, 'categories are in the More tab, not in Layers');
  const total = await E(pg, () => run(searchOptions()).length);
  await pg.click(lis + ' .ahm-tri label:nth-child(2)');
  eq(3, await E(pg, () => run(searchOptions()).length), 'Only: 3 places of ' + total);
  await pg.click(lis + ' .ahm-tri label:nth-child(3)');
  eq(total - 3, await E(pg, () => run(searchOptions()).length), 'Hide: NOT IN');
  await pg.click('[data-tab=explore]');
  await pg.click('#lyActive .ly-fchip');
  await pg.click('[data-tab=layers]');
  eq(total, await E(pg, () => run(searchOptions()).length), 'the chip removes the filter');
  await pg.fill('#lyQ', 'zzzz');
  eq(0, await pg.locator(lis).count());
  await pg.fill('#lyQ', 'urart');
  eq(1, await pg.locator(lis).count());
  await pg.fill('#lyQ', '');
  // create
  await pg.click('#lyNew');
  await pg.fill('#lyFormBox [data-value=name]', 'Hammurabi campaigns');
  await pg.click('#lyFormBox [data-act=adddesc]');
  await pg.fill('#lyFormBox .ly-descrow textarea', 'Wars of Babylon.');
  await pg.selectOption('#lyFCat', { label: 'Military campaign' });
  await pg.check('#lyUseColor');
  await pg.click('#lyFormBox [data-act=save]');
  await pg.waitForTimeout(800);
  eq(2, await E(pg, () => layers.length), 'layer created');
  ok(/Hammurabi/.test(await pg.locator('#lyList li[data-open]').innerText()), 'and opened');
  const id = await E(pg, () => lyState.open);
  // choose places
  await pg.click('#lyList li[data-open] [data-lyact=editplaces]');
  ok((await pg.locator('#lyPick li').count()) > 3, 'pick list shown');
  await pg.locator('#lyPick li').nth(0).locator('input').check();
  await pg.locator('#lyPick li').nth(1).locator('input').check();
  ok(/\+2/.test(await pg.locator('#lyAdd').innerText()), 'delta +2');
  await pg.click('[data-lyact=saveplaces]');
  await pg.waitForTimeout(800);
  eq(2, await E(pg, () => lyById(lyState.open).members.length), 'two members saved');
  // layer note (the inline note form of s046 / s067)
  await pg.click('#lyList li[data-open] [data-lyact=addnote]');
  await pg.fill('#lyList li[data-open] .ex-nf [data-f="title"]', 'Campaign of year 30');
  await pg.fill('#lyList li[data-open] .ex-nf [data-f="text"]', 'He took the city.');
  await pg.click('#lyList li[data-open] form:has(.ex-nf) [data-act="save"]');
  await pg.waitForTimeout(800);
  eq(1, await E(pg, () => layerNotes.length));
  ok(/Campaign of year 30/.test(await pg.locator('#lyList li[data-open] [data-notes]').innerText()), 'layer note saved and shown in the card');
  // the note is deleted (trash + the question under the note), the second one stays
  await pg.click('#lyList li[data-open] [data-notes] [data-nact=del]');
  await pg.click('#lyList li[data-open] [data-notes] .ex-ndel [data-ok]');
  await pg.waitForTimeout(800);
  eq(0, await E(pg, () => layerNotes.length), 'note deleted');
  ok(/no notes yet/i.test(await pg.locator('#lyList li[data-open]').innerText()), 'and the card says so');
  // a new place while the layer is open joins it; place details list the layer, x takes it out
  await E(pg, () => openDlg('place', { lon: 44.9, lat: 40.4, name: 'Newtown' }));
  eq(1, await pg.locator('#dLayersPlace input:checked').count(), 'the open layer is preselected');
  await pg.fill('#dNote [data-f="title"]', 'Newtown note');
  await pg.fill('#dNote [data-f="text"]', 'Tagged text.');
  await pg.click('#dSave');
  await pg.waitForTimeout(900);
  ok(await E(pg, () => { const p = places.find((p) => p.names.some((n) => n.name === 'Newtown')); return lyMembers[lyState.open].has(p.id) && notes.find((n) => n.place === p.id).layers.includes(lyState.open); }), 'joined the layer, note tagged');
  eq(1, await pg.locator('#list .ex-card .ex-chip [data-ex="golayer"]').count(), 'place details list the layer');
  await pg.click('#list .ex-card [data-ex="leave"]');
  await pg.waitForTimeout(800);
  ok((await E(pg, () => places.some((p) => p.names.some((n) => n.name === 'Newtown')))) && (await pg.locator('#detail .ly-chip').count()) === 0, 'removed from the layer, the place stays');
  // delete through the modal
  await E(pg, (i) => (closeDetail(), lyOpen(i)), id);
  await pg.click('#lyList li[data-open] [data-lyact=delete]');
  await pg.click('.ahm-cbar [data-ok]');
  await pg.waitForTimeout(800);
  eq(1, await E(pg, () => layers.length), 'layer deleted');
  ok(await E(pg, () => places.some((p) => p.names.some((n) => n.name === 'Newtown'))), 'the places stay');
}, true);

scenario('ui-layers: hover: the join and the rows react, the card itself keeps its colour, date-format menu rows are plain with a hover colour', async (pg) => {
  const hov = async (sel) => (await pg.hover(sel), pg.waitForTimeout(300)); // the colours fade for 0.12 s
  const bg = (sel) => pg.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const card0 = await bg(card('B'));
  await hov(card('B') + ' .ly-meta');
  eq('rgb(246, 248, 228)', await bg(card('B')), 'hovering a card gives it the hover colour every list item has (Explore, Borders, Routes, Layers)');
  ok(card0 !== 'rgb(246, 248, 228)', 'and it was another colour before');
  const j = card('B') + ' .ahm-tri label:nth-child(2)';
  const before = await bg(j);
  await hov(j);
  ok((await bg(j)) !== before, 'the hovered join button changes colour');
  await pg.click(card('A') + ' .ly-title');
  const row = card('A') + ' [data-places] > li >> nth=0';
  const r0 = await bg(row);
  await hov(card('A') + ' [data-places] > li:first-child .mr-lname');
  ok((await bg(row)) !== r0, 'the hovered place row changes colour');
  // the form: the date menu
  await pg.click(card('A') + ' [data-lyact=editlayer]');
  await pg.locator('#lyFormBox [data-from] input[value=exact]').check();
  await pg.click('#lyFormBox [data-from] .ahm-fmt > summary');
  const items = '#lyFormBox [data-from] .ahm-menu [data-fmt]';
  ok(await pg.locator(items).first().isVisible(), 'the menu is open');
  const idle = await pg.locator(items).nth(1).evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, line: getComputedStyle(e.closest('li')).borderBottomWidth }));
  eq('0px', idle.line, 'no line between the rows');
  eq('rgba(0, 0, 0, 0)', idle.bg, 'a menu row is not a grey button when idle');
  await hov(items + ' >> nth=1');
  ok((await bg(items + ' >> nth=1')) !== 'rgba(0, 0, 0, 0)', 'the hovered row has a hover colour');
});

scenario('ui-layers: a note of the layer (s086): pencil and red trash; Delete asks first, then sends layer_note_delete; Cancel sends nothing; a visitor has neither', async (pg) => {
  await pg.click(card('A') + ' .ly-title');
  const n = card('A') + ' [data-notes] .ex-note';
  eq(1, await pg.locator(n + ' [data-nact=edit]').count());
  ok(await pg.locator(n + ' [data-nact=del]').isVisible(), 'the trash icon is there');
  ok(/ex-danger/.test(await pg.locator(n + ' [data-nact=del]').getAttribute('class')), 'and red');
  await pg.click(n + ' [data-nact=del]');
  ok(/Delete the note “Sources”\?/.test(await pg.locator(n + ' .ex-ndel').innerText()), 'the question stands under the note');
  await pg.click(n + ' .ex-ndel [data-no]');
  eq(0, await pg.locator(n + ' .ex-ndel').count(), 'Cancel closes the question');
  eq(0, (await E(pg, () => window.__posts)).length, 'Cancel sends nothing');
  await pg.click(n + ' [data-nact=del]');
  await pg.click(n + ' .ex-ndel [data-ok]');
  await pg.waitForTimeout(400);
  eq([{ layer_note_delete: { layer_id: 'A', id: 'n1' } }], (await E(pg, () => window.__posts)).map((p) => p.body));
  await E(pg, () => { AHM_CONFIG.canEdit = false; lyRender(); });
  eq(0, await pg.locator(n + ' [data-nact=del]:visible, ' + n + ' [data-nact=edit]:visible').count(), 'a visitor sees no note tools');
});

scenario('ui-layers: form (s088): the date field is one row "Unknown | Exact" + format pill, then value + CE | BCE; the format menu is a grey panel with ticks; the colour block has a checkbox and ringed swatches', async (pg) => {
  await pg.click('#lyNew');
  const from = '#lyFormBox [data-from] ';
  await pg.locator(from + 'input[value=exact]').check();
  const box = (sel) => pg.locator(sel).first().boundingBox();
  const track = await box(from + '.ahm-modes'), pill = await box(from + '.ahm-fmt > summary'), val = await box(from + '.ahm-date-g input[data-f=y]'), era = await box(from + '.ahm-date-g .ahm-seg');
  ok(pill.y > track.y + track.height - 2, 'the shared date block: modes first, the format pill below: ' + track.y + ' / ' + pill.y);
  ok(val.y > pill.y + pill.height - 2, 'the value row is below');
  ok(Math.abs(val.y - era.y) < 12 && era.x > val.x + val.width - 2, 'the value and CE | BCE share a row');
  ok(val.width > 120, 'the value field takes the free width: ' + val.width);
  eq('999px', await pg.locator(from + '.ahm-fmt > summary').evaluate((e) => getComputedStyle(e).borderTopRightRadius.replace(/^[\d.]+px$/, '999px')), 'a pill, no frame');
  eq('0px', await pg.locator(from + '.ahm-fmt > summary').evaluate((e) => getComputedStyle(e).borderTopWidth));
  await pg.click(from + '.ahm-fmt > summary');
  const menu = from + '.ahm-menu';
  const mb = await box(menu), panel = await E(pg, () => document.querySelector('#tab-layers').getBoundingClientRect());
  ok(mb.x >= panel.left - 1 && mb.x + mb.width <= panel.right + 1, 'the menu stays inside the panel: ' + JSON.stringify(mb));
  eq(1, await pg.locator(menu + ' .menu-active').count());
  ok(await pg.locator(menu + ' .menu-active').evaluate((e) => getComputedStyle(e, '::after').content.includes('✓')), 'the chosen format has a tick');
  const row = menu + ' li > button >> nth=1';
  const parts = await pg.locator(row).evaluate((e) => ({ justify: getComputedStyle(e).justifyContent }));
  ok(/start/.test(parts.justify) && !/between/.test(parts.justify), 'the example follows the format, it is not pushed to the far right: ' + parts.justify);
  await pg.keyboard.press('Escape');
  // colour block
  const use = await box('#lyUseColor'), sw = await box('#lyFormBox .ahm-sw');
  if (daisy()) ok(use.width >= 20 && use.width <= 26, 'checkbox about 22 px: ' + use.width); // the size comes from daisyUI: without its CSS the browser draws a 13 px box
  ok(sw.width >= 20 && sw.height >= 20, 'the shared swatch of Routes, 22 px: ' + sw.width);
  eq(7, await pg.locator('#lyFormBox .ahm-sw:not(.ahm-pick)').count(), 'seven swatches');
  eq(1, await pg.locator('#lyFormBox .ahm-sw.ahm-pick').count(), 'and the custom colour circle of the style editor');
});

scenario('ui-layers: form: the "+N" language picker opens under its pill row, inside the panel', async (pg) => {
  await E(pg, () => {
    languages.push(...['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7'].map((c) => ({ code: c, name: 'Language ' + c, native: c })));
  });
  await pg.click('#lyNew');
  const more = '#lyFormBox .ahm-name .ahm-more';
  await pg.locator(more).first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {}); // the row is fitted by a ResizeObserver, after the form opens
  ok(await pg.locator(more).first().isVisible(), 'a +N button appears when the languages do not fit');
  await pg.click(more + ' > summary');
  const menu = more + ' .ahm-menu';
  ok(await pg.locator(menu).first().isVisible(), 'the list is open');
  const mb = await pg.locator(menu).first().boundingBox(), sb = await pg.locator(more + ' > summary').first().boundingBox(), panel = await E(pg, () => document.querySelector('#tab-layers').getBoundingClientRect());
  ok(mb.y >= sb.y + sb.height - 1, 'below the +N button: ' + mb.y + ' / ' + (sb.y + sb.height));
  ok(mb.x >= panel.left - 1 && mb.x + mb.width <= panel.right + 1, 'inside the panel: ' + JSON.stringify(mb));
  ok((await pg.locator(menu + ' li:visible').count()) >= 2, 'the hidden languages are listed');
  const rows = await E(pg, () => [...document.querySelectorAll('#lyFormBox .ahm-name .ahm-more [data-menu] li:not([hidden])')].map((l) => l.innerText.replace(/\s+/g, ' ').trim().toLowerCase()));
  ok(rows.length && rows.every((r) => /^x\d language x\d$/.test(r)), 'each row is the code and the language name: ' + JSON.stringify(rows));
});

scenario('ui-layers: form: CE | BCE changes; the Year menu closes on a second click, an outside click and Escape; choosing a format still works', async (pg) => {
  await pg.click('#lyNew');
  const from = '#lyFormBox [data-from] ';
  await pg.locator(from + 'input[value=exact]').check();
  await pg.fill(from + 'input[data-f=y]', '1200');
  await pg.locator(from + '[data-era=BCE]').click();
  ok(await pg.locator(from + '[data-era=BCE]').isChecked(), 'BCE is chosen');
  ok(!(await pg.locator(from + '[data-era=CE]').isChecked()), 'CE is not');
  ok((await pg.inputValue(from + 'input[data-f=y]')) === '1200', 'the typed year stays');
  await pg.locator(from + '[data-era=CE]').click();
  ok(await pg.locator(from + '[data-era=CE]').isChecked(), 'and back to CE');
  const sum = from + '.ahm-fmt > summary', open = () => E(pg, () => document.querySelector('#lyFormBox [data-from] .ahm-fmt').open);
  await pg.click(sum);
  ok(await open(), 'opens');
  await pg.click(sum);
  ok(!(await open()), 'a second click on the pill closes it');
  await pg.click(sum);
  await pg.click('#lyFormBox [data-ferr], #lyFormBox h3, #lyFormBox', { position: { x: 4, y: 4 } });
  ok(!(await open()), 'a click outside closes it');
  await pg.click(sum);
  await pg.keyboard.press('Escape');
  ok(!(await open()), 'Escape closes it');
  await pg.click(sum);
  await pg.locator(from + '.ahm-menu [data-fmt]').nth(1).click();
  ok(!(await open()), 'choosing a format closes it');
  ok((await E(pg, () => document.querySelector('#lyFormBox [data-from] .ahm-date').dataset.fmt)) !== 'y', 'and sets the format');
});

scenario('ui-layers: the helpers the forms and cards share: layer boxes, empty place, option, shape marker, "In layers" of a border', async (pg) => {
  const r = await E(pg, async () => {
    const out = {};
    // pfLayerRows: the layer boxes of the place form, the note form and the new-place dialog
    const rows = pfLayerRows([{ id: 'A', name: 'Alpha' }, { id: 'B', name: 'Beta' }], ['B']);
    out.rows = rows.map((x) => [x.querySelector('input').value, x.querySelector('input').checked, x.textContent.trim()]);
    // blankPlace: the form of a new place
    out.blank = blankPlace({ lat: 40.123456789, lon: 44.5, name: 'Newtown' });
    out.lang = document.querySelector('#lang').value || 'en';
    // lyOpt: an option of the category selects
    const o = lyOpt('c1', 'Wars');
    out.opt = [o.tagName, o.value, o.textContent];
    // mrShapeImg: the marker of a line or area type in the lists of More and Layers
    const code = Object.keys(SHAPE_TYPES)[0],
      img = mrShapeImg(code);
    out.img = [img.tagName, img.alt, img.src === shIconSrc(code), img.src.startsWith('data:image/png')];
    // lyShapeSection: layer A holds the border, B does not; joining and leaving are saved at once
    const posts = [];
    let fail = null,
      redraws = 0;
    window.fetch = async (url, init) => (posts.push({ url: String(url), body: JSON.parse(init.body) }), { ok: !fail, status: 500, json: async () => ({ error: 'nope' }) });
    window.lyReload = async () => {};
    const m = (shape) => (shape ? [{ shape }] : []);
    lySet([{ id: 'A', names: [{ lang: 'en', name: 'Alpha' }], descriptions: [], category: null, color: '#2c6291', date_from: null, date_to: null, members: m('sX') }, { id: 'B', names: [{ lang: 'en', name: 'Beta' }], descriptions: [], category: null, color: null, date_from: null, date_to: null, members: m() }], [], []);
    const sec = lyShapeSection({ id: 'sX' }, 'en', true, () => redraws++, (msg) => (fail = msg));
    out.label = sec.querySelector('[data-bind="label"]').textContent;
    out.chips = [...sec.querySelectorAll('[data-lychips] [data-lid]')].map((c) => c.dataset.lid);
    out.addable = [...sec.querySelectorAll('[data-addto] button[data-lid]')].map((b) => b.dataset.lid);
    sec.querySelector('[data-addto] button[data-lid="B"]').click();
    await new Promise((x) => setTimeout(x, 50));
    sec.querySelector('[data-lychips] [data-lid="A"] [data-ex="leave"]').click();
    await new Promise((x) => setTimeout(x, 50));
    out.posts = posts.map((x) => [x.url === AHM_CONFIG.url.layerSave, x.body]);
    out.redraws = redraws;
    window.fetch = async () => ({ ok: false, status: 500, json: async () => ({ error: 'nope' }) });
    sec.querySelector('[data-addto] button[data-lid="B"]').click();
    await new Promise((x) => setTimeout(x, 50));
    out.fail = [fail, redraws];
    return out;
  });
  eq([['A', false, 'Alpha'], ['B', true, 'Beta']], r.rows, 'one box per layer, the ticked one is checked');
  eq({ lat: '40.123457', lon: '44.500000', type: 'settlement', date_from: null, date_to: null, height_m: null, names: [{ lang: r.lang, name: 'Newtown' }] }, r.blank, 'an empty place at the picked point');
  eq(['OPTION', 'c1', 'Wars'], r.opt);
  eq(['IMG', '', true, true], r.img, 'the marker is the picture of shIconSrc');
  eq('In layers', r.label);
  eq(['A'], r.chips, 'the border is in A');
  eq(['B'], r.addable, 'and can join B');
  eq([[true, { layer_members: { id: 'B', add: ['sX'] } }], [true, { layer_members: { id: 'A', remove: ['sX'] } }]], r.posts, 'join and leave, one request each');
  eq(2, r.redraws, 'the card is redrawn after each');
  eq(['Save failed: nope', 2], r.fail, 'a failed save shows its message and does not redraw');
});
