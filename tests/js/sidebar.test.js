// Tests of the sidebar domain (DOMAINS.md; owner: sidebar). Placeholder, comments only, so that the file exists
// (tests/js/domains.test.js requires every registered file to exist). `sidebar-tdd: task 007` fills it
// (tasks/007-sidebar-fixes.md); tasks 012 and 014 add to it.

const { test, ok, eq, J } = require('./lib/harness');
const { load, UI_STANDINS } = require('./lib/ctx');

const exLogic = (name) => import('../../app/js/sidebar/tabs/explore/logic/' + name + '.mjs');

// ---- types dictionary (INTERFACES.md I-8) ----
const TYPES_DICT = [
  { code: 'city', geometry: 'point', names: [{ lang: 'en', name: 'City' }, { lang: 'ru', name: 'Город' }], color: '#b3261e', style: { symbol: 'circle', size: 10 } },
  { code: 'iron-mine', geometry: 'point', names: [{ lang: 'ru', name: 'Рудник' }, { lang: 'hy', name: 'Հանք' }], color: '#a0522d', style: { symbol: 'pickaxe', size: 9 } },
  { code: 'odd', geometry: 'point', names: [{ lang: 'en', name: 'Odd' }], color: 'red', style: { symbol: 'no-such-symbol', size: 99 } },
  { code: 'border', geometry: 'line', names: [{ lang: 'en', name: 'Border' }], color: '#000000', style: {} },
];

test('types: the place form offers the point types of the dictionary, sorted by name, keeps an unknown current type', async () => {
  const { pointTypes } = await exLogic('form');
  const p = load(['config.js', 'data.js']);
  p.X('types = __0', TYPES_DICT);
  const codes = (cur) => pointTypes(TYPES_DICT, cur, (code) => p.X('typeLabel(__0, "en")', code)).map((t) => t.code);
  const list = codes('iron-mine');
  ok(list.includes('iron-mine') && !list.includes('border'), 'point types only');
  ok(list.indexOf('city') < list.indexOf('odd'), 'sorted by name');
  ok(codes('gone').includes('gone'), 'a type not in the dictionary stays');
});

test('types: svgToPath joins the shapes of an SVG file into one path and takes the box from the viewBox', async () => {
  const { svgToPath } = await exLogic('svg');
  const r = (svg) => J(svgToPath(svg));
  eq({ path: 'M256 10L500 500H10z', box: 512 }, r('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M256 10L500 500H10z"/></svg>'));
  eq({ path: 'M2 3H12V9H2Z', box: 24 }, r('<svg width="24" height="24"><rect x="2" y="3" width="10" height="6"/></svg>'), 'rectangle');
  eq('M2 5A3 3 0 1 0 8 5A3 3 0 1 0 2 5Z', r('<svg viewBox="0 0 24 24"><circle cx="5" cy="5" r="3"/></svg>').path, 'circle');
  eq('M0 0L10 0L5 8Z', r("<svg><polygon points='0,0 10,0 5,8'/></svg>").path, 'polygon');
  eq('M0 0L1 1 M5 5L6 6', r('<svg><path d="M0 0L1 1"/><path fill="red" d="M5 5L6 6"/></svg>').path, 'paths joined');
  eq({ path: '', box: 24 }, r('<svg><text>hi</text><image href="x.png"/></svg>'), 'nothing drawable');
  eq(24, r('<svg viewBox="0 0 3000 3000"><path d="M0 0L1 1"/></svg>').box, 'a box outside 8..2048 becomes 24');
});

test('types: svgToPath refuses an SVG it would draw wrong (viewBox not starting at 0 0, any transform) and says why', async () => {
  const { svgToPath } = await exLogic('svg');
  const r = (svg) => J(svgToPath(svg));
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
async function timePage() {
  const { createMoment } = await import('../../app/js/sidebar/moment/commands.js');
  const p = load(['state.js', 'config.js', 'dates.js', 'data.js', 'layer-rules.js', 'shapes.js'], UI_STANDINS);
  const y = (n) => ({ fmt: 'y', ts: String(n).padStart(4, '0') + '-01-01T00:00:00Z', mode: 'exact', ts_to: null });
  p.X('places = __0; shapes = []', [{ id: 'a', date_from: y(100), date_to: y(300) }, { id: 'b', date_from: y(500), date_to: null }]);
  p.time = () => J(p.X("JSON.parse(JSON.stringify(AHM.state.get('time')))"));
  p.patch = (part) => p.X("AHM.state.patch('time', __0)", part);
  p.moment = createMoment({
    time: p.time,
    patch: p.patch,
    span: () => p.X('timeSpan([...places, ...shapes])'),
    iso: (sec) => p.X('secToIso(__0)', sec),
    sec: (iso) => p.X('isoToSec(__0)', iso),
    advance: (...a) => p.X('timeAdvance(__0, __1, __2, __3)', ...a),
    later: () => 0, // the steps of play are called by the test itself
    cancel: () => {},
  });
  return p;
}

test('time bar: "Moment" starts in the middle of the data span, "Off" switches back and stops play', async () => {
  const p = await timePage();
  eq(null, p.time().at);
  p.moment.open();
  eq('0300-07-03T00:00:00Z', p.time().at); // the middle of 0100-01-01 .. 0500-12-31
  p.moment.play(true);
  eq(true, p.time().playing);
  p.moment.off();
  eq({ at: null, playing: false, speed: 10, undated: true }, p.time());
});

test('time bar: a step of play moves the moment by the speed and stops at the latest date', async () => {
  const p = await timePage();
  p.patch({ at: '0100-01-01T00:00:00Z', speed: 10 });
  p.moment.tick(1000);
  ok(p.time().at.startsWith('0110-'), 'ten years later: ' + p.time().at);
  p.patch({ at: '0500-01-01T00:00:00Z', playing: true, speed: 500 });
  p.moment.tick(1000);
  eq(false, p.time().playing, 'at the end play stops');
  ok(p.time().at.startsWith('0500-12-31') || p.time().at.startsWith('0501-01-01'), 'and the moment stays at the end: ' + p.time().at);
  p.moment.off();
});

test('time bar: every change of the moment refreshes the lists and the map (update)', async () => {
  const { bridge } = await import('../../app/js/sidebar/moment/bridge.js');
  const calls = [];
  const listeners = {};
  const had = { AHM: global.AHM, window: global.window };
  Object.assign(global, { AHM: { on: (name, fn) => (listeners[name] = fn), state: {} }, window: { update: () => calls.push('update') } });
  try {
    for (const name of ['secToIso', 'isoToSec', 'timeAdvance']) global[name] ??= () => {};
    bridge();
    listeners['state:time']();
  } finally {
    Object.assign(global, had);
    for (const name of ['secToIso', 'isoToSec', 'timeAdvance']) delete global[name];
  }
  ok(calls.includes('update'), 'update() ran');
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
  const SHELL = fs.readFileSync(path.join(ROOT, 'app', 'js', 'sidebar', 'shell', 'view', 'Shell.jsx'), 'utf8');
  test('foundation F2: the shell has the brand header and six tabs, each an icon over a label, in the prototype order', () => {
    ok(/<header class="ahm-head">/.test(HTML2) && /<h1>Armenian Highlands<\/h1>/.test(SHELL), 'brand header with the title');
    const tabs = [...SHELL.matchAll(/id: '(\w+)',\s*name: '([^']+)'/g)];
    eq(['explore:Explore', 'shapes:Borders', 'routes:Routes', 'rivers:Rivers', 'layers:Layers', 'more:More'], tabs.map((m) => m[1] + ':' + m[2]), 'tabs');
  });
  test('foundation F2: a click on the icon or the label of a tab opens the tab (the handler is on the button)', () => {
    ok(/data-tab=\{tab\.id\}[\s\S]*?onClick=\{\(\) => pickTab\(tab\.id\)\}/.test(SHELL), 'the button itself handles the click');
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
  const dir = path.join(__dirname, '../../app/js');
  const views = fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.jsx')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8'));
  const notes = [html, ...views].join('\n').match(/<button[^>]*data-(?:ex|shact|rtact|lyact)="addnote"[^>]*>/g) || [];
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

// ---- architecture of the Solid view (T-123; plan section 4 and 6.3) ----
const archViolations = (() => {
  const DOM = /\b(querySelector|getElementById|classList|innerHTML|getBoundingClientRect|offsetWidth|offsetHeight|ResizeObserver|MutationObserver)\b|addEventListener\(|\.slice\(\)\.sort\(|\.length - 1\]/;
  const isNew = (f) => /\.(jsx|mjs)$/.test(f) || /\/(view|logic|tabs)\//.test(f) || /^sidebar\/(index|store|commands|legacy|effects[\w.]*)\.js$/.test(f);
  // [rule, applies to, forbidden]; comments and strings are removed first, import paths are checked on the raw text
  const RULES = [
    ['view', (f) => /\/view\//.test(f) && f !== 'map/view/engine.js', /\bfetch\b|\bAHM\b|\bhistory\b|\blocalStorage\b|\bset(Ui|At)\b/],
    ['view imports legacy', (f) => /\/view\//.test(f), /from\s+['"][^'"]*legacy\.js['"]/, true],
    ['dom', (f) => /\.jsx$|\/view\//.test(f) && !/\/view\/dom\/|^map\/view\/engine\.js$/.test(f), DOM],
    ['logic', (f) => /\/logic\//.test(f), /\bdocument\b|\bwindow\b/],
    ['logic fetch', (f) => /\/logic\//.test(f) && !/\/api\.mjs$/.test(f), /\bfetch\b/],
    ['logic package import', (f) => /\/logic\//.test(f), /from\s+['"][^.'"]/, true],
    ['old globals', (f) => !/(^|\/)(legacy|bridge)\.js$|^map\/view\/engine\.js$/.test(f), /(?<![.\w-])(places|shapes|layers|lyState)\b(?!\s*:)/],
    ['AHM.map', (f) => !/(^|\/)effects[\w.]*\.js$|^map\/view\/engine\.js$/.test(f), /\bAHM\.map\b/],
    ['AHM events in jsx', (f) => /\.jsx$/.test(f), /\bAHM\.(on|emit)\b/],
    ['sidebar imports map', (f) => f.startsWith('sidebar/'), /from\s+['"][^'"]*\/map\//, true],
    ['map imports sidebar', (f) => f.startsWith('map/'), /from\s+['"][^'"]*\/sidebar\//, true],
    ['tab imports tab', (f) => /^sidebar\/tabs\//.test(f), /from\s+['"](\.\.\/)+(tabs\/)?(routes|borders|rivers|explore|layers|more)\//, true],
  ];
  const strip = (t) => t.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, '').replace(/'[^'\n]*'|"[^"\n]*"/g, "''");
  return (files) =>
    Object.entries(files)
      .filter(([f]) => isNew(f))
      .flatMap(([f, text]) => RULES.filter(([, on, re, raw]) => on(f) && re.test(raw ? text : strip(text))).map(([rule]) => `${f}: ${rule}`));
})();

test('solid: the architecture check finds each kind of violation', () => {
  const bad = {
    'sidebar/view/a.jsx': 'fetch(u)',
    'sidebar/view/b.jsx': "import { legacy } from '../legacy.js';",
    'sidebar/view/c.jsx': 'el.querySelector(x)',
    'sidebar/tabs/routes/logic/d.mjs': "import { createMemo } from 'solid-js';",
    'sidebar/store.js': 'const n = places.length;',
    'sidebar/commands.js': 'AHM.map.fit()',
    'map/view/e.jsx': "import x from '../../sidebar/store.js';",
    'sidebar/tabs/routes/f.js': "import x from '../layers/store.js';",
  };
  for (const [f, t] of Object.entries(bad)) ok(archViolations({ [f]: t }).length, f + ' must be refused');
  eq([], archViolations({ 'sidebar/view/dom/g.js': 'el.classList.add(1)', 'sidebar/legacy.js': 'places', 'sidebar/store.js': "const t = { tab: 'layers' }; // places", 'sidebar/view/h.jsx': '<ul data-places />' }));
});

test('solid: the new sidebar and map view files keep the layers apart', () => {
  const fs = require('fs'),
    path = require('path'),
    dir = path.join(__dirname, '..', '..', 'app', 'js');
  const files = Object.fromEntries(
    fs.readdirSync(dir, { recursive: true }).filter((f) => /\.(js|jsx|mjs)$/.test(f)).map((f) => [f.split(path.sep).join('/'), fs.readFileSync(path.join(dir, f), 'utf8')])
  );
  for (const f of ['main.jsx', 'sidebar/legacy.js']) ok(files[f], f + ' exists');
  eq([], archViolations(files));
});

// ---- routes: the pure part of the tab (T-124) ----
const routeLogic = () => import('../../app/js/sidebar/tabs/routes/logic/route.mjs');
const STOPS = [
  { id: 'a', lon: 44, lat: 40 },
  { id: 'b', lon: 45, lat: 41 },
];

test('routes logic: a point on a place is a stop, a place is not listed twice in a row', async () => {
  const { vertexIds, stopsOf } = await routeLogic();
  eq(['a', null, 'b'], vertexIds([[44, 40], [44.5, 40.5], [45.000001, 41]], STOPS));
  eq(['a', 'b', 'a'], stopsOf(['a', null, 'a', 'b', null, 'a']));
});

test('routes logic: the length text is empty under 1 km', async () => {
  const { kmText } = await routeLogic();
  eq(['', '1,235 km'], [kmText(0.4), kmText(1234.6)]);
});

test('routes logic: the saved body keeps stops, direction and width, and takes a change', async () => {
  const { routeBody } = await routeLogic();
  const base = { id: 'r' };
  eq({ id: 'r', stops: [], twoway: true }, routeBody({ twoway: true }, base));
  eq({ id: 'r', stops: ['a'], twoway: false, width: 3, color: '#000' }, routeBody({ stops: ['a'], twoway: false, width: 3 }, base, { color: '#000' }));
});

test('routes logic: two places with one name are told apart, a typed name finds its place', async () => {
  const { placeKeys, placeFor } = await routeLogic();
  const list = [...STOPS, { id: 'c', lon: 46, lat: 42 }];
  const keys = placeKeys(list, (p) => (p.id === 'c' ? 'Van' : 'Ani'), () => 'City');
  eq(['Ani (City, 40.00, 44.00)', 'Ani (City, 41.00, 45.00)', 'Van'], [...keys.keys()]);
  const low = (s) => s.toLowerCase();
  eq(['c', '', null], [placeFor(' van ', keys, low), placeFor('  ', keys, low), placeFor('Ani', keys, low)]);
});

test('routes logic: the finder view gives the ways, or says why there is none', async () => {
  const { findView } = await import('../../app/js/sidebar/tabs/routes/logic/finder.mjs');
  const words = { name: (id) => id.toUpperCase(), routeName: (r) => r.id, dated: true };
  const path = { km: 12, stops: ['a', 'b', 'c'], legs: [{ route: { id: 'r' }, from: 'a', to: 'c', km: 12, coords: [[1, 2]], stops: ['a', 'b', 'c'] }] };
  const v = findView('a', 'c', [path], 5, words);
  eq(['A → C', '1 way, shortest first.', 0, ''], [v.sub, v.count, v.pick, v.noPath]);
  eq(['A → B → C', '12 km · 1 route', '12 km · via B'], [v.ways[0].title, v.ways[0].sum, v.ways[0].legs[0].km]);
  const none = findView('a', 'c', [], 0, words);
  eq(['No path', ''], [none.sub, none.count]);
  ok(none.noPath.startsWith('No chain of routes leads from A to C in this period.'), 'no path text');
});

test('routes logic: the drawing panel says what to click next', async () => {
  const { drawInfo } = await import('../../app/js/sidebar/tabs/routes/logic/draw.mjs');
  ok(drawInfo(0, 0).startsWith('Click the map'), 'start');
  ok(drawInfo(1, 0).startsWith('Start set.'), 'one point');
  ok(drawInfo(3, 12.4).startsWith('3 points · 12 km.'), 'length');
  ok(drawInfo(2, 0.2).startsWith('2 points · < 1 km.'), 'short');
});

// ---- the state machine and the rule table of the list tabs (T-136, docs/15) ----
const machine = async () => ({
  ...(await import('../../app/js/sidebar/logic/machine.mjs')),
  ...(await import('../../app/js/sidebar/logic/rules.mjs')),
});
const EDITOR = { canEdit: true, path: true, count: 2 };
const where = (s) => [s.name, s.id, s.mode];
/** Walks events from the start: each is [event, data]. */
const walk = (m, ...events) => events.reduce((s, [event, data]) => m.step(s, event, { ...EDITOR, ...data }), m.start);

test('machine: an event that the state does not have, or that the rules refuse, returns the same state', async () => {
  const m = await machine();
  for (const event of ['close', 'save', 'finish', 'back', 'discard', 'cancel', 'edit', 'remove', 'nonsense'])
    ok(m.step(m.start, event, EDITOR) === m.start, event + ' from the list');
  for (const event of ['draw', 'redraw', 'newVersion', 'add'])
    ok(m.step(m.start, event, { canEdit: false, id: 'a' }) === m.start, event + ' by a visitor');
  const drawing = walk(m, ['draw']);
  ok(m.step(drawing, 'finish', { ...EDITOR, count: 1 }) === drawing, 'a line of one point is not finished');
  ok(m.step(drawing, 'open', { ...EDITOR, id: 'b' }) === drawing, 'no card opens over a drawing');
});

test('machine: list, card, form and back', async () => {
  const m = await machine();
  eq(['list', null, null], where(m.start));
  const card = walk(m, ['open', { id: 'a' }]);
  eq(['card', 'a', null], where(card));
  eq(['card', 'b', null], where(m.step(card, 'open', { ...EDITOR, id: 'b' })));
  eq(['list', null, null], where(m.step(card, 'close', EDITOR)));
  eq(['list', null, null], where(m.step(card, 'remove', EDITOR)));
  const form = m.step(card, 'edit', EDITOR);
  eq(['form', 'a', 'edit'], where(form));
  eq(['card', 'a', null], where(m.step(form, 'discard', EDITOR)));
  eq(['card', 'a', null], where(m.step(form, 'save', { ...EDITOR, id: 'a' })));
  ok(m.step(form, 'back', EDITOR) === form, 'no drawn line to go back to');
});

test('machine: a new line goes drawing, form, back to drawing, saved card', async () => {
  const m = await machine(),
    line = { coords: [[1, 2]] };
  const form = walk(m, ['draw'], ['finish', { pending: line }]);
  eq(['form', null, 'new', line], [...where(form), form.pending]);
  const back = m.step(form, 'back', EDITOR);
  eq(['drawing', null, 'new', line], [...where(back), back.pending]);
  eq(['list', null, null], where(m.step(form, 'discard', EDITOR)));
  const saved = m.step(form, 'save', { ...EDITOR, id: 'n' });
  eq(['card', 'n', null, null], [...where(saved), saved.pending]);
});

test('machine: the path of a card is edited without a form; a version of it has one; both return to the card', async () => {
  const m = await machine(),
    edit = walk(m, ['open', { id: 'a' }], ['redraw', { id: 'a' }]),
    version = walk(m, ['open', { id: 'a' }], ['newVersion', { id: 'a' }]);
  eq(['drawing', 'a', 'edit'], where(edit));
  eq(['card', 'a', null], where(m.step(edit, 'finish', EDITOR)));
  eq(['card', 'a', null], where(m.step(edit, 'cancel', EDITOR)));
  const form = m.step(version, 'finish', { ...EDITOR, pending: {} });
  eq(['form', 'a', 'version'], where(form));
  eq(['card', 'a', null], where(m.step(form, 'discard', EDITOR)));
  // an outline that the tool cannot draw: the version is taken over as it is and only the details are asked
  eq(['form', 'a', 'version'], where(m.step(walk(m, ['open', { id: 'a' }]), 'newVersion', { ...EDITOR, id: 'a', path: false })));
});

test('machine: the add panel', async () => {
  const m = await machine(),
    adding = walk(m, ['add']);
  eq('adding', adding.name);
  eq(['list', null, null], where(m.step(adding, 'close', EDITOR)));
  eq(['card', 'n', null], where(m.step(adding, 'added', { ...EDITOR, id: 'n' })));
  eq(['drawing', null, 'new'], where(m.step(adding, 'draw', EDITOR)));
});

test('machine: one question at a time', async () => {
  const m = await machine(),
    asked = m.step(walk(m, ['draw']), 'ask', EDITOR);
  ok(asked.asking, 'a question is open');
  ok(m.step(asked, 'ask', EDITOR) === asked, 'no second question');
  eq(false, m.step(asked, 'answered', EDITOR).asking);
});

test('rules: one table answers for the card tools, the buttons and the questions', async () => {
  const m = await machine(),
    card = walk(m, ['open', { id: 'a' }]);
  const tools = ['fit', 'edit', 'redraw', 'newVersion', 'reverse', 'remove', 'note'];
  eq(tools, tools.filter((a) => m.can(a, card, EDITOR)));
  eq(['fit'], tools.filter((a) => m.can(a, card, { canEdit: false, path: true })));
  ok(!m.can('redraw', card, { canEdit: true, path: false }), 'no path to edit');
  ok(m.can('finish', walk(m, ['draw']), { count: 2 }) && !m.can('finish', walk(m, ['draw']), { count: 1 }), 'two points');
  // only a drawn line asks before it is thrown away
  eq(true, m.asks('cancel', walk(m, ['draw']), { count: 2 }));
  eq(false, m.asks('cancel', walk(m, ['draw']), { count: 1 }));
  eq(false, m.asks('cancel', walk(m, ['open', { id: 'a' }], ['redraw', { id: 'a' }]), { count: 5 }));
  eq(true, m.asks('discard', walk(m, ['draw'], ['finish', { pending: {} }]), {}));
  eq(false, m.asks('discard', walk(m, ['open', { id: 'a' }], ['edit']), {}));
});

test('borders logic: the names and the words of an OpenStreetMap result', async () => {
  const { osmNames, osmText } = await import('../../app/js/sidebar/tabs/borders/logic/osm.mjs');
  const r = { name: 'Lori Province, Armenia', names: { 'name:hy': 'Լոռի', name: 'Lori' } };
  eq([{ lang: 'hy', name: 'Լոռի' }], osmNames(r, ['en', 'hy']));
  eq([{ lang: 'en', name: 'Lori' }], osmNames(r, ['ru', 'en']));
  eq({ title: 'Lori Province', sub: 'Area · Armenia' }, osmText(r.name, 'Area'));
});

// Borders and Rivers on the same machine (T-136, T-137)
test('machine: the add panel over an open card keeps the card, and closing it goes back', async () => {
  const m = await machine(),
    adding = walk(m, ['open', { id: 'a' }], ['add']);
  eq(['adding', 'a', null], where(adding));
  eq(['card', 'a', null], where(m.step(adding, 'close', EDITOR)));
  ok(m.step(m.start, 'add', { canEdit: false }) === m.start, 'a visitor adds nothing');
  eq('adding', m.step(m.start, 'add', { canEdit: false, lookOnly: true }).name, 'a kind whose add panel also searches');
});

test('machine: the form of an outline that is already there opens from any state', async () => {
  const m = await machine(),
    at = (state, data) => where(m.step(state, 'form', { ...EDITOR, ...data }));
  eq(['form', null, 'new'], at(m.start, { mode: 'new' }));
  eq(['form', 'a', 'edit'], at(walk(m, ['open', { id: 'a' }]), { id: 'a', mode: 'edit' }));
  eq(['form', 'a', 'version'], at(walk(m, ['open', { id: 'a' }]), { id: 'a', mode: 'version' }));
  ok(m.step(m.start, 'form', { canEdit: false, mode: 'new' }) === m.start, 'not for a visitor');
});

test('rules: a kind may ask before discarding from its first point', async () => {
  const m = await machine(),
    drawing = walk(m, ['draw']);
  eq(true, m.asks('cancel', drawing, { count: 1, askFrom: 1 }));
  eq(false, m.asks('cancel', drawing, { count: 0, askFrom: 1 }));
});

test('rules: a kind whose drawing tool builds the outline may finish when it has one', async () => {
  const m = await machine(),
    drawing = walk(m, ['draw']);
  eq(true, m.can('finish', drawing, { outline: { type: 'Polygon' } }));
  eq(false, m.can('finish', drawing, { outline: null }));
});

const shapeKinds = () => import('../../app/js/sidebar/tabs/borders/logic/kind.mjs');
const NAMES = [
  { lang: 'ru', name: 'Арарат' },
  { lang: 'en', name: 'Ararat' },
  { lang: 'de', name: 'Ararat' },
  { lang: 'hy', name: 'Արարատ' },
];

test('solid borders: a border card groups the other names by spelling; a river card lists every name, the shown one first', async () => {
  const { borderKind, riverKind } = await shapeKinds();
  eq(
    [
      { name: 'Арарат', langs: ['RU'] },
      { name: 'Արարատ', langs: ['HY'] },
    ],
    borderKind.names(NAMES, 'Ararat')
  );
  eq(
    ['Ararat en', 'Ararat de', 'Арарат ru', 'Արարատ hy'],
    riverKind.names(NAMES, 'Ararat').map((n) => `${n.name} ${n.langs}`)
  );
});

test('solid borders: the OpenStreetMap link is made from the source of an imported outline only', async () => {
  const { osmLink } = await shapeKinds();
  eq('https://www.openstreetmap.org/relation/36', osmLink('osm:relation/36'));
  eq(['', '', ''], [osmLink('osrm:car'), osmLink(''), osmLink(undefined)]);
});

test('borders: a GeoJSON file gives its areas and lines, each with a name', async () => {
  const { outlines, outlineName } = await import('../../app/js/sidebar/tabs/borders/logic/geojson.mjs');
  const poly = { type: 'Polygon', coordinates: [] },
    point = { type: 'Point', coordinates: [] };
  eq(1, outlines({ type: 'FeatureCollection', features: [{ geometry: poly }, { geometry: point }, null] }).length);
  eq(1, outlines({ type: 'Feature', geometry: poly }).length);
  eq(1, outlines(poly).length, 'a bare geometry');
  eq('Urartu', outlineName({ 'name:en': ' Urartu ' }, 3));
  eq('Imported border 3', outlineName(undefined, 3));
  eq(200, outlineName({ name: 'x'.repeat(300) }, 1).length);
});

test('list tab: the state and the kind say which view and which footer show (docs/15)', async () => {
  const { viewOf } = await import('../../app/js/sidebar/logic/view.mjs');
  const { start } = await import('../../app/js/sidebar/logic/machine.mjs');
  const { borderTab, riverTab } = await import('../../app/js/sidebar/tabs/borders/logic/tab.mjs');
  const at = (name, mode = null, kind = borderTab, canEdit = true) => viewOf({ ...start, name, mode }, kind, { canEdit });
  eq({ main: 'list', footer: 'add' }, at('list'));
  eq({ main: 'adding', footer: null }, at('adding'));
  eq({ main: 'list', footer: 'card' }, at('card'));
  eq({ main: 'draw', footer: 'draw' }, at('drawing', 'new'));
  eq({ main: 'list', footer: 'form' }, at('form', 'edit'));
  eq({ main: 'form', footer: 'form' }, at('form', 'new'));
  eq({ main: 'list', footer: null }, at('list', null, borderTab, false), 'a reader has no Add on Borders');
  eq({ main: 'list', footer: 'add' }, at('list', null, riverTab, false), 'a reader may find a river');
});

test('list tab: one chip for each type that is used or switched on, in the order of the kind', async () => {
  const { typeChips } = await import('../../app/js/sidebar/logic/chips.mjs');
  eq([{ type: 'b', count: 2, on: false }, { type: 'c', count: 0, on: true }], typeChips(['a', 'b', 'c'], ['b', 'b'], new Set(['c'])));
});

test('river drawing guide: the two steps follow the points, and a point off the river does not set the end', async () => {
  const { riverGuide } = await import('../../app/js/sidebar/tabs/borders/logic/guide.mjs');
  const at = (over) => riverGuide({ count: 0, follow: true, bad: false, snapped: '', river: '', msg: '', complete: false, ...over });
  eq(['Click near the start', false, true, false], [at({}).steps[0].title, at({}).steps[0].done, at({}).steps[0].current, at({}).canUndo]);
  const one = at({ count: 1, snapped: 'Araks', river: 'Araks' });
  eq(['Snapped to the Araks.', 'Araks · the line follows the river between your points.', true], [one.steps[0].text, one.sub, one.steps[1].current]);
  const off = at({ count: 2, bad: true, complete: true });
  eq([false, true, false, true], [off.steps[1].done, off.steps[1].current, off.canFinish, off.error]);
  eq(true, at({ count: 2, complete: true }).canFinish);
});

test('list tab footer: what it shows comes from the tab data and the rights', async () => {
  const { footOf } = await import('../../app/js/sidebar/tabs/borders/logic/foot.mjs');
  const { borderTab, riverTab } = await import('../../app/js/sidebar/tabs/borders/logic/tab.mjs');
  eq({ show: 'add', label: 'Add border', plus: true }, footOf(borderTab, { canEdit: true }));
  eq({ show: null }, footOf(borderTab, { canEdit: false }));
  eq({ show: 'add', label: 'Find a river', plus: false }, footOf(riverTab, { canEdit: false }));
  eq({ show: null }, footOf(riverTab, { canEdit: false, card: true }), 'a reader on a river card has no footer');
  eq('selected', footOf(riverTab, { canEdit: true, selecting: true }).show);
  eq(true, footOf(riverTab, { canEdit: true, deleting: { more: true } }).body.startsWith('This version'));
});

const selectLogic = () => import('../../app/js/sidebar/tabs/borders/logic/select.mjs');

test('select rivers logic: the first three rows, the rest behind "+ N more"; "all" falls back when there are few', async () => {
  const { selectionList } = await selectLogic();
  const rows = ['a', 'b', 'c', 'd', 'e'];
  eq({ rows: ['a', 'b', 'c'], all: false, more: '+ 2 more' }, selectionList(rows, false));
  eq({ rows, all: true, more: 'Show fewer' }, selectionList(rows, true));
  eq({ rows: ['a', 'b', 'c'], all: false, more: '' }, selectionList(['a', 'b', 'c'], true));
});

test('select rivers logic: the message counts the new ones; the base map is named; the button counts what is not saved', async () => {
  const { addLabel, foundMessage } = await selectLogic();
  eq('1 new of 2 rivers found.', foundMessage(1, { ids: ['a', 'b'], base: 0 }));
  eq(
    '0 new of 1 rivers found for Lori. Base-map rivers: only named ones loaded in the view; zoom to the area first.',
    foundMessage(0, { ids: ['b:x'], base: 1 }, 'Lori')
  );
  eq(['Add 0 rivers', 'Add 1 river', 'Adding…'], [addLabel(0), addLabel(1), addLabel(2, true)]);
});

test('borders: the panel over the list is picked from the state, the tab and the tool', async () => {
  const { panelOf } = await import('../../app/js/sidebar/tabs/borders/logic/panel.mjs');
  const borders = { group: 'border' },
    rivers = { group: 'river' },
    at = (name) => ({ name, id: null, mode: null });
  eq(null, panelOf(at('list'), borders));
  eq(null, panelOf(at('card'), rivers));
  eq('addBorder', panelOf(at('adding'), borders));
  eq('addRiver', panelOf(at('adding'), rivers));
  eq('draw', panelOf(at('drawing'), rivers));
  eq('guide', panelOf(at('drawing'), rivers, true), 'a river part is followed');
});

test('borders: what the drawing panel says about the points', async () => {
  const { drawStatus } = await import('../../app/js/sidebar/tabs/borders/logic/panel.mjs');
  eq({ points: 'No points yet.', error: '', done: false }, drawStatus({ count: 0, complete: false, kind: 'area' }));
  eq({ points: '1 point so far.', error: 'A line needs at least 2 points.', done: false }, drawStatus({ count: 1, complete: false, kind: 'line' }));
  eq({ points: '2 points so far.', error: 'An area needs at least 3 points.', done: false }, drawStatus({ count: 2, complete: false, kind: 'area' }));
  eq({ points: '3 points so far.', error: '', done: true }, drawStatus({ count: 3, complete: true, kind: 'area' }));
});

test('river search and list: the rows of what was found, and which state the list shows', async () => {
  const { foundRows, listStates } = await import('../../app/js/sidebar/tabs/borders/logic/found.mjs');
  const [a, b] = foundRows(
    [
      { name: 'Araks, Ararat, Armenia', kind: 'waterway' },
      { name: 'Hrazdan', kind: 'stream' },
    ],
    new Set([1]),
    [4.25, 120.4]
  );
  eq(['Araks', 'River · Ararat, Armenia · 4.3 km', false], [a.name, a.sub, a.on]);
  eq(['Hrazdan', 'Stream · 120 km', true], [b.name, b.sub, b.on]);
  const off = { loading: false, failed: false, empty: false, none: false };
  eq({ ...off, loading: true }, listStates({ loaded: false, error: '', rows: 0, all: 0, selecting: false }));
  eq({ ...off, failed: true }, listStates({ loaded: false, error: 'x', rows: 0, all: 0, selecting: false }));
  eq({ ...off, empty: true }, listStates({ loaded: true, error: '', rows: 0, all: 0, selecting: false }));
  eq({ ...off, none: true }, listStates({ loaded: true, error: '', rows: 0, all: 3, selecting: false }));
  eq(off, listStates({ loaded: true, error: '', rows: 0, all: 0, selecting: true }));
});

test('card look controls: each control changes one field, and only some are shown on the map while they move', async () => {
  const { lookPatch, livePatch } = await import('../../app/js/sidebar/tabs/borders/logic/look.mjs');
  const el = (id, value, extra = {}) => ({ id, value, ...extra });
  eq([{ color: '#f00' }, { color: '#0f0' }], [lookPatch(el('shColor', '#f00')), lookPatch(el('', '#0f0', { name: 'shSw' }))]);
  eq([{ opacity: 0.5 }, { width: 3 }, { label: true }, null], [lookPatch(el('shOp', '0.5')), lookPatch(el('shWidth', '3')), lookPatch(el('shLabel', 'on', { checked: true })), lookPatch(el('other', '1'))]);
  eq([{ color: '#f00' }, { opacity: 0.2 }, null], [livePatch(el('shColor', '#f00')), livePatch(el('shOp', '0.2')), livePatch(el('shWidth', '3'))]);
});

// ---- routes: which parts the tab shows, from its state and facts (T-136) ----
const routeScreen = async () => ({
  ...(await import('../../app/js/sidebar/tabs/routes/logic/screen.mjs')),
  ...(await import('../../app/js/sidebar/logic/machine.mjs')),
});
const FACTS = { canEdit: true, loaded: true, loadError: '', card: false, total: 3, count: 3, result: false };

test('routes screen: the list shows its parts; a reader has no Add; a finder result hides the list', async () => {
  const { screen, start } = await routeScreen();
  const at = (facts) => screen(start, { ...FACTS, ...facts });
  eq(
    { view: 'list', add: true, intro: true, search: true, types: true, loading: false, list: true, none: false, nomatch: false },
    at()
  );
  eq(false, at({ canEdit: false }).add);
  const found = at({ result: true });
  eq([false, false, false, false, false], [found.add, found.intro, found.search, found.types, found.list]);
});

test('routes screen: loading, failed, nothing yet and no match', async () => {
  const { screen, start } = await routeScreen();
  const parts = (facts) => {
    const s = screen(start, { ...FACTS, ...facts });
    return ['search', 'types', 'loading', 'list', 'none', 'nomatch'].filter((k) => s[k]);
  };
  eq(['search', 'loading'], parts({ loaded: false, total: 0, count: 0 }));
  eq([], parts({ loaded: false, loadError: 'HTTP 500', total: 0, count: 0 }));
  eq(['list', 'none'], parts({ total: 0, count: 0 }));
  eq(['search', 'types', 'list', 'nomatch'], parts({ count: 0 }));
});

test('routes screen: the state picks the panel; an open card hides the intro but keeps Add', async () => {
  const { screen, start, step } = await routeScreen();
  const to = (...events) => events.reduce((s, [event, data]) => step(s, event, { canEdit: true, path: true, ...data }), start);
  const card = screen(to(['open', { id: 'a' }]), { ...FACTS, card: true, count: 0 });
  eq(['list', true, false, false], [card.view, card.add, card.intro, card.nomatch]);
  const drawing = screen(to(['draw']), FACTS);
  eq(['draw', false], [drawing.view, drawing.add]);
  eq('form', screen(to(['open', { id: 'a' }], ['edit']), FACTS).view);
});

test('rivers: only waterways of a search are kept, and the section nearest to two clicks is taken', async () => {
  const { waterways, nearestSection } = await import('../../app/js/sidebar/tabs/borders/logic/river.mjs');
  const line = { type: 'LineString' };
  eq(2, waterways([{ geometry: line }, { geometry: line, kind: 'river' }, { geometry: line, kind: 'boundary' }, { geometry: { type: 'Polygon' } }]).length);
  const cut = (g) => (g.off === null ? {} : { coords: [g.off], offKm: g.off });
  const found = [{ name: 'Far, Lori, AM', geometry: { off: 3 } }, { name: 'Near, Lori, AM', geometry: { off: 1 } }, { name: 'None', geometry: { off: null } }];
  eq('Near, Lori', nearestSection(found, 0, 0, cut).name);
  eq(undefined, nearestSection([], 0, 0, cut));
});

test('no window name of the scripts is also an element id: the page would answer with the element', () => {
  const fs = require('fs'),
    path = require('path'),
    app = path.join(__dirname, '..', '..', 'app');
  const sources = fs
    .readdirSync(path.join(app, 'js'), { recursive: true })
    .filter((f) => /\.(js|jsx|mjs)$/.test(f))
    .map((f) => fs.readFileSync(path.join(app, 'js', f), 'utf8'));
  const found = (re, texts) => new Set(texts.flatMap((t) => [...t.matchAll(re)].map((m) => m[1])));
  const ids = found(/\bid="([A-Za-z_]\w*)"/g, [fs.readFileSync(path.join(app, 'index.html'), 'utf8'), ...sources]),
    names = found(/\bwindow\.([A-Za-z_]\w*)/g, sources);
  eq([], [...names].filter((n) => ids.has(n)));
});

test('saving a border or river: a part of a followed river keeps the river points; a new version takes the details over', async () => {
  const { riverLine, versionOf } = await import('../../app/js/sidebar/tabs/borders/logic/save.mjs');
  const clicked = [[1, 1], [3, 3]],
    outline = { type: 'LineString', coordinates: [[1, 1], [2, 2]] };
  eq([[2, 2], [2.5, 2.5]], riverLine(outline, [[1, 1], [2, 2], [2.5, 2.5], [3, 3]], clicked).coordinates);
  eq(outline, riverLine(outline, [[1, 1], [2, 2], [3, 3]], clicked), 'under two river points: the drawn outline');
  const s = { id: 'a', names: [], type: 't', color: '#000', opacity: 1, label: false };
  const v = versionOf(s, 'line', 'u');
  eq(['a', 'u', '', 'line', { color: '#000', opacity: 1, label: false }], [v.prevId, v.series, v.source, v.kind, v.look]);
  eq(['s', 3], [versionOf({ ...s, series: 's', width: 3 }, 'line', 'u').series, versionOf({ ...s, width: 3 }, 'line', 'u').look.width]);
});

test('map features of borders and rivers: big ones first, and an area with its name on also gives a label point', async () => {
  const { mapFeatures } = await import('../../app/js/sidebar/tabs/borders/logic/features.mjs');
  const item = (id, size, kind, label) => ({ geometry: { type: kind }, props: { id, size, kind, label }, labelPoint: () => [1, 2] });
  const out = mapFeatures([item('small', 1, 'area', true), item('big', 9, 'line', true)]);
  eq(['big', 'small', 'small#label'], out.map((f) => f.properties.id));
  eq(['label', 'Point'], [out[2].properties.kind, out[2].geometry.type]);
});

// ---- routes: the tab follows "The technique" of docs/15 (T-136) ----
test('routes kind: the words and presets of the views and the form are data', async () => {
  const { routeKind } = await import('../../app/js/sidebar/tabs/routes/logic/kind.mjs');
  eq(
    ['Add route', 'Save the route', 'Edit route', 'no dates', 'line', 'trade'],
    ['addLabel', 'newTitle', 'editTitle', 'undated', 'geometry', 'formType'].map((k) => routeKind[k])
  );
  ok(routeKind.credit.before.endsWith('© ') && routeKind.credit.after.includes('(ODbL), via OSRM'), 'road credit');
});

test('routes source: nothing is shown or hidden by hand, and only send() moves the state', () => {
  const fs = require('fs'),
    path = require('path'),
    dir = path.join(__dirname, '..', '..', 'app', 'js', 'sidebar', 'tabs', 'routes');
  const code = fs
    .readdirSync(dir, { recursive: true })
    .filter((f) => /\.(js|jsx|mjs)$/.test(f))
    .map((f) => fs.readFileSync(path.join(dir, f), 'utf8'))
    .join('\n');
  eq([], code.match(/\.hidden\s*=(?!=).*/g) || [], 'no node.hidden = …');
  eq(['rts.state = next'], code.match(/(rts|this)\.state\s*=(?!=)\s*\w+/g), 'the state is written once');
});

test('list tab screen: the state, the tab and the rights say which panel and which footer (T-136)', async () => {
  const { screenOf } = await import('../../app/js/sidebar/tabs/borders/logic/screen.mjs');
  const at = (name, over = {}) => screenOf({ name, rivers: false, canEdit: true, part: false, ...over });
  eq(null, at('form'), 'the form view is up: nothing to change');
  eq(['none', 'none'], [at('list', { canEdit: false }).panel, at('list', { canEdit: false }).foot]);
  eq(['none', 'add'], [at('card').panel, at('card').foot]);
  eq(['add', 'none'], [at('adding').panel, at('adding').foot]);
  eq(['draw', 'none'], [at('drawing').panel, at('drawing').foot]);
  eq('guide', at('drawing', { rivers: true, part: true }).panel);
  eq('draw', at('drawing', { rivers: true }).panel);
  eq('rivers', at('adding', { rivers: true, canEdit: false }).panel, 'the Rivers tab decides its own add panel and footer');
});

test('list tab words: the empty list says why, a row says its type, kind and time or versions', async () => {
  const { emptyStatus, rowWords } = await import('../../app/js/sidebar/tabs/borders/logic/list.mjs');
  eq({ kind: 'loading', text: 'Loading…' }, emptyStatus({ loaded: false, all: 0, word: 'borders' }));
  eq(['No borders yet.', 'No rivers match. Try fewer filters.'], [emptyStatus({ loaded: true, all: 0, word: 'borders' }).text, emptyStatus({ loaded: true, all: 2, word: 'rivers' }).text]);
  eq({ sub: 'Kingdom · area · 500', alias: '' }, rowWords({ type: 'Kingdom', kind: 'area', when: '500', versions: 0, also: '' }));
  eq({ sub: 'River · line · 3 versions', alias: 'also called Araxes' }, rowWords({ type: 'River', kind: 'line', when: '500', versions: 2, also: 'Araxes' }));
});

test('list tab decisions: the drawing event, the form mode and what opens after a drawing', async () => {
  const { drawEvent, formEvent, formAfterDraw } = await import('../../app/js/sidebar/tabs/borders/logic/save.mjs');
  eq(['draw', 'redraw', 'newVersion'], [drawEvent(null, null), drawEvent({ id: 'a' }, null), drawEvent({ id: 'a' }, { prevId: 'a' })]);
  eq([{ id: undefined, mode: 'new' }, { id: 'a', mode: 'edit' }, { id: 'p', mode: 'version' }], [formEvent({ id: null }), formEvent({ id: 'a' }), formEvent({ prevId: 'p' })]);
  eq({ a: 1, geometry: 'g' }, formAfterDraw({ mode: 'version', version: { a: 1 } }, 'g'));
  eq({ id: null, kind: 'line', geometry: 'g', type: 'river' }, formAfterDraw({ mode: 'new', kind: 'line' }, 'g', 'river'));
  eq(null, formAfterDraw({ mode: 'edit' }, 'g'));
});

test('footer: positions on the data span and the bars of the histogram', async () => {
  const { toSec, toPos, barsOf } = await import('../../app/js/sidebar/footer/logic/footer.mjs');
  const span = [100, 1101]; // the last second is 1100
  eq(100, toSec(span, 0));
  eq(1100, toSec(span, 1000));
  eq(500, toPos(span, 600));
  eq(0, toPos(span, -5), 'clamped');
  eq(1000, toPos(span, 99999), 'clamped');
  const bars = barsOf([0, 2, 4, 0], [0, 400], 150, 300, false);
  eq([6, 50, 100, 6], bars.map((b) => b.height));
  eq([false, true, true, false], bars.map((b) => b.on), 'the bars the period touches');
  eq([true, true, false, false], barsOf([1, 1, 1, 1], [0, 400], 0, 200, true).map((b) => b.on), 'up to the moment');
});

test('shell: limits and keyboard steps of the panel and the details dock', async () => {
  const { panelSize, panelStep, dockSize, dockStep } = await import('../../app/js/sidebar/shell/logic/size.mjs');
  eq(280, panelSize(10, { phone: false, width: 1280 }));
  eq(720, panelSize(5000, { phone: false, width: 1280 }));
  eq(560, panelSize(700, { phone: false, width: 800 }), 'the map keeps 240 px');
  eq(25, panelSize(1, { phone: true, width: 400 }));
  eq(85, panelSize(99, { phone: true, width: 400 }));
  eq(20, panelStep('ArrowRight', false));
  eq(-20, panelStep('ArrowDown', false));
  eq(3, panelStep('ArrowUp', true));
  eq(0, panelStep('a', true));
  eq(120, dockSize(10, 600));
  eq(480, dockSize(900, 600), '120 px of the list stay');
  eq(160, dockSize(900, 200));
  eq(-24, dockStep('ArrowDown'));
  eq(0, dockStep('ArrowLeft'));
});

test('more: the sorted rows and the heading lines of the Languages and Categories cards', async () => {
  const d = await import('../../app/js/sidebar/tabs/more/logic/dictionary.mjs');
  eq(['Armenian', 'Latin'], d.byName([{ name: 'Latin' }, { name: 'Armenian' }], (x) => x.name).map((x) => x.name));
  eq('Read only', d.languageLine({ can: false, form: null, count: 3 }));
  eq('Add a language', d.languageLine({ can: true, form: { editing: null }, count: 3 }));
  eq('Edit a language', d.languageLine({ can: true, form: { editing: 'hy' }, count: 3 }));
  eq('1 language', d.languageLine({ can: true, form: null, count: 1 }));
  eq('Groups for layers', d.categoryLine({ can: true, open: null }));
  eq('Add a category', d.categoryLine({ can: true, open: 'new' }));
  eq('Rename a category', d.categoryLine({ can: true, open: 'c1' }));
  eq('Read only', d.categoryLine({ can: false, open: 'c1' }));
});

test('more: the type list is grouped by geometry, sorted by name, with "+ N more" after three rows', async () => {
  const { typeGroups, typeLine } = await import('../../app/js/sidebar/tabs/more/logic/types.mjs');
  const types = ['e', 'b', 'd', 'a', 'c'].map((code) => ({ code, geometry: 'point' })).concat({ code: 'r', geometry: 'river' });
  const make = (open) => typeGroups(types, { name: (c) => c.toUpperCase(), count: { a: 2 }, open, editing: 'b' });
  const [places, rivers] = make(new Set());
  eq(['Places', 'Rivers'], [places.caption, rivers.caption]);
  eq(['A', 'B', 'C'], places.rows.map((r) => r.name));
  eq('+ 2 more', places.more);
  eq([2, 0], [places.rows[0].count, places.rows[1].count]);
  eq([false, true], [places.rows[0].on, places.rows[1].on]);
  eq('', rivers.more, 'a short group has no button');
  eq(5, make(new Set(['point']))[0].rows.length);
  eq('Show fewer', make(new Set(['point']))[0].more);
  eq('Read only', typeLine(false, 4));
  eq('4 place, route, area and river types', typeLine(true, 4));
});

test('directions: the point names and what the card says about a route', async () => {
  const { directions } = await import('../../app/js/sidebar/tabs/more/logic/directions.mjs');
  const empty = directions({ a: null, b: null }, null, '');
  eq(['— choose on the map', true, '', null], [empty.from.name, empty.from.empty, empty.info, empty.stats]);
  eq('40.7894, 43.8475', directions({ a: { lat: 40.7894, lon: 43.8475 }, b: null }, null, '').from.name);
  const done = directions({ a: { name: 'Van' }, b: { name: 'Yerevan' } }, { km: 452.2, min: 400 }, 'ignored once there is a result');
  eq(['Van', '', { km: '452', hours: 6, minutes: 40 }], [done.from.name, done.info, done.stats]);
  eq('12.3', directions({ a: null, b: null }, { km: 12.34, min: 59 }, '').stats.km);
  eq(0, directions({ a: null, b: null }, { km: 1, min: 59 }, '').stats.hours);
  eq(true, directions({ a: null, b: null }, null, 'No route found (x).').error);
});

test('overlays: the rows of the Maps fold, their hints and the line under the title', async () => {
  const { overlayList } = await import('../../app/js/map/logic/overlays.mjs');
  const list = [
    { id: 'a', title: 'Old map', opacity: 0.6, minzoom: 4, maxzoom: 12 },
    { id: 'b', title: 'Upload', tmpUrl: 'blob:x', opacity: 1, minzoom: 0, maxzoom: 24 },
  ];
  const one = overlayList(list, { own: {}, hidden: new Set(), zoom: 3, can: true });
  eq(['a'], one.rows.map((r) => r.id), 'an upload in progress is not a row yet');
  eq([0.6, '60%', true, 'Hidden at this zoom (shown for zoom 4–12)'], [one.rows[0].opacity, one.rows[0].percent, one.rows[0].on, one.rows[0].hint]);
  eq('1 image overlay', one.line);
  const own = overlayList(list, { own: { a: 0.25 }, hidden: new Set(['a']), zoom: 5, can: false }).rows[0];
  eq([0.25, '25%', false, ''], [own.opacity, own.percent, own.on, own.hint]);
  eq('Image overlays', overlayList([], { own: {}, hidden: new Set(), zoom: 0, can: true }).line);
});

test('notes: the language chips of a list, most notes first, and the range the pager shows', async () => {
  const { chips, range, pageButtons } = await import('../../app/js/sidebar/notes/logic/list.mjs');
  const items = [{ lang: 'hy' }, { lang: 'en' }, { lang: 'en' }];
  eq([['', 'All', 3, false], ['en', 'en', 2, true], ['hy', 'hy', 1, false]], chips(items, ['hy', 'en'], 'en').map((c) => [c.code, c.label, c.count, c.on]));
  eq([], chips(items, ['en'], ''), 'one language needs no chips');
  eq('4–6 of 7', range(3, 7, 3));
  eq('7–7 of 7', range(6, 7, 3));
  eq([[0, 1, false], [1, 2, true]], pageButtons(2, 1).map((p) => [p.page, p.n, p.on]));
});

test('notes: what is wrong with a typed note, and the note to save', async () => {
  const { checkNote } = await import('../../app/js/sidebar/notes/logic/form.mjs');
  const bad = checkNote({ title: ' ', lang: 'xx', text: '', date: null, dateError: 'Note date: no' }, ['en']);
  eq(['lang', 'title', 'date', 'text'], Object.keys(bad.errors));
  eq('The language “xx” is not in the list. Ask an administrator to add it.', bad.errors.lang);
  eq(null, bad.note);
  const good = checkNote({ title: ' T ', lang: 'en', text: ' x ', date: null, dateError: '' }, ['en']);
  eq({}, good.errors);
  eq({ lang: 'en', title: 'T', date: null, text: 'x' }, good.note);
});

test('list tab filter: the type set says when it really changed, and only then', async () => {
  const { notifySet } = await import('../../app/js/sidebar/logic/notifySet.mjs');
  let told = 0;
  const set = notifySet(() => told++);
  set.add('a').add('a');
  set.delete('b');
  set.delete('a');
  set.clear();
  eq([2, 0], [told, set.size]);
  set.add('c');
  set.clear();
  eq([4, false], [told, set.has('c')]);
});

test('map look of a shape: faded at the moment of the time bar, the width of its type, arrows only on a one-way route', async () => {
  const { mapLook } = await import('../../app/js/sidebar/tabs/borders/logic/features.mjs');
  const type = { label: 'Road', width: 3, dash: [2, 1] };
  const shape = { opacity: 0.8, label: true, color: '#000' };
  const plain = mapLook(shape, type, { faded: false, route: false });
  eq([0.8, 3, false, 'Road'], [plain.opacity, plain.width, plain.arrows, plain.type]);
  const other = mapLook({ ...shape, width: 7, twoway: false }, type, { faded: true, route: true });
  eq([0.8 * 0.35, 7, true], [other.opacity, other.width, other.arrows]);
  eq(false, mapLook({ ...shape, twoway: true }, type, { faded: false, route: true }).arrows);
});

test('drawing: only a new line on the Rivers tab that was started from a river search follows the river', async () => {
  const { followsRiver } = await import('../../app/js/sidebar/tabs/borders/logic/save.mjs');
  const yes = { rivers: true, asked: true, kind: 'line', existing: null };
  eq(true, followsRiver(yes));
  for (const no of [{ rivers: false }, { asked: false }, { kind: 'area' }, { existing: { id: 'a' } }]) eq(false, followsRiver({ ...yes, ...no }));
});

test('saving a new shape: the form over the type defaults; a new version keeps look and series', async () => {
  const { newShape } = await import('../../app/js/sidebar/tabs/borders/logic/save.mjs');
  const values = { type: 'k', names: [] };
  const plain = newShape(values, { color: '#111', opacity: 0.5 }, { geometry: 'g' });
  eq({ type: 'k', names: [], color: '#111', opacity: 0.5, source: '', geometry: 'g' }, plain);
  const version = newShape(values, { color: '#111' }, { geometry: 'g', look: { color: '#222' }, series: 's', source: 'osm:1' });
  eq(['#222', 's', 'osm:1'], [version.color, version.series, version.source]);
});
