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
  $('#geo').replaceChildren();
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
const edit = (...a) => (AHM_CONFIG.canEdit ? a : []); // add/edit buttons only for people who may change data
const editHint = AHM_CONFIG.canEdit
  ? ""
  : '<div class="sn">' +
    (AHM_CONFIG.loggedIn
      ? "Adding places and notes is limited to administrators."
      : `<a href="${AHM_CONFIG.loginUrl}">Log in</a> to add places and notes.`) +
    "</div>";
const btns = (...a) =>
  a
    .map(([k, t, c]) => `<button data-act="${k}"${c ? ` class="${c}"` : ""}>${t}</button>`)
    .join(" ");
// A click on an empty point of the map opens a small menu at that point (map.js): add place, route from, route to.
const pointActions = (p) => [
  ...(p && p.shapes && p.shapes.length ? [{ id: "border", icon: "area", label: "Open border: " + shapeName(shapeById(p.shapes[0].id), $("#lang").value) }] : []),
  ...(AHM_CONFIG.canEdit ? [{ id: "add", icon: "plus", label: "Add place here" }] : []),
  { id: "from", icon: "route-from", label: "Route from here" },
  { id: "to", icon: "route-to", label: "Route to here" },
];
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
// ---- place details (open in the list, under the place; the map does not move) ----
const iconBtn = (act, icon, text, extra = "", cls = "") =>
  `<button type="button" class="icon-btn${cls ? " " + cls : ""}" data-act="${act}" ${extra} title="${text}" aria-label="${text}">${AHM.icons.svg(icon, 16)}</button>`;
// The header of the place card: type marker (its title is the type), name, then edit / route from / route to / close.
const placeHeadHTML = (p, l) =>
  `<div class="dock-head"><span class="tmark" title="${esc(typeLabel(p.type, l))}">${typeIcon(p.type)}</span>` +
  `<h3 class="dock-title">${esc(label(p, l))}</h3><span class="dock-btns">` +
  (AHM_CONFIG.canEdit ? iconBtn("editplace", "pencil", "Edit place") : "") +
  iconBtn("from", "route-from", "Route from here") +
  iconBtn("to", "route-to", "Route to here") +
  iconBtn("dockmax", "chevron-down", dockFull ? "Smaller panel" : "Larger panel") +
  iconBtn("closedetail", "close", "Close") +
  "</span></div>";
// The dock can take the whole panel (hiding the list) while a long note is read; the choice is remembered.
// (dockFull, not dockMax: dockMax() is the height limit of the drag-handle above.)
let dockFull = false;
try {
  dockFull = localStorage.getItem("ahm-dock-max") === "1";
} catch (e) {}
$("#dock").classList.toggle("max", dockFull);
function setDockFull(v) {
  dockFull = v;
  $("#dock").classList.toggle("max", v);
  try {
    localStorage.setItem("ahm-dock-max", v ? "1" : "0");
  } catch (e) {}
  const b = $("#detail [data-act=dockmax]");
  if (b) {
    b.title = v ? "Smaller panel" : "Larger panel";
    b.setAttribute("aria-label", b.title);
    requestAnimationFrame(fitNotes);
  }
}
let showSeq = 0;
async function show(id) {
  const p = places.find((x) => x.id === id);
  if (!p) return;
  if (lyState.editing) return lyToggleMember(id); // choosing places for a layer
  if (curTab !== "explore") tab("explore"); // the list lives in the Explore tab
  stopEditPlace();
  AHM.map.hideMenu(); // a chosen place replaces the point menu and its pin
  cur = p;
  const seq = ++showSeq;
  AHM.state.set('selected', p.id);
  const l = $("#lang").value;
  const scope = lyScope(id, true),
    inLang = (by[id] || []).filter((n) => !l || n.lang === l);
  const ns = inLang
    .filter((n) => lyNoteVisible(n, scope))
    .sort((a, b) => byDateKey({ date_from: a.date }, { date_from: b.date }) || a.title.localeCompare(b.title));
  const oldBody = $("#detail .dock-body"),
    keepScroll = oldBody && shownId === p.id ? oldBody.scrollTop : 0; // the same place redrawn: stay where the reader was
  $("#detail").innerHTML = placeHeadHTML(p, l); // the new header at once: no frame shows the previous place
  placeDetail();
  history.replaceState(null, "", "#place-" + id);
  const bodies = await Promise.all(
    ns.map((n) => loadNoteBody(n).catch(() => n.text)),
  );
  if (seq !== showSeq) return; // another place was chosen while the notes were loading
  noteText = {};
  ns.forEach((n, i) => (noteText[n.id] = bodies[i]));
  if (shownId !== p.id) noteOpen.clear(); // another place: its notes start folded
  shownId = p.id;
  $("#detail").innerHTML =
    placeHeadHTML(p, l) +
    `<div class="dock-body"><p class="names">` +
    p.names
      .filter((n) => !l || n.lang === l)
      .map((n) => `<span lang="${esc(n.lang)}">${esc(n.name)}</span> <span class="sn">[${esc(n.lang)}]</span>`)
      .join(" · ") +
    "</p>" +
    evidenceHTML(p) + // certainty, radius and sources (T-046)
    lyPlaceHTML(p) +
    rtPlaceHTML(p) +
    lyScopeHTML(scope, ns.length, inLang.length) +
    (ns.length > 1
      ? `<div class="note-tools" hidden><span class="sn">${ns.length} notes</span><button type="button" class="note-all" data-note-all></button></div>`
      : "") +
    (ns.map((n, i) => noteHTML(n, bodies[i])).join("") || '<p class="sn">No notes yet.</p>') +
    editHint +
    `</div><div class="dock-foot">` +
    btns(...edit(["note", "Add note", "primary"])) +
    "</div>";
  fitNotes();
  const body = $("#detail .dock-body");
  if (body && keepScroll) body.scrollTop = keepScroll;
}
// ---- long notes: a folded preview with a "more…" toggle, so one long note never buries the rest of the place ----
const NOTE_LINES = 6; // lines of a folded note
const noteOpen = new Set(); // ids of long notes the reader has opened; kept while the panel is redrawn
let shownId = null; // the place whose details are drawn
// Paragraphs are separated by a blank line; a single line break inside one is kept.
const para = (t) =>
  String(t)
    .trim()
    .split(/\n\s*\n/)
    .filter((x) => x.trim())
    .map((x) => "<p>" + esc(x.trim()).replace(/\n/g, "<br>") + "</p>")
    .join("");
const noteHTML = (n, text) =>
  `<div class="note" data-nid="${esc(n.id)}" lang="${esc(n.lang)}"><div class="note-head"><div class="note-meta"><b>${esc(n.title)}</b> <span class="sn">${n.date ? esc(dateText(n.date)) + " · " : ""}${esc(langName(n.lang))}</span></div>${AHM_CONFIG.canEdit ? iconBtn("editnote", "pencil", "Edit note", `data-id="${esc(n.id)}"`, "sm") : ""}</div><div class="note-body" id="nb-${esc(n.id)}">${para(text)}</div><button type="button" class="note-more" hidden aria-expanded="false" aria-controls="nb-${esc(n.id)}" data-note-toggle></button></div>`;
const reduceMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const lineHeightOf = (el) => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.45;
function noteLabels(note) {
  const open = noteOpen.has(note.dataset.nid),
    btn = note.querySelector(".note-more");
  btn.textContent = open ? "less" : "more…";
  btn.setAttribute("aria-expanded", String(open));
}
// Measure every note: only a note that is really longer than the fold gets the toggle (a short one is shown whole).
function fitNotes() {
  const root = $("#detail");
  if (!root) return;
  let longs = 0;
  root.querySelectorAll(".note").forEach((note) => {
    const body = note.querySelector(".note-body"),
      btn = note.querySelector(".note-more");
    if (!body || !btn) return;
    body.classList.remove("is-clamped");
    body.style.maxHeight = "";
    const long = body.scrollHeight > lineHeightOf(body) * (NOTE_LINES + 2); // folding must hide at least two lines to be worth a toggle
    note.classList.toggle("is-long", long);
    btn.hidden = !long;
    if (long) {
      longs++;
      body.classList.toggle("is-clamped", !noteOpen.has(note.dataset.nid));
      noteLabels(note);
    }
  });
  const tools = root.querySelector(".note-tools");
  if (tools) {
    tools.hidden = longs < 2;
    const all = tools.querySelector("[data-note-all]"),
      anyFolded = [...root.querySelectorAll(".note.is-long")].some((n) => !noteOpen.has(n.dataset.nid));
    all.textContent = anyFolded ? "Expand all" : "Collapse all";
  }
}
// Open or fold one note; animated unless the reader prefers less motion.
function setNote(note, open, animate = true) {
  const id = note.dataset.nid,
    body = note.querySelector(".note-body"),
    foldPx = Math.round(lineHeightOf(body) * NOTE_LINES);
  open ? noteOpen.add(id) : noteOpen.delete(id);
  noteLabels(note);
  const done = () => {
    body.classList.remove("anim");
    body.style.maxHeight = "";
    body.classList.toggle("is-clamped", !open);
  };
  if (!animate || reduceMotion()) return done();
  body.classList.add("anim", "is-clamped");
  if (open) {
    body.style.maxHeight = foldPx + "px";
    void body.offsetHeight; // start from the fold
    body.style.maxHeight = body.scrollHeight + "px";
  } else {
    body.classList.remove("is-clamped");
    body.style.maxHeight = body.scrollHeight + "px";
    body.classList.add("is-clamped");
    void body.offsetHeight;
    body.style.maxHeight = foldPx + "px";
    const scroller = $("#detail .dock-body");
    if (scroller && note.getBoundingClientRect().top < scroller.getBoundingClientRect().top)
      note.scrollIntoView({ block: "start", behavior: "smooth" }); // the head of a note folded from far below is brought back into view
  }
  let ended = false;
  const finish = () => (ended ? 0 : ((ended = true), done()));
  body.addEventListener("transitionend", finish, { once: true });
  setTimeout(finish, 400); // in case no transition event comes (display change, hidden tab)
}
$("#detail").addEventListener("click", (e) => {
  const t = e.target.closest("[data-note-toggle], [data-note-all]");
  if (!t) return;
  if (t.hasAttribute("data-note-all")) {
    const notesEl = [...$("#detail").querySelectorAll(".note.is-long")],
      open = notesEl.some((n) => !noteOpen.has(n.dataset.nid)); // any folded: open all; else fold all
    notesEl.forEach((n) => setNote(n, open));
    setTimeout(fitNotes, 420);
  } else {
    const note = t.closest(".note");
    setNote(note, !noteOpen.has(note.dataset.nid));
    setTimeout(fitNotes, 420); // refresh the "Expand all / Collapse all" label
  }
});
// A narrower or wider sidebar re-wraps the text: measure the notes again (only when the width really changed).
{
  let lastW = 0,
    raf = 0;
  new ResizeObserver(() => {
    const w = $("#detail").clientWidth;
    if (!w || w === lastW) return;
    lastW = w;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(fitNotes);
  }).observe($("#detail"));
}
function closeDetail() {
  stopEditPlace();
  cur = null;
  AHM.state.set('selected', null);
  update(); // folds the details and removes the highlight of the row
  history.replaceState(null, "", location.pathname + location.search);
}
