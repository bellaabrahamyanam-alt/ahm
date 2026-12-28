const { test, ok, eq, J } = require('./lib/harness');
const { load, UI_STANDINS } = require('./lib/ctx');
const L = (id, name, ...m) => ({ id, names: [{ lang: 'en', name }], descriptions: [], category: null, color: null, date_from: null, date_to: null, members: m.map((x) => ({ place: x })) });

function page(layers = [L('A', 'Alpha', 'p1', 'p2'), L('B', 'Beta', 'p2')], cats = []) {
  const p = load(['state.js', 'config.js', 'dates.js', 'data.js', 'layer-rules.js', 'shapes.js', 'routes.js', 'search.js', 'searchfield.js', 'placeform.js', 'layers-classic.js'], UI_STANDINS);
  p.X('places = __0', [{ id: 'p1', type: 'city', names: [{ lang: 'en', name: 'One' }] }, { id: 'p2', type: 'city', names: [{ lang: 'en', name: 'Two' }] }, { id: 'p3', type: 'city', names: [{ lang: 'en', name: 'Three' }] }]);
  p.X('lySet(__0, [], __1)', layers, cats);
  return p;
}
const allows = (p, id) => p.X(`layerAllows("${id}")`);

test('layers: no filter allows every place', () => {
  const p = page();
  ['p1', 'p2', 'p3'].forEach((id) => ok(allows(p, id)));
  eq(0, p.X('lyFilterCount()'));
});

test('layers: "only" keeps members of any chosen layer (OR)', () => {
  const p = page();
  p.X('lyState.only.add("A")');
  eq([true, true, false], ['p1', 'p2', 'p3'].map((id) => allows(p, id)));
  p.X('lyState.only.add("B")');
  eq([true, true, false], ['p1', 'p2', 'p3'].map((id) => allows(p, id)));
});

test('layers: "hide" removes members of every chosen layer (NOT IN)', () => {
  const p = page();
  p.X('lyState.hide.add("B")');
  eq([true, false, true], ['p1', 'p2', 'p3'].map((id) => allows(p, id)));
  p.X('lyState.hide.add("A")');
  eq([false, false, true], ['p1', 'p2', 'p3'].map((id) => allows(p, id)));
});

test('layers: only + hide together: in the chosen layers but not in the hidden ones', () => {
  const p = page();
  p.X('lyState.only.add("A"); lyState.hide.add("B")');
  eq([true, false, false], ['p1', 'p2', 'p3'].map((id) => allows(p, id)));
});

test('layers: while places are being chosen every place is shown', () => {
  const p = page();
  p.X('lyState.only.add("A"); lyState.open = "A"; lyState.editing = "A"');
  ok(allows(p, 'p3'));
  p.X('lyState.editing = null');
  ok(!allows(p, 'p3'));
});

test('layers: lyClearFilters (Reset) empties both lists', () => {
  const p = page();
  p.X('lyState.only.add("A"); lyState.hide.add("B"); lyClearFilters()');
  eq(0, p.X('lyFilterCount()'));
});

test('layers: a layer deleted by someone else disappears from the filters and from the open sheet', () => {
  const p = page();
  p.X('lyState.only.add("A"); lyState.hide.add("B"); lyState.open = "B"');
  p.X('lySet(__0, [], [])', [L('A', 'Alpha', 'p1')]);
  eq([['A'], []], J(p.X('[[...lyState.only], [...lyState.hide]]')));
  eq(null, p.X('lyState.open'));
});

test('layers: notes are limited to the open layer or the "only" layers that contain the place', () => {
  const p = page();
  eq(null, p.X('lyScope("p1", true)'), 'general view: all notes');
  p.X('lyState.open = "A"');
  eq(['A'], J(p.X('lyScope("p1", true)')));
  eq(null, p.X('lyScope("p3", true)'), 'a place that is not in the layer shows all its notes');
  p.X('lyState.noteAll = true');
  eq(null, p.X('lyScope("p1", true)'), '"show all notes"');
  p.X('lyState.noteAll = false; lyState.open = null; lyState.only.add("B")');
  eq(['B'], J(p.X('lyScope("p2", false)')));
  eq(null, p.X('lyScope("p1", false)'));
  ok(p.X('lyNoteVisible({layers:["A"]}, ["A"])'));
  ok(!p.X('lyNoteVisible({layers:[]}, ["A"])'));
  ok(p.X('lyNoteVisible({layers:[]}, null)'));
});

test('layers: halo = colour of an "only" layer; while choosing, the members get a ring', () => {
  const colored = [{ ...L('A', 'Alpha', 'p1'), color: '#aa3344' }, L('B', 'Beta', 'p2')];
  const p = page(colored);
  eq('', p.X('lyHalo("p1")'));
  p.X('lyState.only.add("A")');
  eq('#aa3344', p.X('lyHalo("p1")'));
  eq('', p.X('lyHalo("p2")'));
  p.X('lyState.only.clear(); lyState.open = "A"; lyState.editing = "A"; lyState.staged = new Set(["p1", "p2"])');
  eq('#aa3344', p.X('lyHalo("p1")'));
  eq('', p.X('lyHalo("p3")'));
  p.X('lyState.staged.add("p3")');
  eq('#aa3344', p.X('lyHalo("p3")'));
  p.X('lyState.staged.delete("p1")');
  eq('', p.X('lyHalo("p1")'));
});

test('layers: lyName falls back to English, then the first name', () => {
  const p = page();
  eq('Alpha', p.X('lyName(lyById("A"), "xx")'));
  eq('Первый', p.X('lyName({names:[{lang:"ru",name:"Первый"}]}, "en")'));
});

// The two tests that read the drawn HTML (names escaped, search by category name) are browser tests now: tests/js/ui-layers.test.js.

// ---- task 003: the sidebar publishes the state (AHM.state, I-6) ----
// Written first (TDD). While ui.js / layers-classic.js do not publish yet, these tests are skipped so the suite stays green.
// Run them red with:  AHM_TDD=1 node tests/js/run.js --no-browser sidebar
const fs = require('fs');
const path = require('path');
const { JS, SAMPLE } = require('./lib/ctx');
const srcOf = (f) => fs.readFileSync(path.join(JS, 'sidebar', f), 'utf8');
// ui.js was split (T-035): the sidebar files in load order; together they are the old ui.js
const UI_FILES = ['layout.js', 'places.js', 'actions.js', 'admin.js', 'ui.js'];
const publishesSelected = () => /AHM\.state\.set\(\s*['"]selected['"]/.test(UI_FILES.map(srcOf).join('\n'));
const publishesLayers = () => /AHM\.state\.patch\(\s*['"]layers['"]/.test(srcOf('layers-classic.js'));
const gated = (isBuilt, name, fn) =>
  test(name, async () => {
    if (!isBuilt() && !process.env.AHM_TDD) return console.log('    (not published yet: skipped; AHM_TDD=1 runs it)');
    await fn();
  });
const tick = () => new Promise((r) => setTimeout(r, 0));

const UI_SCRIPTS = ['state.js', 'config.js', 'dates.js', 'data.js', 'layer-rules.js', 'shapes.js', 'routes.js', 'search.js', 'searchfield.js', 'period.js', 'placeform.js', 'layers-classic.js'];
/** The page with the sidebar files (the old ui.js) themselves running (it declares cur, tab, show, update ...), a map stand-in, and recorded event handlers. */
function uiPage() {
  const p = load(UI_SCRIPTS);
  const doc = p.ctx.document;
  const h = {};
  const plain = doc.querySelector;
  doc.querySelector = (s) => {
    const e = plain(s);
    e.after ||= () => {};
    e.replaceChildren ||= () => {};
    e.append ||= () => {};
    if (!e.__w) {
      e.__w = true;
      e.addEventListener = (ev, fn) => (h[s + ':' + ev] ||= []).push(fn);
    }
    return e;
  };
  doc.addEventListener = (ev, fn) => (h['document:' + ev] ||= []).push(fn);
  doc.activeElement = { tagName: 'BODY' };
  p.X(`var typeIcon = () => '';
    periodSetField = () => {}; periodBounds = () => [null, null]; // no date fields in this stand-in
    AHM.map = { setFeatures() {}, hidePlace() {}, focusPlace() {}, focusPoint() {}, fitTo() {}, fitRoute() {}, setRoute() {}, setRouteMarkers() {}, setPick() {}, resize() {}, getZoom: () => 6, showMenu() {}, hideMenu() {}, setShapes() {}, highlightShape() {}, previewShape() {}, showPreview() {}, editPin: () => ({ getPosition() {}, setPosition() {}, remove() {} }) };`);
  for (const f of UI_FILES) p.X(srcOf(f));
  p.X('setData(__0, [])', SAMPLE.places);
  p.X(`globalThis.__sel = []; globalThis.__reads = []; globalThis.__peek = AHM.state.get;
    AHM.on('state:selected', (e) => __sel.push(e.value));
    const __get = AHM.state.get; AHM.state.get = (k) => (__reads.push(k), __get(k));`);
  return { p, h };
}
const rowClick = (h, ev, id, detail = 1) =>
  (h['#list:' + ev] || []).forEach((fn) => fn({ detail, target: { closest: (s) => (s === 'li[data-id]' ? { dataset: { id } } : null) } }));
const pressEsc = (h) => (h['document:keydown'] || []).forEach((fn) => fn({ key: 'Escape' }));
const inSync = (p) => eq(p.X('cur ? cur.id : null'), p.X('__peek("selected")'), 'selected equals the open place id (or null)');

gated(publishesSelected, 'sidebar publishes: a click on a place row publishes its id; a second click folds it and publishes null', async () => {
  const { p, h } = uiPage();
  rowClick(h, 'click', 'p1');
  await tick();
  eq(['p1'], p.X('__sel'));
  inSync(p);
  rowClick(h, 'click', 'p1');
  await tick();
  eq(['p1', null], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: a double click (list or map) opens and selects the place', async () => {
  const { p, h } = uiPage();
  p.X('AHM.emit("place:click", { id: "p1" })');
  await tick();
  rowClick(h, 'dblclick', 'p2');
  await tick();
  eq(['p1', 'p2'], p.X('__sel'));
  p.X('AHM.emit("place:dblclick", { id: "p3" })');
  await tick();
  eq(['p1', 'p2', 'p3'], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: switching place replaces the id; an unknown id changes nothing', async () => {
  const { p } = uiPage();
  await p.X('show("p1")');
  await p.X('show("p2")');
  await p.X('show("nope")');
  eq(['p1', 'p2'], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: a map click on empty map keeps the selection', async () => {
  const { p } = uiPage();
  await p.X('show("p1")');
  p.X('AHM.emit("map:click", { lon: 44, lat: 40, name: "x" })');
  eq(['p1'], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: Esc closes the place and publishes null', async () => {
  const { p, h } = uiPage();
  await p.X('show("p1")');
  pressEsc(h);
  eq(['p1', null], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: switching tab keeps the place open: nothing is published', async () => {
  const { p } = uiPage();
  await p.X('show("p1")');
  p.X('tab("layers")');
  eq(['p1'], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: typing in the search closes the place and publishes null', async () => {
  const { p, h } = uiPage();
  await p.X('show("p1")');
  p.el('#q').value = 'zz';
  (h['#q:input'] || []).forEach((fn) => fn({}));
  eq(['p1', null], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: a filter that hides the open place does not change the selection', async () => {
  const { p } = uiPage();
  await p.X('show("p1")');
  p.el('#q').value = 'zzzz';
  p.X('update()');
  eq(['p1'], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: editing a place selects it; Esc then publishes null', async () => {
  const { p, h } = uiPage();
  p.X('editPlace(places[0])');
  eq(['p1'], p.X('__sel'));
  inSync(p);
  pressEsc(h);
  eq(['p1', null], p.X('__sel'));
  inSync(p);
});

gated(publishesSelected, 'sidebar publishes: the sidebar never reads "selected" back', async () => {
  const { p, h } = uiPage();
  rowClick(h, 'click', 'p1');
  await tick();
  await p.X('show("p2")');
  p.X('AHM.emit("map:click", { lon: 44, lat: 40 })');
  p.X('tab("layers")');
  await p.X('show("p1")');
  pressEsc(h);
  eq(false, p.X('__reads.includes("selected")'));
});

// ---- layers: after the sets in lyState change, AHM.state.patch('layers', {}) announces it ----
const layPage = () => {
  const p = page();
  p.X(`globalThis.__lay = [];
    AHM.on('state:layers', () => __lay.push({ only: [...lyState.only], hide: [...lyState.hide], staged: lyState.staged && [...lyState.staged] }));`);
  return p;
};
const lastLay = (p) => p.X('__lay[__lay.length - 1]');

gated(publishesLayers, 'sidebar publishes: lyClearFilters (Reset) announces the emptied sets', () => {
  const p = layPage();
  p.X('lyState.only.add("A"); lyState.hide.add("B"); lyClearFilters()');
  ok(p.X('__lay.length') >= 1, 'state:layers announced');
  eq({ only: [], hide: [], staged: null }, lastLay(p));
});

gated(publishesLayers, 'sidebar publishes: a layer deleted by someone else is removed from the sets and announced', () => {
  const p = layPage();
  p.X('lyState.only.add("A"); lyState.hide.add("B")');
  p.X('lySet(__0, [], [])', [L('A', 'Alpha', 'p1')]);
  ok(p.X('__lay.length') >= 1, 'state:layers announced');
  eq({ only: ['A'], hide: [], staged: null }, lastLay(p));
});

// (the note form and list of a layer, border, route and river are tested in ui-notes.test.js)

// ---- "Add version for another time": crypto.randomUUID is undefined on a plain-http page (not a secure context) ----
test('shNewUuid: a valid v4 UUID with and without crypto.randomUUID (plain http has none)', async () => {
  const { newUuid } = await import('../../app/js/sidebar/logic/uuid.mjs');
  const source = { getRandomValues: (a) => require('crypto').webcrypto.getRandomValues(a) };
  const a = newUuid(source), b = newUuid(source);
  ok(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(a), 'v4 shape: ' + a);
  ok(a !== b, 'two calls differ');
  ok(/^[0-9a-f-]{36}$/.test(a), 'accepted by the server rule (store.php UUID)');
  source.randomUUID = () => '11111111-2222-4333-8444-555555555555';
  eq('11111111-2222-4333-8444-555555555555', newUuid(source), 'uses randomUUID when there is one');
});

// ---- the pure logic of the tab (tabs/layers/logic) ----
const logic = (name) => import('../../app/js/sidebar/tabs/layers/logic/' + name + '.mjs');
const LL = (id, name, members = [], extra = {}) => ({ id, names: [{ lang: 'en', name }], descriptions: [], category: null, members, ...extra });
const emptyState = () => ({ only: new Set(), hide: new Set(), open: null, editing: null, staged: null, noteAll: false });

test('layers logic: the search hay is names, descriptions, category names and notes; rows are filtered and sorted by name', async () => {
  const { listRows } = await logic('list');
  const layers = [LL('B', 'Beta', [], { category: 'c1' }), LL('A', 'alpha', [], { descriptions: [{ lang: 'en', text: 'Wars' }] })];
  const d = {
    categories: [{ id: 'c1', names: [{ lang: 'en', name: 'Military' }, { lang: 'hy', name: 'Ռազմական' }] }],
    notes: [{ layer: 'A', title: 'Sources', text: 'Plutarch' }],
    norm: (s) => s.toLowerCase(),
    name: (ly) => ly.names[0].name,
  };
  eq(['A', 'B'], listRows(layers, { query: '', category: '' }, d));
  eq(['B'], listRows(layers, { query: 'military', category: '' }, d));
  eq(['B'], listRows(layers, { query: 'ռազմական', category: '' }, d));
  eq(['A'], listRows(layers, { query: 'plutarch', category: '' }, d));
  eq(['A'], listRows(layers, { query: 'wars', category: '' }, d));
  eq(['B'], listRows(layers, { query: '', category: 'c1' }, d));
  eq([], listRows(layers, { query: 'zzzz', category: '' }, d));
});

test('layers logic: the count line, the meta line, "+ N more", descriptions of the language', async () => {
  const { countText, metaText, moreText, descriptionsFor, noteCount } = await logic('list');
  eq(['layer', 'layers', 'of 3 layers'], [countText(1, 1), countText(3, 3), countText(1, 3)]);
  const ly = LL('A', 'a', [{ place: 'p1' }, { shape: 's1' }, { place: 'p2' }]);
  eq('330 BCE · 2 places · 1 border', metaText(ly, '330 BCE'));
  eq('1 place', metaText(LL('B', 'b', [{ place: 'p1' }]), ''));
  eq(['+ 4 more', 'Show fewer', '+ 0 more'], [moreText(false, 7), moreText(true, 7), moreText(false, 2)]);
  const texts = [{ lang: 'en', text: 'e' }, { lang: 'hy', text: 'h' }];
  eq(['h'], descriptionsFor({ descriptions: texts }, 'hy').map((d) => d.text));
  eq(['e', 'h'], descriptionsFor({ descriptions: texts }, 'ru').map((d) => d.text));
  eq(['e', 'h'], descriptionsFor({ descriptions: texts }, '').map((d) => d.text));
  const notes = [{ layer: 'A', lang: 'en' }, { layer: 'A', lang: 'hy' }, { layer: 'B', lang: 'en' }];
  eq([2, 1], [noteCount(notes, 'A', ''), noteCount(notes, 'A', 'en')]);
});

test('layers logic: toggleFilter moves a layer between only and hide, and clicking again removes it; setMode sets one state', async () => {
  const { toggleFilter, setMode, triValue } = await logic('filters');
  const st = emptyState();
  const sets = () => [[...st.only], [...st.hide]];
  toggleFilter(st, 'only', 'A');
  eq([['A'], []], sets());
  toggleFilter(st, 'hide', 'A');
  eq([[], ['A']], sets());
  toggleFilter(st, 'hide', 'A');
  eq([[], []], sets());
  setMode(st, 'A', 'only');
  eq(['only', [['A'], []]], [triValue(st, 'A'), sets()]);
  setMode(st, 'A', 'show');
  eq(['show', [[], []]], [triValue(st, 'A'), sets()]);
});

test('layers logic: choosing members: start, toggle, what changed, stop', async () => {
  const { startPick, toggleStaged, stopPick, changes, counts } = await logic('members');
  const st = emptyState(),
    ly = LL('A', 'a', [{ place: 'p1' }, { place: 'p2' }, { shape: 's1' }]);
  startPick(st, ly);
  eq(['A', ['p1', 'p2', 's1']], [st.editing, [...st.staged]]);
  eq({ add: [], remove: [] }, changes(ly, st.staged));
  toggleStaged(st, 'p1');
  toggleStaged(st, 'p3');
  eq({ add: ['p3'], remove: ['p1'] }, changes(ly, st.staged));
  eq(['+1', '−1'], counts(ly, st.staged));
  stopPick(st);
  eq([null, null], [st.editing, st.staged]);
});

test('layers logic: the pick rows are filtered by any name and sorted by the shown name', async () => {
  const { pickRows } = await logic('members');
  const items = [{ id: 'b', names: [{ name: 'Beta' }] }, { id: 'a', names: [{ name: 'Alpha' }, { name: 'Ալֆա' }] }];
  const d = { norm: (s) => s.toLowerCase(), name: (x) => x.names[0].name };
  eq(['a', 'b'], pickRows(items, '', d));
  eq(['a'], pickRows(items, 'ալֆա', d));
  ok(!pickRows(items, 'zz', d).length);
});

test('layers logic: the body of a saved layer', async () => {
  const { layerBody, dateModes } = await logic('form');
  const body = layerBody({
    id: undefined,
    names: [{ lang: 'en', name: 'N' }],
    descriptions: [{ lang: 'en', text: '  a  ' }, { lang: 'hy', text: '   ' }],
    category: '',
    from: null,
    to: null,
    useColor: true,
    custom: null,
    swatch: '#111111',
    fallback: '#000000',
  });
  eq([{ lang: 'en', text: 'a' }], body.descriptions);
  eq([null, '#111111'], [body.category, body.color]);
  eq('#222222', layerBody({ names: [], descriptions: [], useColor: true, custom: '#222222', swatch: '#111111' }).color);
  eq('#000000', layerBody({ names: [], descriptions: [], useColor: true, fallback: '#000000' }).color);
  eq(null, layerBody({ names: [], descriptions: [], useColor: false, swatch: '#111111' }).color);
  eq({ modes: ['none', 'exact'] }, dateModes(null));
  eq({}, dateModes({ mode: 'approx' }));
});
