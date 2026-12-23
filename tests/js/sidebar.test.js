// Tests of the sidebar domain (DOMAINS.md; owner: sidebar). Placeholder, comments only, so that the file exists
// (tests/js/domains.test.js requires every registered file to exist). `sidebar-tdd: task 007` fills it
// (tasks/007-sidebar-fixes.md); tasks 012 and 014 add to it.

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

// ---- helpers shared by the sidebar files ----
/** The source of one top-level helper of a sidebar file, run alone with the given stand-ins. */
function helper(file, name, stubs) {
  const fs = require('fs'),
    path = require('path'),
    src = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'js', 'sidebar', file), 'utf8'),
    code = src.match(new RegExp(`^(async function ${name}\\b|function ${name}\\b|const ${name} =)[\\s\\S]*?^\\};?$`, 'm'))[0];
  return new Function(...Object.keys(stubs), `${code}\nreturn ${name};`)(...Object.values(stubs));
}

test('layer members: saves, reloads, then runs done; a failure goes to fail (alert by default)', async () => {
  const log = [];
  let broken = '';
  const lySaveMembers = helper('layers.js', 'lySaveMembers', {
    AHM_CONFIG: { url: { layerSave: 'save' } },
    postJSON: async (url, body) => {
      if (broken) throw Error(broken);
      log.push([url, body]);
    },
    lyReload: async () => log.push('reload'),
    alert: (m) => log.push(['alert', m]),
  });
  await lySaveMembers('a', { add: ['p'] }, () => log.push('done'));
  await lySaveMembers('a', { remove: ['p'] });
  eq([['save', { layer_members: { id: 'a', add: ['p'] } }], 'reload', 'done', ['save', { layer_members: { id: 'a', remove: ['p'] } }], 'reload'], log);
  log.length = 0;
  broken = 'no';
  await lySaveMembers('a', {}, () => log.push('done'));
  await lySaveMembers('a', {}, null, (m) => log.push(['own', m]));
  eq([['alert', 'no'], ['own', 'no']], log);
});

test('typed names: at least one name, only known languages', () => {
  let typed = [];
  const checkedNames = helper('actions.js', 'checkedNames', { fields: { readNames: () => typed }, languages: [{ code: 'en' }] });
  const err = () => {
    try {
      checkedNames(null, 'route');
    } catch (e) {
      return e.message;
    }
  };
  eq('Give the route at least one name.', err());
  typed = [{ lang: 'en', name: 'A' }, { lang: 'xx', name: 'B' }];
  eq('The language “xx” is not in the list. Ask an administrator to add it.', err());
  typed.pop();
  eq(typed, checkedNames(null, 'route'));
});

test('checkbox rows: one per layer, the given ids ticked', () => {
  let rows;
  const checkRows = helper('actions.js', 'checkRows', {
    kit: {
      tpl: () => {
        const i = {};
        return { i, querySelector: () => i };
      },
      fill: (r, v) => (r.title = v.title),
    },
  });
  checkRows({ replaceChildren: (...c) => (rows = c) }, [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], ['b']);
  eq([['a', 'A', false], ['b', 'B', true]], rows.map((r) => [r.i.value, r.title, r.i.checked]));
});

test('layer change of a route and of a border card: the layer gets or loses the shown line, then the card is drawn again', () => {
  const fs = require('fs'),
    path = require('path');
  for (const [file, name, redraw, errName] of [
    ['routes.js', 'rtLayerChange', ['rtRenderView'], 'rtErr'],
    ['shapes.js', 'shLayerChange', ['shRenderList', 'shRenderView'], 'shErr'],
  ]) {
    const line = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'js', 'sidebar', file), 'utf8').match(new RegExp(`^const ${name} = .*$`, 'm'))[0],
      drawn = [],
      fail = () => {};
    let call;
    const stubs = { lySaveMembers: (...a) => (call = a), [errName]: fail };
    redraw.forEach((r) => (stubs[r] = () => drawn.push(r)));
    new Function(...Object.keys(stubs), `${line}\nreturn ${name};`)(...Object.values(stubs))({ id: 's1' }, 'L', 'remove');
    const [lid, change, done, onError] = call;
    eq(['L', { remove: ['s1'] }], [lid, change]);
    done();
    eq(redraw, drawn);
    ok(onError === fail, 'the card shows the error');
  }
});

test('"In layers" block of a card: names and colours of the layers, the card\'s handlers, open goes to the layer', () => {
  let got;
  const lyOpen = () => {},
    onAdd = () => {},
    section = helper('layers.js', 'lyLayerSection', {
      fields: { layerSection: (...a) => (got = a) },
      lyName: (ly, l) => `${ly.id}-${l}`,
      lyOpen,
    });
  section([{ id: 'a', color: 'red' }], [{ id: 'b' }], 'en', { can: true, onAdd });
  eq([[{ id: 'a', name: 'a-en', color: 'red' }], [{ id: 'b', name: 'b-en', color: undefined }]], got.slice(0, 2));
  ok(got[2].label === 'In layers' && got[2].can && got[2].onAdd === onAdd && got[2].onOpen === lyOpen);
});
