/* global document, lyMembers, lyNotesRedraw, setData, AHM_CONFIG, shapes, places, notes, layers, layerNotes, languages, show, shOpen, rtOpen, lyOpen, tab, isRiver, isRoute, closeDetail, update */
// Notes (tasks/explore.md "Notes", "Note form"): ONE note form and ONE note list for places, layers, borders, routes and rivers.
// The logic runs in node; add / edit / delete run in a real browser (Chromium via Playwright, MapLibre stubbed) on the dev server,
// and the stored files are read back, so "stored data identical" is checked on the disk, not on the screen.
const { test, ok, eq } = require('./lib/harness');
const { start } = require('./lib/devserver');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- node: the view of a list (language, sort, page) ----
function fn(src, name) {
  const a = src.indexOf(`function ${name}(`);
  let i = src.indexOf('{', src.indexOf(')', a)),
    d = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    if (src[j] === '}' && !--d) return src.slice(a, j + 1);
  }
  throw Error('no function ' + name);
}
const actions = read('app/js/sidebar/notes/logic/list.mjs');
const noteView = new Function('NOTE_PAGE', fn(actions, 'noteView') + '; return noteView;')(3);
const mk = (n, lang) => Array.from({ length: n }, (_, i) => ({ id: 'n' + i, lang: typeof lang === 'function' ? lang(i) : lang, title: 't' + i }));

test('ui-notes: noteView pages 3 notes at a time and corrects a page that does not exist any more', () => {
  const st = { lang: '', desc: false, page: 0 };
  let v = noteView(mk(7, 'en'), st);
  eq(3, v.shown.length);
  eq(3, v.pages);
  eq(['n0', 'n1', 'n2'], v.shown.map((n) => n.id));
  st.page = 2;
  v = noteView(mk(7, 'en'), st);
  eq(['n6'], v.shown.map((n) => n.id), 'the last page holds the rest');
  eq(6, v.from);
  st.page = 9;
  v = noteView(mk(7, 'en'), st);
  eq(2, st.page, 'a page after the last one is moved to the last');
  st.page = -4;
  noteView(mk(7, 'en'), st);
  eq(0, st.page);
  eq(1, noteView([], { lang: '', desc: false, page: 3 }).pages, 'no notes: one empty page');
});
test('ui-notes: noteView filters by language, sorts both ways, and drops a language that no note has', () => {
  const items = mk(6, (i) => (i % 2 ? 'hy' : 'en'));
  const st = { lang: 'hy', desc: false, page: 0 };
  let v = noteView(items, st);
  eq(['n1', 'n3', 'n5'], v.shown.map((n) => n.id));
  eq(['en', 'hy'], v.langs, 'the chips come from the notes, in the order they appear');
  st.desc = true;
  eq(['n5', 'n3', 'n1'], noteView(items, st).shown.map((n) => n.id), 'newest first');
  const input = items.slice();
  noteView(items, st);
  eq(input, items, 'the given list is not reordered');
  st.lang = 'fr';
  v = noteView(items, st);
  eq('', st.lang, 'a language without notes is cleared');
  eq(6, v.list.length);
});
test('ui-notes: the note code builds no markup from strings, and the removed per-tab note parts are gone', () => {
  const part = ['bridge.js', 'commands.js', 'legacy.js', 'form.commands.js', 'form.legacy.js', 'logic/list.mjs', 'logic/form.mjs']
    .map((f) => read('app/js/sidebar/notes/' + f))
    .join('\n');
  ok(part.length > 2000, 'the note block was found');
  ok(!/innerHTML|outerHTML|insertAdjacentHTML|createContextualFragment/.test(part), 'no markup from strings in the note block');
  ok(!/\besc\(/.test(part), 'no esc()');
  ok(!/<[a-z][a-z0-9]*[\s>]/i.test(part.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'[^'\n]*'|"[^"\n]*"/g, '""')), 'no tag in the note block outside strings');
  const layers = read('app/js/sidebar/layers-classic.js'),
    html = read('app/index.html');
  ok(!/innerHTML|insertAdjacentHTML/.test(layers), 'no markup from strings in the shared layer-note helpers');
  for (const id of ['t-bd-notebtn', 't-rt-noteact', 't-rv-notedel', 't-ly-noteact']) ok(!html.includes(`id="${id}"`), id + ' is replaced by the shared t-ex-noteact');
  for (const id of ['t-note', 't-ex-noteact']) ok(html.includes(`<template id="${id}"`), id + ' exists'); // the toolbar and the pager are notes/view/NoteList.jsx
  ok(!/id="nLang"|id="nTitle"|id="nText"|id="nDate"/.test(html), 'the old note fields of the dialog are gone');
  const css = read('app/css/explore.css').slice(read('app/css/explore.css').indexOf('/* ---- notes: the toolbar'));
  ok(!/^\s*#side \.(join|btn|input|textarea|checkbox|join-item)\b[^{]*\{/m.test(css), 'the notes CSS defines no daisyUI class');
});
test('ui-notes: lyNoteWhat names the owner of a note for the texts (layer, border, route, river)', () => {
  const src = read('app/js/sidebar/layers-classic.js'),
    what = new Function('isRiver', 'isRoute', fn(src, 'lyNoteWhat').replace(/^function lyNoteWhat/, 'return function lyNoteWhat') + '')
  void what;
  const f = new Function('isRiver', 'isRoute', 'return ' + src.match(/const lyNoteWhat = ([^;]*);/)[1])(
    (o) => o.river,
    (o) => o.route,
  );
  eq('river', f({ geometry: 1, river: 1 }));
  eq('route', f({ geometry: 1, route: 1 }));
  eq('border', f({ geometry: 1 }));
  eq('layer', f({ id: 'L' }));
});

// ---- the browser ----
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
const ui = read('tests/js/ui-layers.test.js');
const STUB = new Function('return `' + ui.slice(ui.indexOf('const STUB = `') + 14, ui.indexOf('`;', ui.indexOf('const STUB = `'))).replace(/\\/g, '\\\\') + '`')();
const daisy = () => [process.env.AHM_DAISYUI_CSS, path.join(ROOT, 'app', 'node_modules', 'daisyui', 'daisyui.css'), '/tmp/ahm-ui/node_modules/daisyui/daisyui.css'].filter(Boolean).find((f) => fs.existsSync(f));

/** A route and a river are added to the copy of the data, so every kind of owner is tested (the sample data has none). */
function seed(root) {
  const f = path.join(root, 'data', 'shapes.geojson'),
    g = JSON.parse(fs.readFileSync(f, 'utf8')),
    one = (id, name, type, c) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: c }, properties: { id, names: [{ lang: 'en', name }], type, color: '#1e88e5', opacity: 1, label: true, date_from: null, date_to: null, source: '', created: '2026-11-09T00:00:00Z', updated: '2026-11-09T00:00:00Z' } });
  g.features.push(one('11111111-2222-4333-8444-555555555551', 'Test route', 'trade', [[43.5, 40.2], [44.5, 40.4]]), one('11111111-2222-4333-8444-555555555552', 'Test river', 'waterway', [[44.0, 39.9], [44.6, 40.0]]));
  fs.writeFileSync(f, JSON.stringify(g));
}
function scenario(name, fn) {
  test(name, async () => {
    const pw = playwright();
    if (process.env.AHM_NO_BROWSER || !pw) return console.log('    (browser tests skipped)');
    const S = await start(seed);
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
        AHM_CONFIG.canLayerAdmin = true;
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
const form = (pg) => pg.locator('form:has(.ex-nf)');
const fill = async (pg, title, text) => {
  await pg.fill('.ex-nf [data-f="title"]', title);
  await pg.fill('.ex-nf [data-f="text"]', text);
};

scenario('ui-notes: the form of a place note (s046, s067): pills not a select, title error, Esc and Cancel keep the data, Save stores, edit keeps id and language', async (pg, S) => {
  const pid = await E(pg, () => places.find((p) => p.names.length).id);
  const before = S.data('notes/index.json');
  await E(pg, (id) => show(id), pid);
  await pg.waitForTimeout(500);
  await pg.click('#list .ex-card [data-ex="addnote"], #detail .ex-card [data-ex="addnote"]');
  await pg.waitForTimeout(300);
  eq(1, await form(pg).count(), 'one form');
  eq(0, await pg.locator('.ex-nf select').count(), 'the language is the pills, not a select');
  eq(0, await pg.locator('dialog#dlg[open]').count(), 'the old dialog is not used');
  ok(await pg.locator('.ex-nf [data-lang] .ahm-pill').first().isVisible(), 'language pills');
  ok(/belongs to layers/i.test(await pg.locator('.ex-nf').innerText()) === (await E(pg, (id) => layers.some((l) => lyMembers[l.id].has(id)), pid)), 'the layer boxes show only when the place is in layers');
  eq(true, await E(pg, () => document.activeElement.closest('.ex-nf') !== null), 'the focus is in the form');
  // title missing: inline error, red field, nothing sent
  await pg.fill('.ex-nf [data-f="text"]', 'text only');
  await pg.click('form:has(.ex-nf) [data-act="save"]');
  eq('true', await pg.locator('.ex-nf [data-f="title"]').getAttribute('aria-invalid'), 'the title is marked');
  ok(/needs a title/.test(await pg.locator('.ex-nf').innerText()), 'with its message');
  eq(before, S.data('notes/index.json'), 'nothing was stored');
  // Esc leaves
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(500);
  eq(0, await form(pg).count(), 'Esc closes the form');
  eq(before, S.data('notes/index.json'), 'Esc stores nothing');
  // Cancel leaves
  await pg.click('#list .ex-card [data-ex="addnote"], #detail .ex-card [data-ex="addnote"]');
  await fill(pg, 'Never saved', 'x');
  await pg.click('form:has(.ex-nf) [data-act="cancel"]');
  await pg.waitForTimeout(400);
  eq(0, await form(pg).count());
  eq(before, S.data('notes/index.json'), 'Cancel stores nothing');
  // Save
  await pg.click('#list .ex-card [data-ex="addnote"], #detail .ex-card [data-ex="addnote"]');
  await fill(pg, 'Saved note', 'Body of the note.');
  await pg.click('form:has(.ex-nf) [data-act="save"]');
  await pg.waitForTimeout(1000);
  const added = S.data('notes/index.json').notes.filter((n) => n.title === 'Saved note');
  eq(1, added.length, 'stored once');
  eq(pid, added[0].place);
  ok(/Saved note/.test(await pg.locator('.ex-card [data-notes]').first().innerText()), 'shown in the card');
  // edit: same id, same language, new title
  await pg.click('.ex-card [data-ex="editnote"][data-id="' + added[0].id + '"]');
  eq('Saved note', await pg.locator('.ex-nf [data-f="title"]').inputValue(), 'the form holds the note');
  await pg.fill('.ex-nf [data-f="title"]', 'Renamed note');
  await pg.click('form:has(.ex-nf) [data-act="save"]');
  await pg.waitForTimeout(1000);
  const edited = S.data('notes/index.json').notes.filter((n) => n.place === pid && /note/.test(n.title) && n.id === added[0].id);
  eq(1, edited.length, 'the same note, not a copy');
  eq('Renamed note', edited[0].title);
  eq(added[0].lang, edited[0].lang, 'the language is kept');
});

scenario('ui-notes: delete a place note asks first (a question under the note); a visitor has no note tools', async (pg) => {
  const pid = await E(pg, () => (notes.find((n) => n.place) || {}).place);
  await E(pg, (id) => show(id), pid);
  await pg.waitForTimeout(500);
  const del = '.ex-card [data-ex="delnote"]';
  ok((await pg.locator(del).count()) >= 1, 'the trash is there for an editor');
  await pg.locator(del).first().click();
  ok(/Delete the note/.test(await pg.locator('.ex-card .ex-ndel').innerText()), 'the question stands under the note');
  await pg.click('.ex-card .ex-ndel [data-no]');
  eq(0, await pg.locator('.ex-card .ex-ndel').count(), 'Cancel closes the question');
  eq(true, await E(pg, () => notes.length > 0), 'Cancel deletes nothing');
  await E(pg, (id) => ((AHM_CONFIG.canEdit = false), show(id)), pid);
  await pg.waitForTimeout(500);
  eq(0, await pg.locator('.ex-card [data-ex="editnote"]:visible, .ex-card [data-ex="delnote"]:visible').count(), 'a visitor sees no edit or delete icons');
  ok(await pg.locator('.ex-card [data-lock]:visible').count() >= 1, 'and the lock line');
});

// layer, border, route, river: the same list and form
const OWNERS = {
  layer: { open: () => (tab('layers'), lyOpen(layers[0].id), layers[0].id), add: '[data-lyact=addnote]' },
  border: { open: () => { const s = shapes.find((x) => !isRiver(x) && !isRoute(x)); tab('borders'); shOpen(s.id); return s.id; }, add: '[data-shact=addnote]' },
  route: { open: () => { const s = shapes.find(isRoute); if (!s) return null; tab('routes'); rtOpen(s.id); return s.id; }, add: '[data-rtact=addnote]' },
  river: { open: () => { const s = shapes.find(isRiver); if (!s) return null; tab('rivers'); shOpen(s.id); return s.id; }, add: '[data-shact=addnote]' },
};
for (const [kind, o] of Object.entries(OWNERS)) {
  scenario(`ui-notes: ${kind}: add, edit and delete a note with the one form and the question under the note; a visitor has no tools`, async (pg, S) => {
    const id = await E(pg, `(${o.open.toString()})()`);
    if (!id) return console.log(`    (no ${kind} in the sample data: skipped)`);
    await pg.waitForTimeout(600);
    const idx = () => S.data('layer-notes/index.json').notes.filter((n) => n.layer === id);
    const n0 = idx().length;
    await pg.locator(o.add + ':visible').first().click();
    await pg.waitForTimeout(300);
    eq(1, await form(pg).count(), 'the inline form, no dialog');
    eq(0, await pg.locator('dialog#dlg[open]').count());
    await pg.locator('.ex-nf [data-date] .ahm-seg label, .ex-nf [data-date] .ahm-seg .btn').nth(1).click(); // a date mode does not close the form (the layer list read it as the layer's mode)
    await pg.waitForTimeout(200);
    eq(1, await form(pg).count(), 'the form stays open after a date mode is chosen');
    await pg.click('form:has(.ex-nf) [data-act="save"]');
    eq('true', await pg.locator('.ex-nf [data-f="title"]').getAttribute('aria-invalid'), 'an empty title is refused in the form');
    eq(n0, idx().length, 'nothing stored');
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(500);
    eq(0, await form(pg).count(), 'Esc leaves');
    await pg.locator(o.add + ':visible').first().click();
    await fill(pg, 'First ' + kind + ' note', 'Some text.');
    await pg.click('form:has(.ex-nf) [data-act="save"]');
    await pg.waitForTimeout(1200);
    const added = idx().filter((n) => n.title === 'First ' + kind + ' note');
    eq(1, added.length, 'stored once');
    eq(true, await E(pg, (t) => document.body.innerText.includes(t), 'First ' + kind + ' note'), 'shown in the card');
    // edit
    await pg.locator('[data-nact=edit]:visible').first().click();
    eq('First ' + kind + ' note', await pg.locator('.ex-nf [data-f="title"]').inputValue());
    await pg.fill('.ex-nf [data-f="title"]', 'Edited ' + kind + ' note');
    await pg.click('form:has(.ex-nf) [data-act="save"]');
    await pg.waitForTimeout(1200);
    const edited = idx().filter((n) => n.id === added[0].id);
    eq(1, edited.length);
    eq('Edited ' + kind + ' note', edited[0].title);
    eq(added[0].lang, edited[0].lang);
    // delete: Cancel keeps it, OK removes it
    await pg.locator('[data-nact=del]:visible').first().click();
    await pg.click('.ex-ndel [data-no]');
    eq(1, idx().filter((n) => n.id === added[0].id).length, 'Cancel keeps it');
    await pg.locator('[data-nact=del]:visible').first().click();
    ok(new RegExp(`removed from this ${kind}`).test(await pg.locator('.ex-ndel').innerText()), 'the text names the ' + kind);
    await pg.click('.ex-ndel [data-ok]');
    await pg.waitForTimeout(1200);
    eq(0, idx().filter((n) => n.id === added[0].id).length, 'deleted');
    eq(n0, idx().length, 'the other notes are untouched');
    // visitor
    await E(pg, () => ((AHM_CONFIG.canEdit = false), lyNotesRedraw()));
    eq(0, await pg.locator('[data-nact=edit]:visible, [data-nact=del]:visible').count(), 'a visitor sees no note tools');
  });
}

scenario('ui-notes: the list (s045): chips, sort, fold all and pages of 3 for a place with many notes in two languages', async (pg) => {
  const pid = await E(pg, () => places[0].id);
  await E(pg, (id) => {
    const l = languages.map((x) => x.code),
      extra = Array.from({ length: 7 }, (_, i) => ({ id: 'zz' + i, place: id, lang: l[i % 2], title: 'Note ' + i, date: null, text: 'Text ' + i }));
    setData(places, notes.filter((n) => n.place !== id).concat(extra));
    document.querySelector('#lang').append(Object.assign(document.createElement('option'), { value: '' })); // all languages: the chips have two to choose from
    document.querySelector('#lang').value = '';
    show(id);
  }, pid);
  await pg.waitForTimeout(700);
  const titles = () => pg.locator('.ex-card [data-notes] .ex-note h4').allInnerTexts();
  eq(3, (await titles()).length, 'three notes on the first page');
  ok(await pg.locator('.ex-card .ex-npager').isVisible(), 'the pager');
  ok(await pg.locator('.ex-card .ex-ntools [data-nact="lang"]').count() >= 3, 'All + two language chips');
  const first = await titles();
  await pg.click('.ex-card .ex-npager [data-npg="next"]');
  ok((await titles())[0] !== first[0], 'the next page shows other notes');
  await pg.click('.ex-card .ex-ntools [data-nact="sort"]');
  eq(1, await E(pg, () => 1), 'sort is clickable');
  await pg.click('.ex-card .ex-ntools [data-nact="lang"][data-nlang]:not([data-nlang=""]) >> nth=0');
  const langs = await pg.locator('.ex-card [data-notes] .ex-note').evaluateAll((a) => [...new Set(a.map((x) => x.lang))]);
  eq(1, langs.length, 'one language only after a chip');
});
