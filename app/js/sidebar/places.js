// Sidebar places: filters and the result list, the selected point, place details and their long notes.
// The Explore markup is static (index.html, regions tab-explore and tpl-explore): this part only clones templates, fills them and toggles `hidden`.
/** The three parts of a search hit: the text before, the hit, the text after (the row template puts the hit in <mark>). */
const markParts = (t, q) => {
  const i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return { pre: t.slice(0, 100) + '…', hit: '', post: '' };
  const a = Math.max(0, i - 30);
  return { pre: (a ? '…' : '') + t.slice(a, i), hit: t.slice(i, i + q.length), post: t.slice(i + q.length, i + q.length + 70) + '…' };
};
const exIcons = new Map(); // type symbols as data URLs, drawn once
/** The map symbol of a type as an <img> element. */
function exIcon(type, px) {
  const k = type + ':' + px;
  if (!exIcons.has(k)) exIcons.set(k, iconCanvas(type, px, 2).toDataURL());
  const img = document.createElement('img');
  img.alt = '';
  img.width = img.height = px;
  img.src = exIcons.get(k);
  return img;
}
/** The state block that replaces the list: kind = loading | error | empty, or '' to show the list again. */
function exState(kind, text) {
  if (typeof kit === 'undefined') return;
  const box = $('#exState');
  if (!kind) box.replaceChildren();
  else if (kind === 'empty') box.replaceChildren(kit.fill(kit.tpl('t-ex-empty'), { title: 'No places match.', text: 'Try fewer filters.' }));
  else kit.state(box, kind, text, kind === 'error' ? () => location.reload() : undefined);
  $('#list').hidden = !!kind;
}
// ---- filters and results ----
let exLang = null; // the language filter node of the kit (chips and the "+N" picker)
const exLangSel = () => (exLang ? exLang.selected() : []);
/** The language chips with counts of places (names or notes in that language); `keep` = the codes that stay selected. */
function fillLangs(keep = exLangSel()) {
  if (typeof kit === 'undefined') return;
  const cnt = {};
  places.forEach((p) => new Set([...p.names.map((n) => n.lang), ...(by[p.id] || []).map((n) => n.lang)]).forEach((l) => (cnt[l] = (cnt[l] || 0) + 1)));
  exLang = fields.langFilter(
    Object.keys(cnt).sort().map((code) => ({ code, name: code, count: cnt[code] })),
    keep.filter((c) => cnt[c]),
    5,
  );
  $('#langFilter').replaceChildren(exLang);
  exLangSync();
}
/** #lang keeps the value the other tabs read: the one chosen language, or '' for none or several. */
function exLangSync() {
  const s = exLangSel();
  $('#lang').value = s.length === 1 ? s[0] : '';
}
/** One filter chip: text, count, pressed state and an optional type symbol. */
function exChip(n, text, count, on, icon) {
  kit.fill(n, { text, n: count });
  n.classList.toggle('btn-primary', on);
  n.setAttribute('aria-pressed', String(on));
  const ic = n.querySelector('[data-icon]');
  ic.hidden = !icon;
  if (icon && ic.dataset.t !== icon) {
    ic.dataset.t = icon;
    ic.replaceChildren(exIcon(icon, 14));
  }
}
function fillTypes() {
  if (typeof kit === 'undefined') return;
  const c = {},
    l = $('#lang').value;
  places.forEach((p) => (c[p.type] = (c[p.type] || 0) + 1));
  const codes = Object.keys(c).sort((a, b) => typeLabel(a, l).localeCompare(typeLabel(b, l)));
  kit.list($('#typeChips'), codes.map((t) => ({ id: t })), 't-ex-chip', (n, it) => exChip(n, typeLabel(it.id, l), c[it.id], state.types.has(it.id), it.id));
  renderTypes(); // the list of the Place types fold shows the same names and counts
  fillEvidence();
}
/** The certainty and source chips of Filters (T-046): the counts are of places; only sources that a place uses are listed. */
function fillEvidence() {
  if (typeof kit === 'undefined') return;
  const cc = {},
    sc = {};
  places.forEach((p) => {
    if (p.certainty) cc[p.certainty] = (cc[p.certainty] || 0) + 1;
    (p.sources || []).forEach((s) => (sc[s] = (sc[s] || 0) + 1));
  });
  kit.list($('#certChips'), Object.keys(CERT_LABELS).map((k) => ({ id: k })), 't-ex-chip', (n, it) => exChip(n, CERT_LABELS[it.id], cc[it.id] || 0, state.certainty.has(it.id), ''));
  const used = sources.filter((s) => sc[s.id]);
  $('#srcBox').hidden = !used.length;
  kit.list($('#srcChips'), used.map((s) => ({ id: s.id, s })), 't-ex-chip', (n, it) => {
    exChip(n, it.s.title, sc[it.id], state.sources.has(it.id), '');
    n.title = it.s.citation || '';
  });
}
function setData(p, n) {
  places = p;
  notes = n;
  by = {};
  n.forEach((x) => (by[x.place] ??= []).push(x));
  fillLangs();
  fillTypes();
}
/** Fills one list row (cloned from t-ex-row): symbol, name, dates, "also called", the first note hit, the note count. */
function exRowFill(n, p, hits, l, q) {
  const also = nameMatch(p, q, l),
    cnt = (by[p.id] || []).length,
    h = hits[0] ? markParts(hits[0].text, q) : { pre: '', hit: '', post: '' };
  kit.fill(n, { name: label(p, l), when: placeWhen(p), also: also || '', notes: cnt, ...h });
  kit.show(n.querySelector('[data-also]'), !!also);
  kit.show(n.querySelector('[data-hit]'), !!hits[0]);
  kit.show(n.querySelector('[data-notes]'), cnt > 0);
  const ic = n.querySelector('[data-icon]');
  if (ic.dataset.t !== p.type) {
    ic.dataset.t = p.type;
    ic.replaceChildren(exIcon(p.type, 20));
  }
  ic.title = typeLabel(p.type, l);
  return n;
}
// The details of the open place (#detail) live in the dock under the list; the list keeps all its rows and the open one is marked.
function placeDetail() {
  const d = $('#detail');
  document.querySelectorAll('#list li.on').forEach((x) => x.classList.remove('on'));
  if (!cur) {
    d.hidden = true;
    dockSync();
    return;
  }
  let li = $(`#list li[data-id="${cur.id}"]`);
  if (!li && typeof kit !== 'undefined') {
    // the place is filtered out of the list: show its row anyway, so the open place always has a row
    exState('');
    li = exRowFill(kit.tpl('t-ex-row'), cur, [], $('#lang').value, '');
    li.dataset.id = cur.id;
    $('#list').prepend(li);
  }
  if (li) li.classList.add('on');
  d.hidden = false;
  dockSync();
  if (li) revealRow(li);
}
/** What run() needs from the sidebar fields (INTERFACES.md I-3). At the moment of the time bar the list is sorted by date. */
const searchOptions = () => ({ q: $('#q').value, lang: $('#lang').value, sort: typeof timeActive === 'function' && timeActive() ? 'date' : $('#sort').value, period: periodBounds(), certainty: state.certainty, sources: state.sources });
/** The places that pass every filter. Several chosen languages: a place passes with any of them. */
function exRun() {
  const o = searchOptions(),
    sel = exLangSel();
  if (sel.length < 2) return run({ ...o, lang: sel[0] || '' });
  const ok = new Set(sel.flatMap((l) => run({ ...o, lang: l }).map((r) => r.p.id)));
  return run({ ...o, lang: '' }).filter((r) => ok.has(r.p.id));
}
/** The chips of the active filters (the type, certainty and source chips of Filters again, the period). The moment shows as a chip only beside other filters: alone, the footer already shows it (s022, s060); `others` = how many other filters there are. */
function exActive(others) {
  const l = $('#lang').value,
    items = [
      ...[...state.types].map((t) => ({ id: 'type:' + t, text: typeLabel(t, l) })),
      ...[...state.certainty].map((k) => ({ id: 'cert:' + k, text: CERT_LABELS[k] })),
      ...[...state.sources].map((s) => ({ id: 'src:' + s, text: (sourceById(s) || {}).title || s })),
    ];
  if (periodActive()) {
    const [a, b] = periodDates();
    items.push({ id: 'period', text: 'Period ' + spanText(a, b).replace(/^(from|until) /, '') });
  }
  if (timeActive() && others) items.push({ id: 'time', text: 'Time: ' + dateText({ fmt: 'y', ts: timeState.at, mode: 'exact', ts_to: null }) });
  kit.list($('#fActive'), items, 't-ex-fchip', (n, it) => kit.fill(n, { text: it.text }));
}
/** The active-filters row shows while it holds a chip (the layer chips come from layers.js). */
function exActiveSync() {
  const n = $('#fActive').children.length + $('#lyActive').children.length;
  $('#activeBar').hidden = !n;
  $('#exClearAll').hidden = !n;
}
function update() {
  if (typeof fields !== 'undefined' && !$('#fFrom .ahm-date')) initPeriod(); // fields.js loads after this file: the two date fields are made on the first update
  const r = exRun(),
    l = $('#lang').value,
    q = $('#q').value.trim();
  const nl = exLangSel().length,
    nf = state.types.size + state.certainty.size + state.sources.size + nl + (periodActive() ? 1 : 0) + lyFilterCount();
  if (typeof kit !== 'undefined') {
    const fc = $('#fcount');
    fc.textContent = nf;
    fc.hidden = !nf;
    const open = !$('#exFilters').hidden;
    $('#exFilterBtn').classList.toggle('btn-primary', open || nf > 0);
    $('#exFilterBtn').classList.toggle('btn-neutral', !(open || nf > 0));
    exActive(nf);
    const narrowed = !!q || nf > 0;
    kit.fill($('#count'), {
      countN: r.length,
      countT: (narrowed ? ' of ' + places.length : '') + (!narrowed && r.length === 1 ? ' place' : ' places') + (timeActive() ? ' at ' + dateText({ fmt: 'y', ts: timeState.at, mode: 'approx', ts_to: null }) : ''),
    });
    if (r.length) {
      exState('');
      kit.list($('#list'), r.map(({ p, hits }) => ({ id: p.id, p, hits })), 't-ex-row', (n, it) => exRowFill(n, it.p, it.hits, l, q));
    } else {
      $('#list').replaceChildren();
      exState('empty');
    }
  }
  exGeoHint();
  placeDetail();
  const fc = {
    type: 'FeatureCollection',
    features: r.map(({ p }) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
      properties: {
        id: p.id,
        name: label(p, l),
        type: typeLabel(p.type, l),
        type_code: p.type,
        dates: placeWhen(p),
        halo: lyHalo(p.id),
        certainty: p.certainty || '', // T-046: the map draws a circle for approximate and disputed places
        radius_m: p.radius_m || 0,
        faded: timeLook(p) === 'faded', // only possible at the moment of the time bar (T-040)
      },
    })),
  };
  AHM.map.setFeatures(fc);
  shRefresh(); // the borders follow the same filters
}
/** Takes every filter away (not the search text): types, certainty, sources, languages, the period, the layer filters and the moment. */
function exClearFilters() {
  state.types.clear();
  state.certainty.clear();
  state.sources.clear();
  fillLangs([]);
  initPeriod();
  lyClearFilters();
  if (timeActive()) tbOff();
  fillTypes();
  update();
}
/** "Reset filters": the search text, the other places and every filter. */
function exReset() {
  $('#q').value = '';
  exGeoClear();
  searchFieldSync();
  exClearFilters();
}
['q', 'lang', 'sort'].forEach((i) => $('#' + i).addEventListener('input', update));
// the period filter: two date fields of the kit (made by update(), the first time); a changed field refilters the list
/** One format menu serves both period fields (the first one is shown, explore.css): the second follows it. */
function exPeriodFmt() {
  const a = $('#fFrom .ahm-date'),
    b = $('#fTo .ahm-date');
  if (!a || !b || a.dataset.fmt === b.dataset.fmt) return;
  periodSetField('to', { ...(fields.dateSafe(b) || { ts: null, ts_to: null }), fmt: a.dataset.fmt, mode: 'exact' });
}
['#fFrom', '#fTo'].forEach((s) => {
  $(s).addEventListener('change', exPeriodFmt);
  ['input', 'change'].forEach((ev) => $(s).addEventListener(ev, update));
});
if (typeof kit !== 'undefined') {
  $('#langFilter').addEventListener('change', () => {
    exLangSync();
    $('#lang').dispatchEvent(new Event('input')); // update() and the layers tab listen to it
  });
  kit.on($('#typeChips'), 'click', '[data-id]', (e, b) => {
    state.types.has(b.dataset.id) ? state.types.delete(b.dataset.id) : state.types.add(b.dataset.id);
    fillTypes();
    update();
  });
  kit.on($('#certChips'), 'click', '[data-id]', (e, b) => {
    state.certainty.has(b.dataset.id) ? state.certainty.delete(b.dataset.id) : state.certainty.add(b.dataset.id);
    fillEvidence();
    update();
  });
  kit.on($('#srcChips'), 'click', '[data-id]', (e, b) => {
    state.sources.has(b.dataset.id) ? state.sources.delete(b.dataset.id) : state.sources.add(b.dataset.id);
    fillEvidence();
    update();
  });
  kit.on($('#fActive'), 'click', '[data-id]', (e, b) => {
    const [k, v] = b.dataset.id.split(/:(.*)/s);
    if (k === 'type') state.types.delete(v);
    else if (k === 'cert') state.certainty.delete(v);
    else if (k === 'src') state.sources.delete(v);
    else if (k === 'period') initPeriod();
    else if (k === 'time') tbOff();
    fillTypes();
    update();
  });
  $('#exClearAll').addEventListener('click', exClearFilters);
  kit.on($('#exState'), 'click', '[data-act="reset"]', exReset);
  $('#exFilterBtn').addEventListener('click', () => {
    const b = $('#exFilterBtn'),
      open = $('#exFilters').hidden;
    $('#exFilters').hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    update();
  });
  if (typeof MutationObserver !== 'undefined') new MutationObserver(exActiveSync).observe($('#activeBar'), { childList: true, subtree: true });
}
$('#fit').onclick = () => {
  AHM.map.fitTo(exRun().map(({ p }) => [p.lon, p.lat]));
};
$('#list').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-id]');
  if (!li || e.detail > 1) return; // the second click of a double click is left to the dblclick handler
  if (cur && cur.id === li.dataset.id && !editMk) closeDetail(); // a second click on the open place folds it
  else show(li.dataset.id);
});
$('#list').addEventListener('keydown', (e) => {
  const li = e.target.closest && e.target.closest('li[data-id]');
  if (li && e.target === li && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    li.click();
  }
});
// Double click on a place (map or list): open its details if they are not open yet, then move the map to it.
function focusPlace(id) {
  const p = places.find((x) => x.id === id);
  if (!p) return;
  if (!cur || cur.id !== id) show(id);
  AHM.map.focusPlace(id);
}
// A double click zooms; it must not select the name under the pointer (dragging still selects text).
[$('#list'), $('#lyList')].forEach((el) =>
  el.addEventListener('mousedown', (e) => {
    if (e.detail > 1) e.preventDefault();
  }),
);
$('#list').addEventListener('dblclick', (e) => {
  const li = e.target.closest('li[data-id]');
  if (li && !lyState.editing) focusPlace(li.dataset.id);
});
// ---- selected point on the map ----
// A click on an empty point of the map opens a small menu at that point (map.js): add place, route from, route to.
const pointActions = (p) => {
  const add = { id: "add", icon: AHM_CONFIG.canEdit ? "plus" : "lock", label: "Add place here", locked: !AHM_CONFIG.canEdit };
  return [
    ...(p && p.shapes && p.shapes.length ? [{ id: "border", icon: "area", label: "Open border: " + shapeName(shapeById(p.shapes[0].id), $("#lang").value) }] : []),
    ...(AHM_CONFIG.canEdit ? [add] : []),
    { id: "from", icon: "route-from", label: "Route from here" },
    { id: "to", icon: "route-to", label: "Route to here" },
    ...(AHM_CONFIG.canEdit ? [] : [add]), // a visitor sees it last, locked
  ];
};
let pickBusy = false; // "add" opened the dialog: the grey pin stays until the dialog closes
function pickPoint(p) {
  const hint = AHM_CONFIG.canEdit ? "" : AHM_CONFIG.loggedIn ? "Adding places is limited to administrators." : "Log in to add places.";
  AHM.map.showMenu(p, pointActions(p), p.name || "Selected point", hint); // first: it closes the previous menu, which clears the old pin
  pick = p;
  AHM.map.setPick(p);
}
AHM.on("map:menu", ({ action }) => {
  if (!pick) return;
  if (action === "border") {
    const id = pick.shapes[0].id;
    AHM.map.hideMenu();
    return shOpen(id);
  }
  if (action === "add") {
    pickBusy = true;
    openDlg("place", pick);
  } else act(action, pick);
});
AHM.on("map:menu-close", () => {
  if (pickBusy) return;
  pick = null;
  AHM.map.setPick(null);
});
$("#dlg").addEventListener("close", () => {
  pickBusy = false;
  pick = null;
  AHM.map.setPick(null);
});
// ---- place details: the card in the dock (static markup #exCard in index.html; this code fills it) ----
// The dock can take the whole panel (hiding the list) while a long note is read; the choice is remembered.
// (dockFull, not dockMax: dockMax() is the height limit of the drag-handle above.)
let dockFull = false;
try {
  dockFull = localStorage.getItem('ahm-dock-max') === '1';
} catch (e) {}
$('#dock').classList.toggle('max', dockFull);
function exDockBtn() {
  document.querySelectorAll('#detail [data-act="dockmax"]').forEach((b) => {
    if (b.classList.contains('ex-hmax')) return; // the one in the head is always the "smaller" button
    b.title = dockFull ? 'Smaller panel' : 'Larger panel';
    b.setAttribute('aria-label', b.title);
    const u = b.querySelector('use');
    if (u) u.setAttribute('href', dockFull ? '#ex-min' : '#ex-max');
  });
}
function setDockFull(v) {
  dockFull = v;
  $('#dock').classList.toggle('max', v);
  try {
    localStorage.setItem('ahm-dock-max', v ? '1' : '0');
  } catch (e) {}
  exDockBtn();
  requestAnimationFrame(fitNotes);
}
const NOTES_PER_PAGE = 3;
let exN = { lang: '', desc: false, page: 0 }; // the notes list of the open place: language chip, sort direction, page
let exNotesAll = []; // the notes of the open place that pass the layer scope and the language of the panel, sorted by date
/** A small <img> element from a data URL (no markup string). */
function exImg(src, px) {
  const i = document.createElement('img');
  i.alt = '';
  i.width = i.height = px;
  i.src = src;
  return i;
}
/** The sources of a place as links (only http and https are links), separated by "; ". */
function exSources(list) {
  const out = [];
  list.forEach((s, i) => {
    if (i) out.push('; ');
    const ok = /^https?:\/\//i.test(s.url || ''),
      n = document.createElement(ok ? 'a' : 'span');
    n.textContent = s.title;
    n.title = s.citation || '';
    if (ok) Object.assign(n, { href: s.url, target: '_blank', rel: 'noopener noreferrer' });
    out.push(n);
  });
  return out;
}
/** The head of the card and what does not wait for the note texts: names, certainty, sources, layers, routes. */
function exCardHead(p, l) {
  $('#exCard').hidden = false;
  $('#exName').textContent = label(p, l);
  $('#exWhen').textContent = placeWhen(p);
  const ic = $('#exCard .ex-ctile'),
    all = (by[p.id] || []).length;
  ic.title = typeLabel(p.type, l);
  ic.replaceChildren(exIcon(p.type, 20));
  $('#exNoteNum').textContent = all;
  $('#exNoteN').hidden = !all;
  exDockBtn();
  const can = AHM_CONFIG.canEdit;
  $('#exCard [data-act="editplace"]').hidden = !can;
  $('#exCardFoot').hidden = !can;
  $('#exNames').replaceChildren(...p.names.filter((n) => !l || n.lang === l).map((n) => kit.fill(kit.tpl('t-ex-name'), { lang: n.lang, name: n.name })));
  const srcs = (p.sources || []).map(sourceById).filter(Boolean),
    cert = [p.certainty ? CERT_LABELS[p.certainty] : '', p.radius_m ? 'about ' + radiusText(p.radius_m) : ''].filter(Boolean).join(', ');
  $('#exCert').hidden = !cert;
  $('#exCert').textContent = cert ? 'Certainty: ' + cert : '';
  $('#exSrcs').hidden = !srcs.length;
  $('#exSrcList').replaceChildren(...exSources(srcs));
  exLayersFill(p, l, can);
  exRoutesFill(p, l);
  const lock = !can;
  $('#exLock').hidden = !lock;
  $('#exLockText').textContent = AHM_CONFIG.loggedIn ? 'Adding places and notes is limited to administrators.' : 'Adding places and notes is limited to administrators.';
  $('#exLogin').hidden = !!AHM_CONFIG.loggedIn;
  $('#exLogin').href = AHM_CONFIG.loginUrl || '#';
}
/** The layers of the place: chips (name goes to the layer, ✕ takes the place out) and the "Add to a layer" menu. */
function exLayersFill(p, l, can) {
  const mine = layers.filter((x) => lyMembers[x.id].has(p.id)),
    others = layers.filter((x) => !lyMembers[x.id].has(p.id));
  kit.list($('#exLayers'), mine.map((x) => ({ id: x.id, x })), 't-ex-lchip', (n, it) => {
    kit.fill(n, { name: lyName(it.x, l) });
    const a = n.querySelector('a'),
      b = n.querySelector('button'),
      sw = n.querySelector('.swatch');
    a.href = '#layer-' + it.id;
    a.dataset.lid = b.dataset.lid = it.id;
    it.x.color ? sw.style.setProperty('--c', it.x.color) : sw.style.removeProperty('--c');
    sw.toggleAttribute('data-none', !it.x.color);
    b.hidden = !can;
  });
  $('#exNoLayers').hidden = mine.length > 0;
  $('#exJoinBox').hidden = !(can && others.length);
  const sel = $('#lyJoin');
  sel.replaceChildren(new Option('Add to a layer', ''), ...others.map((x) => new Option(lyName(x, l), x.id)));
}
/** The routes that pass the place, and the shortcuts into "Find a path" and into drawing a route. */
function exRoutesFill(p, l) {
  const all = typeof shapes !== 'undefined' ? shapes.filter(isRoute) : [];
  $('#exRoutesBox').hidden = !all.length;
  if (!all.length) return;
  const through = routesThrough(all, p.id);
  kit.list($('#exRoutes'), through.map((r) => ({ id: r.id, r })), 't-ex-rchip', (n, it) => {
    kit.fill(n, { text: shapeName(it.r, l) });
    n.dataset.rtopen = it.id;
    n.querySelector('[data-icon]').replaceChildren(exImg(shIconSrc(it.r.type), 16));
  });
  $('#exNoRoutes').hidden = through.length > 0;
  $('#exRFrom').dataset.rtfrom = p.id;
  $('#exRStart').dataset.rtstart = p.id;
  $('#exRStart').hidden = !rtCan();
}
/** The notes list of the card: language chips, sort, one page of notes, the pages. */
function exNotesRender() {
  const all = exNotesAll,
    langs = [...new Set(all.map((x) => x.n.lang))];
  if (exN.lang && !langs.includes(exN.lang)) exN.lang = '';
  $('#exNotesCap').textContent = 'Notes · ' + all.length;
  kit.show($('#exNLangs'), langs.length > 1);
  kit.list($('#exNLangs'), [{ id: '*' }, ...langs.map((c) => ({ id: c }))], 't-ex-chip', (n, it) => {
    const c = it.id === '*' ? '' : it.id;
    exChip(n, c || 'All', c ? all.filter((x) => x.n.lang === c).length : all.length, exN.lang === c, '');
    n.dataset.lang = c;
  });
  const shown = (exN.lang ? all.filter((x) => x.n.lang === exN.lang) : all.slice()),
    list = exN.desc ? shown.reverse() : shown,
    pages = Math.max(1, Math.ceil(list.length / NOTES_PER_PAGE));
  exN.page = Math.min(exN.page, pages - 1);
  const slice = list.slice(exN.page * NOTES_PER_PAGE, (exN.page + 1) * NOTES_PER_PAGE),
    can = AHM_CONFIG.canEdit;
  $('#exNSort').hidden = all.length < 2;
  $('#exNoNotes').hidden = all.length > 0;
  kit.list($('#exNotes'), slice.map((x) => ({ id: x.n.id, x })), 't-ex-note', (li, it) => {
    const n = it.x.n;
    li.dataset.nid = n.id;
    li.lang = n.lang;
    kit.fill(li, { title: n.title, lang: n.lang, date: n.date ? dateText(n.date) : '' });
    kit.show(li.querySelector('[data-date]'), !!n.date);
    kit.show(li.querySelector('[data-nodate]'), !n.date);
    li.querySelectorAll('[data-act="editnote"], [data-act="delnote"]').forEach((b) => {
      b.dataset.id = n.id;
      b.hidden = !can;
    });
    li.querySelector('.note-body').replaceChildren(
      ...String(it.x.text)
        .trim()
        .split(/\n\s*\n/)
        .filter((t) => t.trim())
        .map((t) => Object.assign(kit.tpl('t-ex-para'), { textContent: t.trim() })),
    );
  });
  const nav = $('#exPager');
  nav.hidden = pages < 2;
  kit.list($('#exPages'), Array.from({ length: pages }, (_, i) => ({ id: String(i) })), 't-ex-page', (b, it) => {
    kit.fill(b, { n: +it.id + 1 });
    b.classList.toggle('btn-primary', +it.id === exN.page);
    b.setAttribute('aria-current', String(+it.id === exN.page));
  });
  nav.querySelector('[data-page="prev"]').disabled = exN.page === 0;
  nav.querySelector('[data-page="next"]').disabled = exN.page >= pages - 1;
  $('#exRange').textContent = list.length ? `${exN.page * NOTES_PER_PAGE + 1}–${exN.page * NOTES_PER_PAGE + slice.length} of ${list.length}` : '';
  fitNotes();
}
let showSeq = 0;
async function show(id) {
  const p = places.find((x) => x.id === id);
  if (!p) return;
  if (lyState.editing) return lyToggleMember(id); // choosing places for a layer
  if (curTab !== 'explore') tab('explore'); // the list lives in the Explore tab
  pfHide(); // the place and note forms, if open, give way to the card
  nfHide();
  stopEditPlace();
  AHM.map.hideMenu(); // a chosen place replaces the point menu and its pin
  cur = p;
  const seq = ++showSeq;
  AHM.state.set('selected', p.id);
  const l = $('#lang').value;
  const scope = lyScope(id, true),
    inLang = (by[id] || []).filter((n) => !l || n.lang === l);
  const ns = inLang
    .filter((n) => lyNoteVisible(n, scope))
    .sort((a, b) => byDateKey({ date_from: a.date }, { date_from: b.date }) || a.title.localeCompare(b.title));
  const oldBody = $('#detail .dock-body'),
    keepScroll = oldBody && shownId === p.id ? oldBody.scrollTop : 0; // the same place redrawn: stay where the reader was
  if (typeof kit !== 'undefined') exCardHead(p, l); // the new header at once: no frame shows the previous place
  placeDetail();
  history.replaceState(null, '', '#place-' + id);
  const bodies = await Promise.all(ns.map((n) => loadNoteBody(n).catch(() => n.text)));
  if (seq !== showSeq) return; // another place was chosen while the notes were loading
  noteText = {};
  ns.forEach((n, i) => (noteText[n.id] = bodies[i]));
  if (shownId !== p.id) {
    noteOpen.clear(); // another place: its notes start folded, on the first page, in every language
    exN = { lang: '', desc: false, page: 0 };
  }
  shownId = p.id;
  if (typeof kit === 'undefined') return;
  exNotesAll = ns.map((n, i) => ({ n, text: bodies[i] }));
  kit.show($('#exScope'), !!scope);
  if (scope) {
    kit.fill($('#exScope'), { s: scope.length > 1 ? 's' : '', names: scope.map((x) => lyName(lyById(x), l)).join(', '), shown: ns.length, total: inLang.length });
  }
  exNotesRender();
  const body = $('#detail .dock-body');
  if (body && keepScroll) body.scrollTop = keepScroll;
}
// ---- long notes: a folded preview with a "Show more" toggle, so one long note never buries the rest of the place ----
const NOTE_LINES = 6; // lines of a folded note
const noteOpen = new Set(); // ids of long notes the reader has opened; kept while the panel is redrawn
let shownId = null; // the place whose details are drawn
const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const lineHeightOf = (el) => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.45;
function noteLabels(note) {
  const open = noteOpen.has(note.dataset.nid),
    btn = note.querySelector('.note-more');
  btn.textContent = open ? 'Show less' : 'Show more';
  btn.classList.toggle('is-open', open);
  btn.setAttribute('aria-expanded', String(open));
}
// Measure every note: only a note that is really longer than the fold gets the toggle (a short one is shown whole).
function fitNotes() {
  const root = $('#detail');
  if (!root) return;
  let longs = 0;
  root.querySelectorAll('.note').forEach((note) => {
    const body = note.querySelector('.note-body'),
      btn = note.querySelector('.note-more');
    if (!body || !btn) return;
    body.classList.remove('is-clamped');
    body.style.maxHeight = '';
    const long = body.scrollHeight > lineHeightOf(body) * (NOTE_LINES + 2); // folding must hide at least two lines to be worth a toggle
    note.classList.toggle('is-long', long);
    btn.hidden = !long;
    if (long) {
      longs++;
      body.classList.toggle('is-clamped', !noteOpen.has(note.dataset.nid));
      noteLabels(note);
    }
  });
  const all = root.querySelector('[data-note-all]');
  if (all) {
    all.hidden = longs < 2;
    all.textContent = [...root.querySelectorAll('.note.is-long')].some((n) => !noteOpen.has(n.dataset.nid)) ? 'Expand all' : 'Collapse all';
  }
}
// Open or fold one note; animated unless the reader prefers less motion.
function setNote(note, open, animate = true) {
  const id = note.dataset.nid,
    body = note.querySelector('.note-body'),
    foldPx = Math.round(lineHeightOf(body) * NOTE_LINES);
  open ? noteOpen.add(id) : noteOpen.delete(id);
  noteLabels(note);
  const done = () => {
    body.classList.remove('anim');
    body.style.maxHeight = '';
    body.classList.toggle('is-clamped', !open);
  };
  if (!animate || reduceMotion()) return done();
  body.classList.add('anim', 'is-clamped');
  if (open) {
    body.style.maxHeight = foldPx + 'px';
    void body.offsetHeight; // start from the fold
    body.style.maxHeight = body.scrollHeight + 'px';
  } else {
    body.classList.remove('is-clamped');
    body.style.maxHeight = body.scrollHeight + 'px';
    body.classList.add('is-clamped');
    void body.offsetHeight;
    body.style.maxHeight = foldPx + 'px';
    const scroller = $('#detail .dock-body');
    if (scroller && note.getBoundingClientRect().top < scroller.getBoundingClientRect().top) note.scrollIntoView({ block: 'start', behavior: 'smooth' }); // the head of a note folded from far below is brought back into view
  }
  let ended = false;
  const finish = () => (ended ? 0 : ((ended = true), done()));
  body.addEventListener('transitionend', finish, { once: true });
  setTimeout(finish, 400); // in case no transition event comes (display change, hidden tab)
}
$('#detail').addEventListener('click', (e) => {
  const t = e.target.closest('[data-note-toggle], [data-note-all]');
  if (t) {
    if (t.hasAttribute('data-note-all')) {
      const notesEl = [...$('#detail').querySelectorAll('.note.is-long')],
        open = notesEl.some((n) => !noteOpen.has(n.dataset.nid)); // any folded: open all; else fold all
      notesEl.forEach((n) => setNote(n, open));
    } else {
      const note = t.closest('.note');
      setNote(note, !noteOpen.has(note.dataset.nid));
    }
    return setTimeout(fitNotes, 420); // refresh the "Expand all / Collapse all" label
  }
  const lg = e.target.closest('#exNLangs [data-lang]'),
    pg = e.target.closest('#exPager [data-page], #exPager .ex-page'),
    so = e.target.closest('#exNSort');
  if (lg) exN = { ...exN, lang: lg.dataset.lang, page: 0 };
  else if (so) exN = { ...exN, desc: !exN.desc, page: 0 };
  else if (pg) exN.page = pg.dataset.page === 'prev' ? exN.page - 1 : pg.dataset.page === 'next' ? exN.page + 1 : +pg.dataset.id;
  else return;
  exNotesRender();
});
// A narrower or wider sidebar re-wraps the text: measure the notes again (only when the width really changed).
{
  let lastW = 0,
    raf = 0;
  new ResizeObserver(() => {
    const w = $('#detail').clientWidth;
    if (!w || w === lastW) return;
    lastW = w;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(fitNotes);
  }).observe($('#detail'));
}
function closeDetail() {
  stopEditPlace();
  cur = null;
  AHM.state.set('selected', null);
  update(); // folds the details and removes the highlight of the row
  history.replaceState(null, '', location.pathname + location.search);
}
