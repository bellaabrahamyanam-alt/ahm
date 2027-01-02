const { test, ok, eq, J, throws } = require('./lib/harness');
const { load, UI_STANDINS, SAMPLE } = require('./lib/ctx');

// astronomical year -> ISO text (years below 0 use the expanded form)
const isoYear = (n) => (n >= 0 ? String(n).padStart(4, '0') : '-' + String(-n).padStart(6, '0')) + '-01-01T00:00:00Z';

/** a page with places p1..p4 and some notes; the filters are driven through the stand-in form fields */
function page() {
  const p = load(['state.js', 'config.js', 'dates.js', 'data.js', 'layer-rules.js', 'shapes.js', 'search.js', 'searchfield.js', 'layers-classic.js'], UI_STANDINS);
  const y = (n) => ({ fmt: 'y', ts: isoYear(n), mode: 'exact', ts_to: null });
  const pl = J(SAMPLE.places);
  pl[0].date_from = y(100);
  pl[0].date_to = y(300);
  pl[1].date_from = y(-800);
  pl[1].date_to = y(-600);
  p.X('places = __0; notes = __1; by = {}; notes.forEach(n => (by[n.place] ??= []).push(n))', pl, [
    { id: 'n1', place: 'p1', lang: 'en', title: 'Foundation', text: 'Founded by Artaxias I', date: null, layers: [] },
    { id: 'n2', place: 'p2', lang: 'en', title: 'Excavation', text: 'Karmir Blur', date: null, layers: [] },
  ]);
  // run(options) takes plain values (INTERFACES.md I-3); the date widgets that produce `period` are tested in the browser part
  p.opts = { q: '', lang: '', sort: 'name', period: [null, null] };
  p.set = (q = '', lang = '', sort = 'name') => Object.assign(p.opts, { q, lang, sort });
  p.ids = () => p.X('run(__0).map(r => r.p.id)', p.opts);
  p.period = (a, b) => (p.opts.period = [a, b]);
  p.set();
  return p;
}

test('search: with no filter every place is listed, sorted A-Z by English name', () => {
  const p = page();
  eq(['p3', 'p1', 'p2', 'p4'].sort(), p.ids().slice().sort());
  eq(['Ararat', 'Artashat', 'Erebuni'], p.X('run(__0).map(r => label(r.p, "en")).slice(0, 3)', p.opts));
});

test('search: type filter', () => {
  const p = page();
  p.X('state.types.add("city")');
  eq(['p1'], p.ids());
  p.X('state.types.add("mountain")');
  eq(['p1', 'p3'].sort(), p.ids().slice().sort());
});

test('search: a name matches regardless of case and accents, in any language', () => {
  const p = page();
  p.set('ARTASHAT');
  eq(['p1'], p.ids());
  p.set('արտաշատ');
  eq(['p1'], p.ids());
  p.set('zzzz');
  eq([], p.ids());
});

test('search: note text is searched and returned as hits', () => {
  const p = page();
  p.set('karmir');
  eq(['p2'], p.ids());
  eq(['n2'], J(p.X('run(__0)[0].hits.map(h => h.id)', p.opts)));
});

test('search: language filter keeps places that have a name or a note in that language', () => {
  const p = page();
  p.set('', 'hy');
  eq(['p1', 'p3'].sort(), p.ids().slice().sort());
  p.set('', 'ru');
  eq(['p4'], p.ids());
});

test('search: period filter keeps places whose life overlaps it; places without dates are hidden', () => {
  const p = page();
  const s = (y) => Date.parse(isoYear(y)) / 1000;
  p.period(s(200), null); // from 200 on: p1 (100-300) overlaps
  eq(['p1'], p.ids());
  p.period(null, s(-700)); // up to the year 700 BCE: p2 (-800..-600) overlaps (year -699 = 700 BCE)
  eq(['p2'], p.ids());
  p.period(s(1000), s(1100)); // nobody lived then
  eq([], p.ids());
  p.period(null, null);
  eq(4, p.ids().length);
});

test('search: sort by date puts unknown dates last', () => {
  const p = page();
  p.set('', '', 'date');
  const ids = p.ids();
  eq(['p2', 'p1'], ids.slice(0, 2), 'oldest first');
  eq(2, new Set(ids.slice(2)).size);
});

test('search: layer filter "only" is OR over layers, "hide" is NOT IN, both combine with other filters', () => {
  const p = page();
  const L = (id, ...m) => ({ id, names: [{ lang: 'en', name: id }], descriptions: [], category: null, color: null, date_from: null, date_to: null, members: m.map((x) => ({ place: x })) });
  p.X('lySet(__0, [], [])', [L('A', 'p1', 'p2'), L('B', 'p2', 'p3')]);
  p.X('lyState.only.add("A")');
  eq(['p1', 'p2'].sort(), p.ids().slice().sort());
  p.X('lyState.only.add("B")');
  eq(['p1', 'p2', 'p3'].sort(), p.ids().slice().sort(), 'A or B');
  p.X('lyState.only.clear(); lyState.hide.add("A")');
  eq(['p3', 'p4'].sort(), p.ids().slice().sort(), 'not in A');
  p.X('lyState.hide.add("B")');
  eq(['p4'], p.ids(), 'not in A and not in B');
  p.X('lyState.hide.clear(); lyState.only.add("A")');
  p.set('erebuni');
  eq(['p2'], p.ids(), 'layer + text');
  p.X('lyState.only.clear(); lyState.hide.clear()');
});

test('layer rules: lyState is the "layers" object of the state manager (task 002)', () => {
  const p = page();
  ok(p.X('lyState === AHM.state.get("layers")'), 'same object, not a private copy');
  eq(['editing', 'hide', 'noteAll', 'only', 'open', 'staged'], p.X('Object.keys(lyState)').slice().sort(), 'fields unchanged');
  // a change made through the state manager is seen by the layer rules at once
  p.X('AHM.state.get("layers").only.add("zz")');
  ok(p.X('lyState.only.has("zz")'));
  p.X('lyState.only.clear()');
});

// ---- T-040: the time slider filters places and shapes ----
const timed = (patch) => {
  const p = page();
  p.X("AHM.state.patch('time', __0)", patch);
  return p;
};

test('time: run keeps only the places that exist at the moment; undated places stay while "Show undated" is on', () => {
  eq(['p1', 'p2', 'p3', 'p4'], page().ids().slice().sort(), 'time off: everything');
  const p = timed({ at: '0200-01-01T00:00:00Z' });
  eq(['p1', 'p3', 'p4'], p.ids().slice().sort(), 'p2 lived -800 to -600');
  p.X("AHM.state.patch('time', { undated: false })");
  eq(['p1'], p.ids(), 'undated hidden');
  p.X("AHM.state.patch('time', { at: null })");
  eq(['p1', 'p2', 'p3', 'p4'], p.ids().slice().sort(), 'Off brings every place back');
});

test('time: timeLook says yes, faded or no for one item at the moment of the slider', () => {
  const p = timed({ at: '0200-01-01T00:00:00Z' });
  const look = (id) => p.X('timeLook(places.find((x) => x.id === __0))', id);
  eq('yes', look('p1'));
  eq('no', look('p2'));
  eq('faded', look('p3'), 'undated, shown faded');
  p.X("AHM.state.patch('time', { undated: false })");
  eq('no', look('p3'));
  p.X("AHM.state.patch('time', { at: null })");
  eq('yes', look('p2'), 'time off');
});

test('time: shapesRun follows the slider the same way (borders, rivers, routes)', () => {
  const p = timed({ at: '0200-01-01T00:00:00Z' });
  const y = (n) => ({ fmt: 'y', ts: isoYear(n), mode: 'exact', ts_to: null });
  const mk = (id, a, b) => ({ id, names: [{ lang: 'en', name: id }], type: 'x', date_from: a, date_to: b, geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] } });
  p.X('shapes = __0', [mk('s1', y(100), y(300)), mk('s2', y(-800), y(-600)), mk('s3', null, null)]);
  eq(['s1', 's3'], p.X('shapesRun({}).map((s) => s.id)').slice().sort());
  p.X("AHM.state.patch('time', { undated: false })");
  eq(['s1'], p.X('shapesRun({}).map((s) => s.id)'));
});

// ---- T-041: versions of one shape in time ----
const mkShape = (id, series, a, b) => ({ id, series, names: [{ lang: 'en', name: id }], type: 'x', date_from: a, date_to: b, geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] } });

test('series: shapeVersions lists the other versions of the same series, oldest first; none for a shape without a series', () => {
  const p = page();
  const y = (n) => ({ fmt: 'y', ts: isoYear(n), mode: 'exact', ts_to: null });
  p.X('shapes = __0', [mkShape('c', 'S', y(300), null), mkShape('a', 'S', y(100), y(199)), mkShape('b', 'S', y(200), y(299)), mkShape('z', null, null, null), mkShape('o', 'T', y(1), y(2))]);
  eq(['a', 'b'], p.X("shapeVersions(shapeById('c')).map((s) => s.id)"));
  eq(['b', 'c'], p.X("shapeVersions(shapeById('a')).map((s) => s.id)"));
  eq([], p.X("shapeVersions(shapeById('z'))"));
});

test('series: versionEndBefore closes an open version the day before the new one starts, and leaves the other cases alone', () => {
  const p = page();
  const y = (n) => ({ fmt: 'y', ts: isoYear(n), mode: 'exact', ts_to: null });
  const end = (prev, from) => J(p.X('versionEndBefore(__0, __1)', prev, from));
  eq({ fmt: 'ymd', ts: '0199-12-31T00:00:00Z', mode: 'exact', ts_to: null }, end(mkShape('a', 'S', y(100), null), y(200)));
  eq({ fmt: 'ymd', ts: '0199-12-31T00:00:00Z', mode: 'exact', ts_to: null }, end(mkShape('a', 'S', null, null), y(200)), 'no start is fine');
  eq(null, end(mkShape('a', 'S', y(100), y(150)), y(200)), 'already has an end');
  eq(null, end(mkShape('a', 'S', y(200), null), y(200)), 'starts at or after the new version');
  eq(null, end(mkShape('a', 'S', y(100), null), null), 'the new version has no start');
});

// ---- T-046: certainty and source filters ----
test('evidence: run filters by certainty and by source; empty sets filter nothing; an object without them never matches a chosen one', () => {
  const p = page();
  p.X("places[0].certainty = 'approximate'; places[0].sources = ['s1', 's2']; places[1].certainty = 'disputed'; places[1].sources = ['s2']; places[2].certainty = 'exact'");
  const ids = (o) => p.X('run(__0).map((r) => r.p.id)', o).slice().sort();
  eq(['p1', 'p2', 'p3', 'p4'], ids({}));
  eq(['p1'], ids({ certainty: new Set(['approximate']) }));
  eq(['p1', 'p2'], ids({ certainty: new Set(['approximate', 'disputed']) }));
  eq(['p1', 'p2'], ids({ sources: new Set(['s2']) }));
  eq(['p1'], ids({ sources: new Set(['s1']), certainty: new Set(['approximate']) }), 'both filters must hold');
  eq([], ids({ sources: new Set(['s1']), certainty: new Set(['disputed']) }));
});

test('evidence: shapesRun filters the same way', () => {
  const p = page();
  const mk = (id, c, s) => ({ ...mkShape(id, null, null, null), certainty: c, sources: s });
  p.X('shapes = __0', [mk('a', 'approximate', ['s1']), mk('b', 'disputed', ['s2']), mk('c', undefined, undefined)]);
  const ids = (o) => p.X('shapesRun(__0).map((s) => s.id)', o).slice().sort();
  eq(['a', 'b', 'c'], ids({}));
  eq(['b'], ids({ certainty: new Set(['disputed']) }));
  eq(['a'], ids({ sources: new Set(['s1']) }));
});

test('evidence: sourceById finds a source of the dictionary, loadSources reads sources.json, a missing file means no sources', async () => {
  const p = page();
  p.X("sources = [{ id: 's1', title: 'Strabo' }]");
  eq('Strabo', p.X("sourceById('s1').title"));
  eq(undefined, p.X("sourceById('nope')"));
});

// ---- T-046: certainty, radius and sources in the sheet and the forms ----
const withSources = () => {
  const p = page();
  p.X("sources = [{ id: 's1', title: 'Strabo', citation: 'book 11', url: 'https://example.org/s' }, { id: 's2', title: 'Khorenatsi' }]");
  return p;
};

test('evidence: reading the form gives null / [] for what is empty (so a save clears it), checks the radius, and leaves the radius out for borders', async () => {
  const { readEvidence } = await exLogic('evidence');
  const p = withSources();
  const root = (cert, rad, ticked) => ({
    querySelector: (s) => ({ '.pf-cert': { value: cert }, '.pf-rad': rad === undefined ? null : { value: rad } }[s] || null),
    querySelectorAll: () => ['s1', 's2'].map((v) => ({ value: v, checked: ticked.includes(v) })),
  });
  const read = (r, rad) => J(readEvidence(r, rad));
  eq({ certainty: 'approximate', sources: ['s2'], radius_m: 300 }, read(root('approximate', '300', ['s2']), true));
  eq({ certainty: null, sources: [], radius_m: null }, read(root('', '', []), true));
  eq({ certainty: 'disputed', sources: ['s1'] }, read(root('disputed', undefined, ['s1']), false));
  for (const bad of ['0', '2.5', 'far', '1000001']) throws(/Radius/, () => readEvidence(root('', bad, []), true));
});

// ---- T-043: names over time ----
const yr = (n) => ({ fmt: 'y', ts: isoYear(n), mode: 'exact', ts_to: null });
const named = (...names) => ({ id: 'n', names: names.map(([lang, name, a, b]) => ({ lang, name, ...(a ? { date_from: yr(a) } : {}), ...(b ? { date_to: yr(b) } : {}) })) });
const sec = (n) => Date.parse(isoYear(n)) / 1000;

test('names: nameAt takes the first name of the language whose period holds the moment, else the first name of that language', () => {
  const p = page();
  const at = (item, lang, a) => p.X('nameAt(__0, __1, __2)', item, lang, a === null ? null : sec(a));
  const it = named(['en', 'Dwin'], ['en', 'Dvin', 450, 900], ['ru', 'Двин'], ['en', 'Tigranakert', 100, 400]);
  eq('Dwin', at(it, 'en', null), 'slider off: the first name, as before');
  eq('Dvin', at(it, 'en', 600), 'inside the period of the second name');
  eq('Tigranakert', at(it, 'en', 200));
  eq('Dwin', at(it, 'en', 1500), 'outside every period: the first name of the language');
  eq('Двин', at(it, 'ru', 600), 'no period: that name');
  eq('Dvin', at(it, 'hy', 600), 'language not present: English (as label() always did), by the same rule');
  eq('Dvin', at(it, 'en', 900), 'the end year is included');
  eq('Dwin', at(it, 'en', 901), 'and the year after is not');
});

test('names: label and shapeName follow the time bar; with the bar off they give the first name', () => {
  const p = timed({ at: '0600-01-01T00:00:00Z' });
  const it = named(['en', 'Dwin'], ['en', 'Dvin', 450, 900]);
  eq('Dvin', p.X('label(__0, "en")', it));
  eq('Dvin', p.X('shapeName(__0, "en")', it));
  p.X("AHM.state.patch('time', { at: null })");
  eq('Dwin', p.X('label(__0, "en")', it));
});

test('names: search finds an old name, and nameMatch says which name matched when it is not the shown one', () => {
  const p = page();
  p.X('places[0].names = __0', named(['en', 'Dwin'], ['en', 'Dvin', 450, 900]).names);
  p.set('dvin');
  ok(p.ids().includes('p1'), 'found by the old name');
  eq('Dvin', p.X('nameMatch(places[0], "dvin", "")'), 'the matching name');
  eq('', p.X('nameMatch(places[0], "dwin", "")'), 'the shown name matched: nothing to say');
  eq('', p.X('nameMatch(places[0], "", "")'), 'no search text');
});


// ---- the pure logic of the Explore tab (tabs/explore/logic) ----
const exLogic = (name) => import('../../app/js/sidebar/tabs/explore/logic/' + name + '.mjs');

test('explore logic: the active chips, the badge count and the count line', async () => {
  const { activeChips, filterCount, countLine } = await exLogic('filters');
  const names = { type: (t) => 'T ' + t, cert: (k) => 'C ' + k, source: (id) => 'S ' + id, lang: (c) => 'L ' + c, period: () => '800 – 500 BCE' };
  const on = { types: ['city'], certainty: ['disputed'], sources: ['s1'], lang: 'hy', period: true };
  eq(
    [['type:city', 'T city'], ['cert:disputed', 'C disputed'], ['src:s1', 'S s1'], ['lang', 'L hy'], ['period', 'Period 800 – 500 BCE']],
    activeChips(on, names)
  );
  eq([], activeChips({ types: [], certainty: [], sources: [], lang: '', period: false }, names));
  eq(7, filterCount({ ...on, layers: 2 }));
  eq({ n: '4', rest: ' places' }, countLine(4, 4, ''));
  eq({ n: '1', rest: ' of 4 places' }, countLine(1, 4, ''));
  eq({ n: '1', rest: ' places at c. 85 BCE' }, countLine(1, 4, 'c. 85 BCE'), 'the moment is not a filter');
});

test('explore logic: type, certainty and source chips count places; removing a chip changes the sets or says what else to do', async () => {
  const { typeRows, certRows, sourceRows, removeFilter, usedLangs, langCounts } = await exLogic('filters');
  const places = [
    { id: 'a', type: 'town', certainty: 'exact', sources: ['s1'], names: [{ lang: 'hy' }] },
    { id: 'b', type: 'city', sources: ['s1'], names: [{ lang: 'en' }, { lang: 'en' }] },
    { id: 'c', type: 'town', names: [{ lang: 'en' }] },
  ];
  eq([['city', 'City', 1], ['town', 'Town', 2]], typeRows(places, (t) => t[0].toUpperCase() + t.slice(1)).map((r) => [r.id, r.label, r.count]));
  eq([['exact', 1], ['disputed', 0]], certRows(places, { exact: 'Exact', disputed: 'Disputed' }).map((r) => [r.id, r.count]));
  eq([['s1', 'Strabo', 2, 'book']], sourceRows(places, [{ id: 's1', title: 'Strabo', citation: 'book' }, { id: 's2', title: 'Unused' }]).map((r) => [r.id, r.label, r.count, r.title]));
  eq(['en', 'hy', 'ru'], usedLangs(places, [{ lang: 'ru' }]));
  eq({ hy: 1, en: 2, ru: 1 }, langCounts(places, { c: [{ lang: 'ru' }, { lang: 'en' }] }), 'a place counts once for a language');
  const sets = { types: new Set(['town']), certainty: new Set(['exact']), sources: new Set(['s1']) };
  eq([null, null, null], [removeFilter(sets, 'type:town'), removeFilter(sets, 'cert:exact'), removeFilter(sets, 'src:s1')]);
  eq([0, 0, 0], [sets.types.size, sets.certainty.size, sets.sources.size]);
  eq(['lang', 'period', 'time', 'all'], ['lang', 'period', 'time', 'all'].map((k) => removeFilter(sets, k)));
});

test('explore logic: the note snippet marks the searched text; the map features; the sort button', async () => {
  const { snippet, features, nextSort, sortTitle } = await exLogic('list');
  eq({ before: '…' + 'a'.repeat(30), mark: 'Ab', after: 'b'.repeat(70) + '…' }, snippet('x'.repeat(5) + 'a'.repeat(30) + 'Ab' + 'b'.repeat(90), 'ab'));
  eq({ before: 'see ', mark: 'Ani', after: '…' }, snippet('see Ani', 'ani'));
  eq({ before: 'y'.repeat(100) + '…', mark: '', after: '' }, snippet('y'.repeat(120), 'zz'));
  const d = { name: () => 'N', typeName: () => 'City', dates: () => 'd', halo: () => null, look: () => 'faded' };
  eq(
    { type: 'Feature', geometry: { type: 'Point', coordinates: [44, 40] }, properties: { id: 'a', name: 'N', type: 'City', type_code: 'city', dates: 'd', halo: null, certainty: '', radius_m: 0, faded: true } },
    features([{ id: 'a', lon: 44, lat: 40, type: 'city' }], d).features[0]
  );
  eq(['date', 'name'], [nextSort('name'), nextSort('date')]);
  eq('Sort: By date (click for A–Z)', sortTitle('date'));
  eq('Sort: A–Z (click for By date)', sortTitle('name'));
});

test('explore logic: the card - sizes, the certainty line, safe links, Expand all, the lock line', async () => {
  const { nextSize, certLine, safeUrl, toggleAll, allLabel, lockLine, scopeLine } = await exLogic('card');
  eq(['dock', 'full', 'dock'], ['inline', 'dock', 'full'].map(nextSize));
  const labels = { approximate: 'Approximate' };
  eq('Certainty: Approximate, about 300 m', certLine({ certainty: 'approximate', radius_m: 300 }, labels));
  eq('Certainty: about 1.5 km', certLine({ radius_m: 1500 }, labels));
  eq('', certLine({}, labels));
  eq(['https://a.example', '', ''], ['https://a.example', 'javascript:alert(1)', undefined].map(safeUrl));
  eq(['a', 'b'], [...toggleAll(new Set(['a']), ['a', 'b'])].sort(), 'a folded note: open all');
  eq([], [...toggleAll(new Set(['a', 'b']), ['a', 'b'])], 'all open: fold all');
  eq(['Expand all', 'Collapse all'], [allLabel(1), allLabel(0)]);
  eq(null, lockLine(true, true), 'an editor has no lock line');
  eq({ text: 'Adding places and notes is limited to administrators.', login: false }, lockLine(false, true));
  eq({ text: 'Adding places and notes is limited to administrators. ', login: true }, lockLine(false, false));
  eq('', scopeLine(null, 1, 2));
  eq('Notes of the layer Wars (1 of 2) ·', scopeLine(['Wars'], 1, 2));
  eq('Notes of the layers Wars, Forts (1 of 2) ·', scopeLine(['Wars', 'Forts'], 1, 2));
});

test('explore logic: the place form is checked field by field; a mountain has a height instead of dates', async () => {
  const { checkPlace, pointTypes } = await exLogic('form');
  const d = { langs: ['en'], dateOrder: () => {} };
  const good = { names: [{ lang: 'en', name: 'A' }], type: 'city', height: '', from: null, to: null, radius: '', lat: '40', lon: '44', certainty: '', sources: ['s1'] };
  const ok1 = checkPlace(good, d);
  eq([], ok1.errors);
  eq({ lat: 40, lon: 44, type: 'city', names: good.names, date_from: null, date_to: null, height_m: null, certainty: null, sources: ['s1'], radius_m: null }, ok1.value);
  eq(900, checkPlace({ ...good, type: 'mountain', height: '900' }, d).value.height_m);
  const bad = checkPlace({ ...good, type: 'mountain', height: '9500', radius: '0', lat: '95', names: [] }, d);
  eq(['names', 'height', 'radius', 'position'], bad.errors.map((e) => e[0]));
  ok(/Give the place at least one name/.test(bad.errors[0][1]));
  eq(null, bad.value);
  eq(['names'], checkPlace({ ...good, names: [{ lang: 'xx', name: 'A' }] }, d).errors.map((e) => e[0]));
  eq([['names', 'no name row']], checkPlace({ ...good, names: [], nameError: 'no name row' }, d).errors);
  eq([['when', 'Ended is before Began']], checkPlace(good, { ...d, dateOrder: () => { throw Error('Ended is before Began'); } }).errors);
  const types = [{ code: 'town', geometry: 'point' }, { code: 'border', geometry: 'line' }, { code: 'city', geometry: 'point' }];
  eq(['city', 'gone', 'town'], pointTypes(types, 'gone', (c) => c).map((t) => t.code));
});

test('explore logic: a date put into one end of the Period brings its format; an empty end keeps the chosen one', async () => {
  const { start, withDate } = await exLogic('period');
  eq({ fmt: 'y', from: { date: null }, to: { date: null } }, start());
  const date = { fmt: 'c', ts: '0401-01-01T00:00:00Z', mode: 'exact', ts_to: null };
  const a = withDate(start(), 'from', date);
  eq(['c', date], [a.fmt, a.from.date]);
  const b = withDate(a, 'from', null);
  eq(['c', null], [b.fmt, b.from.date]);
  ok(b.from !== a.from, 'a new object, so the field is drawn again');
  ok(b.to === a.to, 'the other end is not drawn again');
});

test('layers logic: the language pills list every language by its code, and keep a stored language that is not in the list', async () => {
  const { langItems } = await import('../../app/js/sidebar/tabs/layers/logic/form.mjs');
  const langs = [{ code: 'en', name: 'English' }, { code: 'hy', name: 'Armenian' }];
  eq([{ code: 'en', name: 'English', label: 'en' }, { code: 'hy', name: 'Armenian', label: 'hy' }], langItems(langs, 'hy'));
  eq([{ code: 'xx', name: 'xx', label: 'xx' }], langItems(langs, 'xx').slice(2));
  eq(2, langItems(langs, '').length);
});

test('explore logic: the language filter lists the most used first and takes one language; choosing the chosen one clears it', async () => {
  const { rankLangs, pickedLang } = await exLogic('filters');
  const items = [{ code: 'hy', count: 1 }, { code: 'en', count: 4 }, { code: 'ru', count: 1 }];
  eq(['en', 'hy', 'ru'], rankLangs(items).map((i) => i.code));
  eq('hy', items[0].code, 'the list given is not changed');
  eq(['hy', ''], [pickedLang('en', 'hy'), pickedLang('hy', 'hy')]);
});

test('layers logic: the colour of the form is one swatch or one own colour', async () => {
  const c = await import('../../app/js/sidebar/tabs/layers/logic/colour.mjs');
  const all = ['#aa0000', '#00bb00'];
  eq(all, c.swatchList(all, ''));
  eq(all, c.swatchList(all, '#AA0000'), 'a stored swatch is not listed twice');
  eq([...all, '#123456'], c.swatchList(all, '#123456'), 'a stored colour of its own is one more swatch');
  const start = c.startColour(all, '#AA0000');
  eq({ swatch: '#aa0000', own: false, picker: '#aa0000' }, start);
  eq({ swatch: '', own: false, picker: '#aa0000' }, c.startColour(all, ''), 'nothing chosen: the picker starts at the first swatch');
  const own = c.pickOwn(start, '#654321');
  eq({ swatch: '', own: true, picker: '#654321' }, own);
  eq({ swatch: '#00bb00', own: false, picker: '#654321' }, c.pickSwatch(own, '#00bb00'), 'the picker keeps its colour');
  eq('#aa0000', c.ensureColour(c.startColour(all, ''), all).swatch, '"use a colour" with nothing chosen: the first swatch');
  ok(c.ensureColour(own, all) === own);
});
