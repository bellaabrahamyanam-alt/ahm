// Tests of the sidebar domain (DOMAINS.md; owner: sidebar). Placeholder, comments only, so that the file exists
// (tests/js/domains.test.js requires every registered file to exist). `sidebar-tdd: task 007` fills it
// (tasks/007-sidebar-fixes.md); tasks 012 and 014 add to it.

// TEMPORARY CI PROBE: repeat failures as GitHub annotations (readable through the API when the log is not)
{
  const log = console.log;
  let more = 0;
  console.log = (...a) => {
    const s = a.join(' ');
    if (/^\s*FAIL |^FAILED|\d+ passed, [1-9]\d* failed/.test(s)) more = 3;
    if (more > 0) {
      more--;
      process.stdout.write('::error::' + s.replace(/\x1b\[[0-9;]*m/g, '').replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 900) + '\n');
    }
    log(...a);
  };
}
const { test, ok, eq, J } = require('./lib/harness');
const { load, UI_STANDINS } = require('./lib/ctx');

// ---- types dictionary (INTERFACES.md I-8) ----
const TYPES_DICT = [
  { code: 'city', geometry: 'point', names: [{ lang: 'en', name: 'City' }, { lang: 'ru', name: 'Город' }], color: '#b3261e', style: { symbol: 'circle', size: 10 } },
  { code: 'iron-mine', geometry: 'point', names: [{ lang: 'ru', name: 'Рудник' }, { lang: 'hy', name: 'Հանք' }], color: '#a0522d', style: { symbol: 'pickaxe', size: 9 } },
  { code: 'odd', geometry: 'point', names: [{ lang: 'en', name: 'Odd' }], color: 'red', style: { symbol: 'no-such-symbol', size: 99 } },
  { code: 'border', geometry: 'line', names: [{ lang: 'en', name: 'Border' }], color: '#000000', style: {} },
];

test('types: the place form offers the point types of the dictionary, sorted by name, keeps an unknown current type', () => {
  const p = load(['config.js', 'data.js', 'placeform.js']);
  p.X('types = __0', TYPES_DICT);
  const codes = (cur) => J(p.X(`pfTypes("${cur}", "en").map((t) => t.code)`));
  const list = codes('iron-mine');
  ok(list.includes('iron-mine') && !list.includes('border'), 'point types only');
  ok(list.indexOf('city') < list.indexOf('odd'), 'sorted by name');
  ok(codes('gone').includes('gone'), 'a type not in the dictionary stays');
});

test('types: svgToPath joins the shapes of an SVG file into one path and takes the box from the viewBox', () => {
  const p = load(['config.js', 'data.js', 'placeform.js']);
  const r = (svg) => J(p.X('svgToPath(__0)', svg));
  eq({ path: 'M256 10L500 500H10z', box: 512 }, r('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M256 10L500 500H10z"/></svg>'));
  eq({ path: 'M2 3H12V9H2Z', box: 24 }, r('<svg width="24" height="24"><rect x="2" y="3" width="10" height="6"/></svg>'), 'rectangle');
  eq('M2 5A3 3 0 1 0 8 5A3 3 0 1 0 2 5Z', r('<svg viewBox="0 0 24 24"><circle cx="5" cy="5" r="3"/></svg>').path, 'circle');
  eq('M0 0L10 0L5 8Z', r("<svg><polygon points='0,0 10,0 5,8'/></svg>").path, 'polygon');
  eq('M0 0L1 1 M5 5L6 6', r('<svg><path d="M0 0L1 1"/><path fill="red" d="M5 5L6 6"/></svg>').path, 'paths joined');
  eq({ path: '', box: 24 }, r('<svg><text>hi</text><image href="x.png"/></svg>'), 'nothing drawable');
  eq(24, r('<svg viewBox="0 0 3000 3000"><path d="M0 0L1 1"/></svg>').box, 'a box outside 8..2048 becomes 24');
});

test('types: svgToPath refuses an SVG it would draw wrong (viewBox not starting at 0 0, any transform) and says why', () => {
  const p = load(['config.js', 'data.js', 'placeform.js']);
  const r = (svg) => J(p.X('svgToPath(__0)', svg));
  eq({ path: '', box: 24, why: 'origin' }, r('<svg viewBox="-12 -12 24 24"><path d="M0 0L5 5"/></svg>'));
  eq('origin', r('<svg viewBox="0 3 24 24"><path d="M0 0L5 5"/></svg>').why);
  eq({ path: '', box: 24, why: 'transform' }, r('<svg viewBox="0 0 24 24"><g transform="scale(2)"><path d="M0 0L5 5"/></g></svg>'));
  eq('transform', r('<svg viewBox="0 0 24 24"><path transform="translate(1 1)" d="M0 0L5 5"/></svg>').why);
});

test('types: a type name is written by administrators, so it never reaches HTML without esc()', () => {
  const fs = require('fs'),
    path = require('path'),
    dir = path.join(__dirname, '..', '..', 'app', 'js', 'sidebar');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, i) => {
      // inside a template it must be esc(typeLabel(...)); routes.js puts one into a dropdown key that it escapes when it makes the <option>
      const raw = line.replace(/\$\{esc\(typeLabel\(/g, '').includes('${typeLabel(');
      ok(!raw || f === 'routes.js', `${f}:${i + 1} prints typeLabel without esc()`);
    });
  }
});

// ---- T-040: the time bar ----
function timePage() {
  const p = load(['state.js', 'config.js', 'dates.js', 'data.js', 'layer-rules.js', 'shapes.js', 'timebar.js'], UI_STANDINS);
  const y = (n) => ({ fmt: 'y', ts: String(n).padStart(4, '0') + '-01-01T00:00:00Z', mode: 'exact', ts_to: null });
  p.X('places = __0; shapes = []', [{ id: 'a', date_from: y(100), date_to: y(300) }, { id: 'b', date_from: y(500), date_to: null }]);
  p.time = () => J(p.X("JSON.parse(JSON.stringify(AHM.state.get('time')))"));
  return p;
}

test('time bar: "Moment" starts in the middle of the data span, "Off" switches back and stops play', () => {
  const p = timePage();
  eq(null, p.time().at);
  p.X('tbOpen()');
  eq('0300-07-03T00:00:00Z', p.time().at); // the middle of 0100-01-01 .. 0500-12-31
  p.X('tbPlay(true)');
  eq(true, p.time().playing);
  p.X('tbOff()');
  eq({ at: null, playing: false, speed: 10, undated: true }, p.time());
});

test('time bar: a step of play moves the moment by the speed and stops at the latest date', () => {
  const p = timePage();
  p.X("AHM.state.patch('time', { at: '0100-01-01T00:00:00Z', speed: 10 })");
  p.X('tbTick(1000)');
  ok(p.time().at.startsWith('0110-'), 'ten years later: ' + p.time().at);
  p.X("AHM.state.patch('time', { at: '0500-01-01T00:00:00Z', playing: true, speed: 500 })");
  p.X('tbTick(1000)');
  eq(false, p.time().playing, 'at the end play stops');
  ok(p.time().at.startsWith('0500-12-31') || p.time().at.startsWith('0501-01-01'), 'and the moment stays at the end: ' + p.time().at);
  p.X('tbOff()');
});

test('time bar: every change of the moment refreshes the lists and the map (update)', () => {
  const p = timePage();
  p.calls.length = 0;
  p.X("AHM.state.patch('time', { at: '0200-01-01T00:00:00Z' })");
  ok(p.calls.includes('update'), 'update() ran');
  p.X('tbOff()');
});

// ---- foundation F1: design tokens and daisyUI theme (tasks/foundation.md) ----
{
  const fs = require('fs');
  const path = require('path');
  const { ROOT } = require('./lib/ctx');
  const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
  const HTML = read('app', 'index.html');
  const BASE = read('app', 'css', 'base.css');
  const THEME = BASE.slice(BASE.indexOf('daisyUI theme "paper-and-pencil"'));

  test('foundation F1: daisyUI comes from the CDN with an exact version, before our own css block', () => {
    const m = HTML.match(/href="(https:\/\/cdn\.jsdelivr\.net\/npm\/daisyui@\d+\.\d+\.\d+\/daisyui\.css)"/);
    ok(m, 'index.html links daisyui.css with an exact version');
    ok(HTML.indexOf(m[1]) < HTML.indexOf('<!-- ahm:css -->'), 'the CDN link is outside the bundled css block and comes before it');
  });

  test('foundation F1: the theme is applied; colours.css never exists', () => {
    ok(/<html [^>]*data-theme="paper-and-pencil"/.test(HTML), 'html has data-theme="paper-and-pencil"');
    ok(!HTML.includes('colours.css'), 'index.html does not mention colours.css');
    ok(!fs.existsSync(path.join(ROOT, 'app', 'css', 'colours.css')), 'app/css/colours.css does not exist');
  });

  test('foundation F1: the theme block defines no colour of its own and every token it uses exists in base.css', () => {
    ok(/:root\[data-theme='paper-and-pencil'\]/.test(THEME), 'one theme selector');
    ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(/.test(THEME.replace(/\/\*[\s\S]*?\*\//g, '')), 'no literal colour');
    const used = [...new Set([...THEME.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))];
    const defined = new Set([...BASE.slice(0, BASE.indexOf('daisyUI theme "paper-and-pencil"')).matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]));
    const missing = used.filter((t) => !defined.has(t));
    eq([], missing, 'tokens used in the theme block but not defined in base.css');
  });

  test('foundation F1: the theme block sets every daisyUI colour and radius variable', () => {
    const need = ['base-100', 'base-200', 'base-300', 'base-content', 'primary', 'primary-content', 'secondary', 'secondary-content', 'accent', 'accent-content', 'neutral', 'neutral-content', 'info', 'info-content', 'success', 'success-content', 'warning', 'warning-content', 'error', 'error-content']
      .map((n) => '--color-' + n)
      .concat(['--radius-selector', '--radius-field', '--radius-box', '--size-selector', '--size-field', '--border', '--depth', '--noise']);
    eq([], need.filter((v) => !new RegExp(v + '\\s*:').test(THEME)), 'daisyUI variables missing from the theme block');
  });
}

// ---- foundation F2: app shell (tasks/foundation.md) ----
{
  const fs = require('fs');
  const path = require('path');
  const { ROOT } = require('./lib/ctx');
  const HTML2 = fs.readFileSync(path.join(ROOT, 'app', 'index.html'), 'utf8');
  const LAYOUT = fs.readFileSync(path.join(ROOT, 'app', 'js', 'sidebar', 'layout.js'), 'utf8');
  test('foundation F2: the shell has the brand header and six tabs, each an icon over a label, in the prototype order', () => {
    ok(/<header class="ahm-head">[\s\S]*<h1>Armenian Highlands<\/h1>/.test(HTML2), 'brand header with the title');
    const tabs = [...HTML2.matchAll(/<button type="button" role="tab" data-tab="(\w+)"[^>]*><svg[^>]*aria-hidden="true">[\s\S]*?<\/svg><span>([^<]+)<\/span><\/button>/g)];
    eq(['explore:Explore', 'shapes:Borders', 'routes:Routes', 'rivers:Rivers', 'layers:Layers', 'more:More'], tabs.map((m) => m[1] + ':' + m[2]), 'tabs');
  });
  test('foundation F2: a click on the icon or the label of a tab opens the tab (closest, not target)', () => {
    ok(/e\.target\.closest\("\[data-tab\]"\)/.test(LAYOUT), 'the tab click handler uses closest("[data-tab]")');
  });
}

// ---- foundation F5: Period / Moment footer (tasks/foundation.md) ----
{
  const y = (n) => ({ fmt: 'y', ts: (n < 0 ? '-' + String(1 - n - 1).padStart(6, '0') : String(n).padStart(4, '0')) + '-01-01T00:00:00Z', mode: 'exact', ts_to: null });
  const hp = () => load(['config.js', 'dates.js', 'data.js', 'components.js'], UI_STANDINS);
  test('foundation F5: the histogram counts dated objects per step; an open end runs to the edge; undated objects are not counted', () => {
    const p = hp();
    const items = [{ date_from: y(100), date_to: y(200) }, { date_from: y(300), date_to: null }, { date_from: null, date_to: null }];
    const bins = p.X('(() => { const h = __0, lo = isoToSec("0100-01-01T00:00:00Z"), hi = isoToSec("0400-01-01T00:00:00Z"); return uiHistogram(h, lo, hi, 3); })()', items);
    eq([1, 1, 1], bins, 'A covers steps 1 and 2 (year 200 included), B starts in step 3, the undated one is nowhere');
  });
  test('foundation F5: an empty list or an empty range gives all zeros', () => {
    const p = hp();
    eq([0, 0], p.X('uiHistogram([], 0, 100, 2)'));
    eq([0, 0], p.X('uiHistogram([{ date_from: null, date_to: null }], 100, 100, 2)'));
  });
}

// ---- foundation v2: pillFit (pure) ----
test('foundation v2: pillFit shows all pills when they fit, no "+N"', () => {
  const p = load(['fields.js'], UI_STANDINS);
  eq({ shown: [0, 1, 2], more: 0 }, J(p.X('pillFit([40, 40, 40], 200, 30, 1)')));
});
test('foundation v2: pillFit leaves room for "+N" and keeps the selected pill visible by replacing the last one', () => {
  const p = load(['fields.js'], UI_STANDINS);
  eq({ shown: [0, 1, 2], more: 3 }, J(p.X('pillFit([40, 40, 40, 40, 40, 40], 190, 30, 0)')));
  eq({ shown: [0, 1, 5], more: 3 }, J(p.X('pillFit([40, 40, 40, 40, 40, 40], 190, 30, 5)')));
  eq({ shown: [0, 1, 2], more: 3 }, J(p.X('pillFit([40, 40, 40, 40, 40, 40], 200, 30, 2)')), 'a selected pill already shown changes nothing');
  eq({ shown: [0, 1, 3], more: 3 }, J(p.X('pillFit([40, 40, 40, 40, 40, 40], 200, 30, 3)')), 'the selected pill takes the place of the last one that fits');
});

// ---- one component, one look: the same control must not be styled differently in each tab ----
test('one look: every "Add note" button is the Explore one, "Add to a layer" has one class, date blocks are not restyled per tab', () => {
  const fs = require('fs'), path = require('path');
  const html = fs.readFileSync(path.join(__dirname, '../../app/index.html'), 'utf8');
  const notes = html.match(/<button[^>]*data-(?:ex|shact|rtact|lyact)="addnote"[^>]*>/g) || [];
  ok(notes.length >= 4, 'the four "Add note" buttons exist: ' + notes.length);
  for (const b of notes) ok(/class="ex-btn ex-primary"/.test(b), 'an Add note button uses the Explore look: ' + b.slice(0, 80));
  ok(/<summary class="ahm-addly-btn">/.test(html), 'the "Add to a layer" button has its own class, not daisyUI colour classes that tab CSS can override');
  const css = ['explore', 'borders', 'shapes', 'routes', 'layers'].filter((f) => fs.existsSync(path.join(__dirname, `../../app/css/${f}.css`))).map((f) => fs.readFileSync(path.join(__dirname, `../../app/css/${f}.css`), 'utf8')).join('\n');
  ok(!/\.ahm-period\s+\.btn/.test(css), 'no rule restyles the buttons of the date block through the name period');
});

test('one look: every search input is the shared search field (searchfield.js), none is written by hand', () => {
  const fs = require('fs'), path = require('path');
  const html = fs.readFileSync(path.join(__dirname, '../../app/index.html'), 'utf8');
  const inputs = html.match(/<input[^>]*type="search"[^>]*>/g) || [];
  eq(1, inputs.length, 'only the template of the shared field has a search input: ' + inputs.length);
  ok(/<template id="t-ex-searchfield">/.test(html), 'the template of the shared field exists');
  ok(!/class="[^"]*\b(rt-search|ly-q|rv-search|bd-search)\b/.test(html), 'no tab has its own search box class');
});

/* global window */ // the page's window, used inside the functions that run in the browser

// =====================================================================================================================
// Black-box journeys of the sidebar. These tests know the sidebar only as a user (or a screen reader) does:
//   - they find things by role and accessible name ("button Add note", "searchbox Search layers", "tab Borders") or by visible text;
//   - they never call a function of the page, never read a CSS class, an id or a data- attribute;
//   - they check the result in what is shown and in what is SAVED (the data files of the dev server), which is the public contract.
// So the whole sidebar (templates, classes, script split, state handling) can be rewritten and these must stay green. When one of them
// fails after a refactoring, something a user can see or something that is stored has changed: that is a finding, not test noise.
// =====================================================================================================================
const bb = (() => {
  const fs = require('fs');
  const path = require('path');
  const { start } = require('./lib/devserver');
  const ROOT = path.join(__dirname, '..', '..');
  const ui = fs.readFileSync(path.join(__dirname, 'ui-layers.test.js'), 'utf8');
  const STUB = new Function('return `' + ui.slice(ui.indexOf('const STUB = `') + 14, ui.indexOf('`;', ui.indexOf('const STUB = `'))).replace(/\\/g, '\\\\') + '`')();
  const pwOf = () => {
    try {
      return require('playwright');
    } catch (e) {
      return null;
    }
  };
  const daisy = () => [process.env.AHM_DAISYUI_CSS, path.join(ROOT, 'app', 'node_modules', 'daisyui', 'daisyui.css')].filter(Boolean).find((f) => fs.existsSync(f));

  /** the page as the forum gives it to a visitor who may not edit: only AHM_BACKEND (the documented contract of the page controller) */
  const GUEST_BACKEND = {
    canEdit: false, loggedIn: false, loginUrl: '/login', canOverlay: false, canLanguage: false, canTypeAdmin: false, canLayerAdmin: false,
    places: 'data/places.geojson', notesIndex: 'data/notes/index.json', note: 'data/notes/{place}/{id}.md', save: '/api/save',
    languages: 'data/languages.json', languageSave: '/api/languages', types: 'data/types.json', typeSave: '/api/types', typeDelete: '/api/types/delete',
    layers: 'data/layers.json', layerNotesIndex: 'data/layer-notes/index.json', categories: 'data/categories.json', layerSave: '/api/layer',
    layerDelete: '/api/layer/delete', categorySave: '/api/categories', sources: 'data/sources.json', sourceSave: '/api/sources',
    shapes: 'data/shapes.geojson', shapeSave: '/api/shape', shapeDelete: '/api/shape/delete', overlays: 'data/overlays.json',
    overlayImage: 'data/overlays/{id}', overlaySave: '/api/overlay', overlayUpload: '/api/overlay/upload/{id}', overlayDelete: '/api/overlay/delete',
    features: [],
  };

  /** runs fn(pg, S) on a fresh dev server and a fresh page; opts: {viewport, guest} */
  function scenario(name, opts, fn) {
    test(name, async () => {
      const pw = pwOf();
      if (process.env.AHM_NO_BROWSER || !pw) return console.log('    (browser tests skipped)');
      const S = await start();
      let browser;
      try {
        browser = await pw.chromium.launch();
      } catch (e) {
        await S.stop();
        return console.log('    (Chromium not available: skipped)');
      }
      const pg = await browser.newPage({ viewport: opts.viewport || { width: 1280, height: 900 } });
      pg.setDefaultTimeout(7000);
      const errs = [];
      pg.on('pageerror', (e) => errs.push('pageerror ' + e.message));
      pg.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push('console ' + m.text()));
      await pg.route('**/maplibre-gl*.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '/* stand-in */' }));
      await pg.route((u) => !u.toString().startsWith(S.base) && !/maplibre-gl/.test(u.toString()), (r) => r.abort());
      const dz = daisy();
      if (dz) await pg.route('**/daisyui@*/daisyui.css', (r) => r.fulfill({ contentType: 'text/css', path: dz }));
      await pg.addInitScript(STUB);
      if (opts.guest) await pg.addInitScript((b) => (window.AHM_BACKEND = b), GUEST_BACKEND);
      try {
        await pg.goto(S.base + '/');
        await pg.getByRole('tablist', { name: 'Sections' }).waitFor();
        await pg.getByText(/^\d+ places?$/).waitFor();
        await fn(pg, S);
        eq([], errs, 'page errors');
      } finally {
        await browser.close();
        await S.stop();
      }
    });
  }

  const side = (pg) => pg.getByRole('complementary');
  /** waits (polling, up to 6 s) until fn() is truthy; a UI reacts a moment after the input, a test must not guess how long */
  const until = async (fn, what) => {
    const end = Date.now() + 6000;
    let v;
    while (Date.now() < end) {
      v = await fn();
      if (v) return v;
      await new Promise((r) => setTimeout(r, 60));
    }
    throw new Error('timed out waiting for: ' + what);
  };
  /** the number of places shown: "10 places", or "3 of 10 places" while a search or a filter is on */
  const count = async (pg) => Number((await pg.getByText(/^\d+( of \d+)? places?$/).innerText()).match(/\d+/)[0]);
  const rows = (pg) => side(pg).getByRole('listitem');
  const tab = (pg, name) => pg.getByRole('tab', { name, exact: true });
  const goTo = async (pg, name) => {
    await tab(pg, name).click();
    eq('true', await tab(pg, name).getAttribute('aria-selected'), name + ' is the selected section');
  };
  const english = (f) => (f.properties.names.find((n) => n.lang === 'en') || f.properties.names[0]).name;
  const places = (S) => S.data('places.geojson').features;
  const openPlace = async (pg, name) => {
    await rows(pg).filter({ hasText: name }).first().click();
    await pg.getByRole('button', { name: 'Edit place' }).or(pg.getByRole('button', { name: 'Show on map' })).first().waitFor();
  };
  return { scenario, side, until, count, rows, tab, goTo, english, places, openPlace, GUEST_BACKEND };
})();

bb.scenario('sidebar (black box): the six sections are tabs; each shows its own content and nothing of the others', {}, async (pg) => {
  const SECTIONS = {
    Explore: () => pg.getByRole('searchbox', { name: /Search places/ }),
    Borders: () => pg.getByRole('button', { name: 'Add border' }),
    Routes: () => pg.getByRole('button', { name: 'Add route' }),
    Rivers: () => pg.getByRole('button', { name: 'Add river' }),
    Layers: () => pg.getByRole('button', { name: 'Add layer' }),
    More: () => pg.getByText('Languages', { exact: true }),
  };
  eq(Object.keys(SECTIONS), await pg.getByRole('tablist', { name: 'Sections' }).getByRole('tab').allInnerTexts(), 'the six sections, in this order');
  for (const name of Object.keys(SECTIONS)) {
    await bb.goTo(pg, name);
    await SECTIONS[name]().waitFor({ state: 'visible' });
    for (const other of Object.keys(SECTIONS)) {
      if (other === name) continue;
      eq(false, await SECTIONS[other]().isVisible(), `${name} is open: the content of ${other} is not shown`);
      eq('false', await bb.tab(pg, other).getAttribute('aria-selected'), `${other} is not selected`);
    }
  }
});

bb.scenario('sidebar (black box): Explore search finds a place by name and by a word of its note; Clear brings every place back', {}, async (pg, S) => {
  const all = await bb.count(pg);
  eq(bb.places(S).length, all, 'the count is the number of stored places');
  eq(all, await bb.rows(pg).count(), 'one row per place');
  const box = pg.getByRole('searchbox', { name: /Search places/ });

  const f = bb.places(S)[0];
  const name = bb.english(f);
  await box.fill(name.toUpperCase()); // case does not matter
  await bb.until(async () => (await bb.count(pg)) < all, 'the list narrows');
  ok((await bb.rows(pg).filter({ hasText: name }).count()) >= 1, 'the place is in the result');
  ok((await bb.count(pg)) < all, 'and the others are not');

  // a word that only occurs in the text of a note (the visitor does not know the place, only what the note says)
  const note = S.data('notes/index.json').notes.find((n) => n.text);
  const word = note.text.split(/[^\p{L}]+/u).sort((a, b) => b.length - a.length)[0];
  const owner = bb.places(S).find((p) => p.properties.id === note.place);
  await box.fill(word);
  await bb.rows(pg).filter({ hasText: bb.english(owner) }).first().waitFor();
  ok(true, `searching "${word}" (a word of a note) finds ${bb.english(owner)}`);

  await box.fill('zzzz-no-such-thing');
  await bb.until(async () => (await bb.count(pg)) === 0, 'nothing found');
  await pg.getByText(/No places match/).first().waitFor();
  eq(0, await pg.getByRole('list').getByRole('button', { expanded: true }).count(), 'nothing found: no place to open');

  await pg.getByRole('button', { name: 'Clear' }).click();
  await bb.until(async () => (await bb.count(pg)) === all, 'every place is back');
  eq('', await box.inputValue(), 'the box is empty');
  eq(all, await bb.rows(pg).count(), 'every place is back');
  await box.fill('zzzz-no-such-thing');
  await pg.getByRole('button', { name: 'Reset filters' }).click();
  await bb.until(async () => (await bb.count(pg)) === all, 'Reset filters on the empty result brings every place back');
});

bb.scenario('sidebar (black box): a place opens on click and shows its names and notes; only one place is open at a time; it closes again', {}, async (pg, S) => {
  const withNotes = S.data('notes/index.json').notes;
  const first = bb.places(S).find((p) => withNotes.some((n) => n.place === p.properties.id));
  const second = bb.places(S).find((p) => p.properties.id !== first.properties.id && bb.english(p) !== bb.english(first));
  const nameOf = bb.english;
  const header = (n) => pg.getByRole('button', { name: new RegExp('^' + nameOf({ properties: { names: [{ name: n }] } }).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });

  await bb.openPlace(pg, nameOf(first));
  eq('true', await header(nameOf(first)).first().getAttribute('aria-expanded'), 'the place is open');
  for (const n of withNotes.filter((n) => n.place === first.properties.id)) {
    await pg.getByRole('heading', { name: n.title }).first().waitFor();
  }
  ok(true, 'its notes are shown by title');
  for (const nm of first.properties.names) await pg.getByText(nm.name, { exact: true }).first().waitFor();
  ok(true, 'and its names, in every language');

  const openOnes = () => pg.getByRole('list').getByRole('button', { expanded: true });
  await bb.openPlace(pg, nameOf(second));
  await bb.until(async () => (await openOnes().count()) === 1, 'exactly one place is open');
  ok(await header(nameOf(second)).first().isVisible(), 'and it is the one clicked last');
  eq(0, await header(nameOf(first)).count(), 'the first one has closed (only an open place has a header button)');

  await openOnes().first().click();
  await bb.until(async () => (await openOnes().count()) === 0, 'a second click closes the place');
});

bb.scenario('sidebar (black box): the period slider narrows the places; "Reset the period" brings them back and switches itself off', {}, async (pg) => {
  const all = await bb.count(pg);
  const reset = pg.getByRole('button', { name: /^Reset the period/ });
  eq(true, await reset.isDisabled(), 'no period chosen: nothing to reset');
  const from = pg.getByRole('slider', { name: 'Period from' });
  await from.focus();
  for (let i = 0; i < 4; i++) await from.press('PageUp');
  await bb.until(async () => (await bb.count(pg)) < all, 'a later start leaves out the earlier places');
  eq(false, await reset.isDisabled(), 'a period is chosen: it can be reset');
  const some = await bb.count(pg);
  const to = pg.getByRole('slider', { name: 'Period to' });
  await to.focus();
  await to.press('Home');
  await bb.until(async () => (await bb.count(pg)) < some, 'an earlier end leaves out more');
  await reset.click();
  await bb.until(async () => (await bb.count(pg)) === all, 'every place is back');
  eq(true, await reset.isDisabled(), 'and there is nothing to reset any more');
});

bb.scenario('sidebar (black box): a type filter keeps only that type, counts match what is stored, "Clear all" undoes it', {}, async (pg, S) => {
  const all = await bb.count(pg);
  const types = S.data('types.json');
  const list = Array.isArray(types) ? types : types.types;
  const code = bb.places(S)[0].properties.type;
  const name = list.find((t) => t.code === code).names.find((n) => n.lang === 'en').name;
  const n = bb.places(S).filter((p) => p.properties.type === code).length;
  await pg.getByRole('button', { name: 'Filters', exact: true }).click();
  const chip = pg.getByRole('button', { name: `${name} ${n}`, exact: true });
  await chip.click();
  await bb.until(async () => (await bb.count(pg)) === n, `only the ${n} places of the type "${name}"`);
  eq('true', await chip.getAttribute('aria-pressed'), 'the chip is pressed');
  await pg.getByRole('button', { name: 'Clear all' }).click();
  await bb.until(async () => (await bb.count(pg)) === all, 'Clear all brings every place back');
  eq('false', await chip.getAttribute('aria-pressed'), 'the chip is released');
});

bb.scenario('sidebar (black box): add a note to a place: Cancel stores nothing, Save shows it and stores it; then edit it', {}, async (pg, S) => {
  const owner = bb.places(S)[0];
  const stored = () => S.data('notes/index.json').notes.filter((n) => n.place === owner.properties.id);
  const before = stored().length;
  await bb.openPlace(pg, bb.english(owner));

  await pg.getByRole('button', { name: 'Add note' }).click();
  await pg.getByRole('textbox', { name: 'Note title' }).fill('Never saved');
  await pg.getByRole('button', { name: 'Cancel' }).click();
  eq(0, await pg.getByRole('heading', { name: 'Never saved' }).count(), 'a cancelled note is not shown');
  eq(before, stored().length, 'and not stored');

  await pg.getByRole('button', { name: 'Add note' }).click();
  await pg.getByRole('textbox', { name: 'Note title' }).fill('A black-box note');
  await pg.getByRole('textbox', { name: 'Note text' }).fill('Written by a user, found by a user.');
  await pg.getByRole('button', { name: 'Save' }).click();
  await pg.getByRole('heading', { name: 'A black-box note' }).waitFor();
  await bb.until(() => stored().length === before + 1, 'the note is saved');
  const saved = stored().find((n) => n.title === 'A black-box note');
  eq('Written by a user, found by a user.', saved.text, 'its text is stored as typed');
  ok(saved.lang && saved.id, 'with a language and an id');

  // the next button "Edit note" after the heading in the page is the one of that note
  const editOf = (title) => pg.getByRole('heading', { name: title }).locator('xpath=following::button[@title="Edit note" or @aria-label="Edit note"][1]');
  await editOf('A black-box note').click();
  const title = pg.getByRole('textbox', { name: 'Note title' });
  eq('A black-box note', await title.inputValue(), 'the form opens with the stored title');
  await title.fill('A renamed note');
  await pg.getByRole('button', { name: 'Save' }).click();
  await pg.getByRole('heading', { name: 'A renamed note' }).waitFor();
  await bb.until(() => stored().some((n) => n.title === 'A renamed note'), 'the new title is stored');
  eq(before + 1, stored().length, 'an edit changes the note, it does not add one');
  eq(saved.id, stored().find((n) => n.title === 'A renamed note').id, 'the same note (same id)');
  eq(0, await pg.getByRole('heading', { name: 'A black-box note' }).count(), 'the old title is gone from the screen');

  // the user can find it again by what it says
  await pg.getByRole('searchbox', { name: /Search places/ }).fill('found by a user');
  await bb.until(async () => (await bb.count(pg)) === 1, 'the search finds the place by the new note');
});

bb.scenario('sidebar (black box): Layers: Cancel adds nothing, Save adds a layer that is listed and stored; the show / hide choice is one of three', {}, async (pg, S) => {
  await bb.goTo(pg, 'Layers');
  const n0 = S.data('layers.json').layers.length;
  await pg.getByText(new RegExp(`^${n0} layers?$`)).waitFor();

  await pg.getByRole('button', { name: 'Add layer' }).click();
  await pg.getByRole('textbox', { name: 'Name' }).fill('Not saved');
  await pg.getByRole('button', { name: 'Cancel' }).click();
  await pg.getByText(new RegExp(`^${n0} layers?$`)).waitFor();
  eq(n0, S.data('layers.json').layers.length, 'Cancel: nothing stored');

  await pg.getByRole('button', { name: 'Add layer' }).click();
  await pg.getByRole('textbox', { name: 'Name' }).fill('Silk Road campaigns');
  await pg.getByRole('button', { name: 'Save' }).click();
  await pg.getByText(new RegExp(`^${n0 + 1} layers?$`)).waitFor();
  await pg.getByRole('button', { name: /^Silk Road campaigns/ }).waitFor();
  await bb.until(() => S.data('layers.json').layers.length === n0 + 1, 'stored');
  const l = S.data('layers.json').layers.find((x) => x.names.some((n) => n.name === 'Silk Road campaigns'));
  ok(l && l.id, 'with an id');
  eq('en', l.names[0].lang, 'in the language that was selected');

  await pg.getByRole('searchbox', { name: /Search layers/ }).fill('silk');
  await pg.getByText(/^1 of \d+ layers?$|^1 layer$/).waitFor();
  eq(0, await pg.getByRole('button', { name: /^Urartian fortresses/ }).count(), 'the search leaves the other layer out');

  const group = pg.getByRole('radiogroup', { name: 'Show this layer on the map' });
  await bb.until(async () => (await group.count()) === 1, 'one layer left, with its choice');
  const [show, only, hide] = [group.getByRole('radio', { name: 'Show on the map', exact: true }), group.getByRole('radio', { name: /^Only/ }), group.getByRole('radio', { name: /^Hide/ })];
  eq(true, await show.isChecked(), 'shown by default');
  await hide.check({ force: true }); // the radio is drawn as a segmented button: its input is not itself visible
  eq([false, false, true], [await show.isChecked(), await only.isChecked(), await hide.isChecked()], 'Hide: exactly one of the three');
  await only.check({ force: true });
  eq([false, true, false], [await show.isChecked(), await only.isChecked(), await hide.isChecked()], 'Only: exactly one of the three');
});

bb.scenario('sidebar (black box): Borders: the list, its search and its count; the show / hide choice of one border', {}, async (pg, S) => {
  await bb.goTo(pg, 'Borders');
  const shapes = S.data('shapes.geojson').features;
  const total = shapes.length;
  await pg.getByText(`${total} of ${total} borders`).waitFor();
  const name = shapes[0].properties.names[0].name;
  await pg.getByRole('searchbox', { name: 'Search borders…' }).fill(name.slice(0, 7));
  await pg.getByText(new RegExp(`^1 of ${total} borders$`)).waitFor();
  await pg.getByRole('button', { name: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).waitFor();
  eq(1, await pg.getByRole('radiogroup', { name: 'Show on the map' }).count(), 'one border left, with its choice');
  const hide = pg.getByRole('radio', { name: /^Hide/ });
  const show = pg.getByRole('radio', { name: 'Show on the map', exact: true });
  await hide.check({ force: true }); // drawn as a segmented button: the input itself is not visible
  eq(true, await hide.isChecked());
  eq(false, await show.isChecked(), 'hidden is not shown');
  await show.check({ force: true });
  eq(false, await hide.isChecked(), 'shown again');
  await pg.getByRole('searchbox', { name: 'Search borders…' }).fill('zzzz');
  await pg.getByText(new RegExp(`^0 of ${total} borders$`)).waitFor();
  ok(true, 'a search without a result says 0');
});

bb.scenario('sidebar (black box): a visitor who may not edit can read everything and sees no way to change anything', { guest: true }, async (pg, S) => {
  const owner = bb.places(S).find((p) => S.data('notes/index.json').notes.some((n) => n.place === p.properties.id));
  await bb.openPlace(pg, bb.english(owner));
  const note = S.data('notes/index.json').notes.find((n) => n.place === owner.properties.id);
  await pg.getByRole('heading', { name: note.title }).waitFor();
  ok(true, 'the notes can be read');
  await pg.getByRole('button', { name: 'Show on map' }).waitFor();
  const CHANGE = ['Edit place', 'Add note', 'Edit note', 'Delete note', 'Take this place out of the layer', 'Start a route here'];
  for (const b of CHANGE) eq(0, await pg.getByRole('button', { name: b }).count(), `no "${b}" for a visitor`);
  eq(0, await pg.getByText('Add to a layer', { exact: true }).count(), 'no "Add to a layer" for a visitor');
  for (const [tabName, add] of [['Borders', 'Add border'], ['Routes', 'Add route'], ['Rivers', 'Add river'], ['Layers', 'Add layer']]) {
    await bb.goTo(pg, tabName);
    eq(0, await pg.getByRole('button', { name: add }).count(), `${tabName}: no "${add}" for a visitor`);
  }
  await bb.goTo(pg, 'Layers');
  await pg.getByRole('button', { name: /^Urartian fortresses/ }).waitFor();
  ok(true, 'but the layers can be looked at');
});

bb.scenario('sidebar (black box): the panel can be hidden and shown again; the "Resize panel" separator changes its width and the width is kept after a reload', { viewport: { width: 1280, height: 800 } }, async (pg) => {
  const width = async () => Math.round((await bb.side(pg).boundingBox()).width);
  const w0 = await width();
  const sep = pg.getByRole('separator', { name: 'Resize panel' });
  await sep.focus();
  await sep.press('ArrowRight');
  eq(w0 + 20, await width(), 'one arrow key widens the panel by 20 px');
  await sep.press('ArrowLeft');
  await sep.press('ArrowLeft');
  eq(w0 - 20, await width(), 'and the other way');
  await sep.press('ArrowRight');
  await sep.press('ArrowRight');
  await pg.reload();
  await pg.getByRole('tablist', { name: 'Sections' }).waitFor();
  eq(w0 + 20, await width(), 'the width is kept after a reload');
  await pg.getByRole('separator', { name: 'Resize panel' }).dblclick();
  eq(w0, await width(), 'a double click gives the default width back');

  await pg.getByRole('button', { name: 'Hide panel' }).first().click();
  await bb.until(async () => !(await pg.getByRole('tablist', { name: 'Sections' }).isVisible()), 'the panel is hidden');
  const open = pg.getByRole('button', { name: /Show panel|Open panel|Show the panel/ });
  await open.first().click();
  await pg.getByRole('tablist', { name: 'Sections' }).waitFor({ state: 'visible' });
  ok(true, 'and it comes back');
});
