// Sidebar places: filters and the result list, the selected point, place details and their long notes.
// Search hit: the text around the first match, in three parts (before, match, after) for the row template.
const hitParts = (t, q) => {
  const i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return { a: t.slice(0, 100) + "…", m: "", b: "" };
  const a = Math.max(0, i - 30);
  return { a: (a ? "…" : "") + t.slice(a, i), m: t.slice(i, i + q.length), b: t.slice(i + q.length, i + q.length + 70) + "…" };
};
// delegated click: fn(event, matchedElement)
const exOn = (root, selector, fn) =>
  root.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest(selector);
    if (t) fn(e, t);
  });
const exKit = () => typeof kit !== "undefined"; // a node test page has no template kit: nothing to draw there
// ---- filters and results ----
const langCounts = () => {
  const c = {};
  places.forEach((p) => new Set([...p.names.map((n) => n.lang), ...(by[p.id] || []).map((n) => n.lang)]).forEach((x) => (c[x] = (c[x] || 0) + 1)));
  return c;
};
// The language filter (s055): the top 5 by count are chips, the rest are in the "+N" picker. #lang (hidden) holds the chosen code for every other file.
function mountLangs(open) {
  const cur = $("#lang").value,
    c = langCounts(),
    codes = [...new Set([...(typeof languages !== "undefined" ? languages : []).map((x) => x.code), ...Object.keys(c)])].sort(),
    node = fields.langFilter(codes.map((code) => ({ code, name: code, count: c[code] || 0 })), cur ? [cur] : [], 5);
  $("#langHost").replaceChildren(node);
  const more = node.querySelector("details.ahm-more");
  if (open && more) more.open = true;
  node.addEventListener("change", () => {
    const now = node.selected(), // one language at a time: the one just added replaces the old
      next = now.find((x) => x !== cur) || (now.length ? now[0] : "");
    $("#lang").value = next;
    $("#lang").dispatchEvent(new Event("input", { bubbles: true }));
    mountLangs(more && more.open);
  });
}
function fillLangs() {
  if (exKit()) mountLangs(false);
}
// Chips are cloned from t-ex-chip, kept by data-id between calls.
function drawChips(host, items, on, count) {
  kit.list(host, items, "t-ex-chip", (b, it) => {
    kit.fill(b, { label: it.label, count: count[it.id] || 0 });
    b.dataset.v = it.id;
    b.classList.toggle("on", on.has(it.id));
    b.title = it.title || "";
    const ic = b.querySelector("[data-icon]");
    if (it.type && typeof mrCanvas === "function" && ic.dataset.t !== it.type) {
      ic.replaceChildren(mrCanvas(it.type, 12));
      ic.dataset.t = it.type;
      ic.hidden = false;
    }
  });
}
function fillTypes() {
  const c = {},
    l = $("#lang").value;
  places.forEach((p) => (c[p.type] = (c[p.type] || 0) + 1));
  if (exKit()) {
    const order = Object.keys(c).sort((a, b) => typeLabel(a, l).localeCompare(typeLabel(b, l)));
    drawChips($("#typeChips"), order.map((t) => ({ id: t, type: t, label: typeLabel(t, l) })), state.types, c);
  }
  renderTypes(); // the list of the Place types fold shows the same names and counts
  fillEvidence();
}
/** The certainty and source chips of Filters (T-046): the counts are of places; only sources that a place uses are listed. */
function fillEvidence() {
  const cc = {},
    sc = {};
  places.forEach((p) => {
    if (p.certainty) cc[p.certainty] = (cc[p.certainty] || 0) + 1;
    (p.sources || []).forEach((s) => (sc[s] = (sc[s] || 0) + 1));
  });
  if (!exKit()) return;
  drawChips($("#certChips"), Object.keys(CERT_LABELS).map((k) => ({ id: k, label: CERT_LABELS[k] })), state.certainty, cc);
  const used = sources.filter((s) => sc[s.id]);
  $("#srcLabel").hidden = $("#srcChips").hidden = !used.length;
  drawChips($("#srcChips"), used.map((s) => ({ id: s.id, label: s.title, title: s.citation || "" })), state.sources, sc);
}
function setData(p, n) {
  places = p;
  notes = n;
  by = {};
  n.forEach((x) => (by[x.place] ??= []).push(x));
  fillLangs();
  fillTypes();
}
// One list row (t-ex-row): symbol tile, name, dates, the old name or note text the search found, note count.
function fillRow(li, p, hits, l, q) {
  kit.fill(li, { name: label(p, l), when: placeWhen(p) || "" });
  li.querySelector(".ex-mk").title = typeLabel(p.type, l);
  const mk = li.querySelector("[data-icon]");
  if (mk.dataset.t !== p.type && typeof mrCanvas === "function") {
    mk.replaceChildren(mrCanvas(p.type, 16));
    mk.dataset.t = p.type;
  }
  const alias = nameMatch(p, q, l),
    hit = hits[0] ? hitParts(hits[0].text, q) : null,
    nn = (by[p.id] || []).length;
  kit.show(li.querySelector("[data-alias]"), !!alias);
  kit.fill(li, { alias: alias || "" }); // an old name found by the search (T-043)
  kit.show(li.querySelector("[data-hit]"), !!hit);
  kit.fill(li, { hitA: hit ? hit.a : "", hitM: hit ? hit.m : "", hitB: hit ? hit.b : "" });
  kit.show(li.querySelector("[data-nn]"), nn > 0);
  kit.fill(li, { nn });
  return li;
}
// The state block of the list (s060): empty (no match), loading, error. exState(null) shows the list again.
function exState(kind, msg, retry) {
  if (!exKit()) return;
  const box = $("#exState");
  if (!kind) {
    box.hidden = true;
    box.replaceChildren();
    $("#list").hidden = false;
    return;
  }
  const n = kit.tpl("t-ex-" + (kind === "empty" ? "empty" : kind === "loading" ? "loading" : "error"));
  kit.fill(n, { text: msg });
  const again = n.querySelector("[data-again]");
  if (again) {
    again.hidden = typeof retry !== "function";
    if (typeof retry === "function") again.addEventListener("click", retry);
  }
  box.replaceChildren(n);
  box.hidden = false;
  $("#list").hidden = true;
}
// The details of the open place (#detail) live in the dock under the list; the list keeps all its rows and the open one is marked.
function placeDetail() {
  const d = $("#detail");
  document.querySelectorAll("#list .ex-row.on").forEach((x) => x.classList.remove("on"));
  if (!cur) {
    d.hidden = true;
    dockSync();
    return;
  }
  let li = $(`#list .ex-row[data-id="${cur.id}"]`);
  if (!li && !exKit()) return dockSync();
  if (!li) {
    // the place is filtered out of the list: show its row anyway, so the open place always has a row
    exState(null);
    li = fillRow(kit.tpl("t-ex-row"), cur, [], $("#lang").value, "");
    li.dataset.id = cur.id;
    $("#list").prepend(li);
  }
  li.classList.add("on");
  d.hidden = false;
  dockSync();
  revealRow(li);
}
/** What run() needs from the sidebar fields (INTERFACES.md I-3). The Moment of the time bar lists the places by date (s022). */
const searchOptions = () => ({ q: $("#q").value, lang: $("#lang").value, sort: timeActive() ? "date" : $("#sort").value, period: periodBounds(), certainty: state.certainty, sources: state.sources });
const exCountText = (n, total, filtered) => (timeActive() ? `places at ${dateText({ fmt: "y", ts: timeState.at, mode: "approx", ts_to: null })}` : filtered ? `of ${total} places` : n === 1 ? "place" : "places");
function drawActive(l) {
  const acts = [
    ...[...state.types].map((t) => ["type:" + t, typeLabel(t, l)]),
    ...[...state.certainty].map((k) => ["cert:" + k, CERT_LABELS[k]]),
    ...[...state.sources].map((id) => ["src:" + id, (sources.find((s) => s.id === id) || {}).title || id]),
    ...(l ? [["lang", langName(l)]] : []),
    ...(periodActive() ? [["period", "Period " + spanText(dfSafe($("#fFrom .df")), dfSafe($("#fTo .df"))).replace(/^(from|until) /, "")]] : []),
    ...(timeActive() ? [["time", "Time: " + dateText({ fmt: "y", ts: timeState.at, mode: "exact", ts_to: null })]] : []),
  ];
  kit.list($("#fActive"), acts.map(([id, text]) => ({ id, text })), "t-ex-act", (n, it) => {
    kit.fill(n, { label: it.text });
    n.querySelector("[data-clear]").dataset.clear = it.id;
  });
  return acts.length;
}
function update() {
  const r = run(searchOptions()),
    l = $("#lang").value,
    q = $("#q").value.trim();
  const nf = state.types.size + state.certainty.size + state.sources.size + (l ? 1 : 0) + (periodActive() ? 1 : 0) + (timeActive() ? 1 : 0) + lyFilterCount();
  if (exKit()) {
    $("#fcount").textContent = nf || "";
    $("#fcount").hidden = !nf;
    const shown = drawActive(l);
    $("#activeBar").hidden = !(shown || lyFilterCount());
    $("#countN").textContent = r.length;
    $("#count").dataset.n = r.length;
    $("#countT").textContent = exCountText(r.length, places.length, nf > 0 || q !== "");
    document.querySelectorAll("#exSortMenu [data-sort]").forEach((b) => b.setAttribute("aria-current", String(b.dataset.sort === $("#sort").value)));
    r.length ? exState(null) : exState("empty");
    kit.list($("#list"), r.map(({ p, hits }) => ({ id: p.id, p, hits })), "t-ex-row", (li, it) => fillRow(li, it.p, it.hits, l, q));
  }
  placeDetail();
  const fc = {
    type: "FeatureCollection",
    features: r.map(({ p }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [p.lon, p.lat] },
      properties: {
        id: p.id,
        name: label(p, l),
        type: typeLabel(p.type, l),
        type_code: p.type,
        dates: placeWhen(p),
        halo: lyHalo(p.id),
        certainty: p.certainty || "", // T-046: the map draws a circle for approximate and disputed places
        radius_m: p.radius_m || 0,
        faded: timeLook(p) === "faded", // only possible at the moment of the time bar (T-040)
      },
    })),
  };
  AHM.map.setFeatures(fc);
  shRefresh(); // the borders follow the same filters
}
// Removing one active chip.
$("#activeBar").addEventListener("click", (e) => {
  const x = e.target.closest("[data-clear]"),
    k = x && x.dataset.clear;
  if (!k) return;
  if (k.startsWith("type:")) state.types.delete(k.slice(5));
  else if (k.startsWith("cert:")) state.certainty.delete(k.slice(5));
  else if (k.startsWith("src:")) state.sources.delete(k.slice(4));
  else if (k === "lang") {
    $("#lang").value = "";
    mountLangs(false);
  } else if (k === "period") initPeriod();
  else if (k === "time") return tbOff();
  fillTypes();
  update();
});
["q", "lang", "sort"].forEach((i) => $("#" + i).addEventListener("input", update));
// the period filter: two date fields (dfWire first, so a changed format is redrawn before the list is refiltered)
initPeriod();
["#fFrom", "#fTo"].forEach((s) => {
  dfWire($(s));
  ["input", "change"].forEach((ev) => $(s).addEventListener(ev, update));
});
const toggleIn = (set, k) => (set.has(k) ? set.delete(k) : set.add(k));
exOn($("#typeChips"), "[data-chip]", (e, b) => (toggleIn(state.types, b.dataset.v), fillTypes(), update()));
exOn($("#certChips"), "[data-chip]", (e, b) => (toggleIn(state.certainty, b.dataset.v), fillEvidence(), update()));
exOn($("#srcChips"), "[data-chip]", (e, b) => (toggleIn(state.sources, b.dataset.v), fillEvidence(), update()));
// Clear all: the filters; Reset filters (empty list): the filters and the search too.
function exReset(all) {
  if (all) $("#q").value = "";
  $("#lang").value = "";
  initPeriod();
  state.types.clear();
  state.certainty.clear();
  state.sources.clear();
  lyClearFilters();
  $("#geo").replaceChildren();
  searchFieldSync();
  mountLangs(false);
  fillTypes();
  update();
}
$("#exClearAll").addEventListener("click", () => exReset(false));
exOn($("#exState"), "[data-reset]", () => exReset(true));
// The filter button folds the filters; the sort menu is a popover (commandfor) with a fallback below.
$("#exFilterBtn").addEventListener("click", () => {
  const open = $("#exFilters").hidden;
  $("#exFilters").hidden = !open;
  $("#exFilterBtn").setAttribute("aria-expanded", String(open));
});
exOn($("#exSortMenu"), "[data-sort]", (e, b) => {
  $("#sort").value = b.dataset.sort;
  $("#sort").dispatchEvent(new Event("input", { bubbles: true }));
  exMenu(false);
});
const hasPopover = () => typeof HTMLElement !== "undefined" && "popover" in HTMLElement.prototype;
function exMenu(open) {
  const m = $("#exSortMenu");
  if (hasPopover()) open === false ? m.hidePopover() : m.togglePopover();
  else m.classList.toggle("ex-open", open !== false && !m.classList.contains("ex-open"));
}
// invoker commands: the button's commandfor/command does it; only a browser without them gets this one handler
if (typeof HTMLButtonElement !== "undefined" && !("commandForElement" in HTMLButtonElement.prototype)) exOn(document, '[commandfor][command="toggle-popover"]', (e, b) => (b.getAttribute("commandfor") === "exSortMenu" ? exMenu() : 0));
$("#fit").onclick = () => {
  AHM.map.fitTo(run(searchOptions()).map(({ p }) => [p.lon, p.lat]));
};
$("#list").addEventListener("click", (e) => {
  const li = e.target.closest("li[data-id]");
  if (!li || e.detail > 1) return; // the second click of a double click is left to the dblclick handler
  if (cur && cur.id === li.dataset.id && !editMk) closeDetail(); // a second click on the open place folds it
  else show(li.dataset.id);
});
// Double click on a place (map or list): open its details if they are not open yet, then move the map to it.
function focusPlace(id) {
  const p = places.find((x) => x.id === id);
  if (!p) return;
  if (!cur || cur.id !== id) show(id);
  AHM.map.focusPlace(id);
}
// A double click zooms; it must not select the name under the pointer (dragging still selects text).
[$("#list"), $("#lyList")].forEach((el) =>
  el.addEventListener("mousedown", (e) => {
    if (e.detail > 1) e.preventDefault();
  }),
);
$("#list").addEventListener("dblclick", (e) => {
  const li = e.target.closest("li[data-id]");
  if (li && !lyState.editing) focusPlace(li.dataset.id);
});
// ---- selected point on the map ----
const edit = (...a) => (AHM_CONFIG.canEdit ? a : []); // add/edit buttons only for people who may change data
// A click on an empty point of the map opens a small menu at that point (map.js): add place, route from, route to.
const pointActions = (p) => [
  ...(p && p.shapes && p.shapes.length ? [{ id: "border", icon: "area", label: "Open border: " + shapeName(shapeById(p.shapes[0].id), $("#lang").value) }] : []),
  AHM_CONFIG.canEdit ? { id: "add", icon: "plus", label: "Add place here" } : { id: "add", icon: "lock", label: "Add place here", locked: true },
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
  if (!pick || (action === "add" && !AHM_CONFIG.canEdit)) return;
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
// The place card (t-ex-card): header with symbol, name, dates, note count; tools; then names, evidence, layers, routes, notes. rest = null while the notes load.
function cardNode(p, l, rest) {
  const n = kit.tpl("t-ex-card"),
    nn = (by[p.id] || []).length,
    q = (x) => n.querySelector(x);
  kit.fill(n, { name: label(p, l), when: placeWhen(p) || "", nn });
  q(".ex-mk").title = typeLabel(p.type, l);
  if (typeof mrCanvas === "function") q("[data-icon]").replaceChildren(mrCanvas(p.type, 16));
  kit.show(q("[data-nn]"), nn > 0);
  kit.show(q("[data-act=editplace]"), AHM_CONFIG.canEdit);
  const mx = q("[data-act=dockmax]");
  mx.title = mx.ariaLabel = dockFull ? "Smaller panel" : "Larger panel";
  if (!rest) return n;
  q(".ex-cbody").hidden = false;
  q(".ex-cfoot").hidden = !AHM_CONFIG.canEdit;
  const names = q("[data-names]");
  p.names
    .filter((x) => !l || x.lang === l)
    .forEach((x, i) => {
      const s = kit.tpl("t-ex-nm");
      kit.fill(s, { name: x.name, lang: "[" + x.lang + "]" });
      s.lang = x.lang;
      names.append(...(i ? [" · "] : []), s);
    });
  const ev = evidenceNode(p);
  if (ev) q("[data-evidence]").append(ev);
  layersNode(p, l, n);
  const rt = typeof rtPlaceNode === "function" ? rtPlaceNode(p) : null;
  if (rt) q("[data-routes]").append(rt);
  if (rest.scope) {
    const sc = kit.tpl("t-ex-scope");
    kit.fill(sc, { names: rest.scope.map((id) => lyName(lyById(id), l)).join(", "), shown: rest.ns.length, total: rest.inLang.length });
    sc.querySelector("[data-s]").textContent = rest.scope.length > 1 ? "s" : "";
    q("[data-scope]").append(sc);
  }
  const bodies = {};
  rest.ns.forEach((x, i) => (bodies[x.id] = rest.bodies[i]));
  noteCtx = { ns: rest.ns, bodies };
  drawNotes(n);
  kit.show(q("[data-nonotes]"), !rest.ns.length);
  q("[data-tools]").hidden = !rest.ns.length;
  kit.fill(q("[data-tools]"), { count: rest.ns.length });
  const hint = q("[data-hint]");
  if (!AHM_CONFIG.canEdit) {
    hint.hidden = false;
    if (AHM_CONFIG.loggedIn) hint.textContent = "Adding places and notes is limited to administrators.";
    else {
      const a = document.createElement("a");
      a.href = AHM_CONFIG.loginUrl;
      a.textContent = "Log in";
      hint.append(a, " to add places and notes.");
    }
  }
  return n;
}
// Layers of the place: chips (x for editors) and the "Add to a layer" select; the clicks are handled by layers.js on #detail (data-lyact, #lyJoin).
function layersNode(p, l, card) {
  const can = AHM_CONFIG.canEdit,
    mine = layers.filter((x) => lyMembers[x.id].has(p.id)),
    others = layers.filter((x) => !lyMembers[x.id].has(p.id)),
    box = card.querySelector("[data-layers]"),
    join = card.querySelector("#lyJoin");
  mine.forEach((x) => {
    const c = kit.tpl("t-ex-lychip"),
      a = c.querySelector("a");
    kit.fill(c, { name: lyName(x, l) });
    a.href = "#layer-" + x.id;
    a.dataset.lid = c.querySelector("button").dataset.lid = x.id;
    c.querySelector(".ex-dot").style.background = x.color || "";
    kit.show(c.querySelector("button"), can);
    box.append(c);
  });
  if (!mine.length) box.append(Object.assign(document.createElement("span"), { className: "sn", textContent: "Not in any layer." }));
  others.forEach((x) => join.append(new Option(lyName(x, l), x.id)));
  join.hidden = !(can && others.length);
}
function evidenceNode(p) {
  const srcs = (p.sources || []).map(sourceById).filter(Boolean),
    cert = [p.certainty ? CERT_LABELS[p.certainty] : "", p.radius_m ? "about " + radiusText(p.radius_m) : ""].filter(Boolean).join(", ");
  if (!cert && !srcs.length) return null;
  const n = kit.tpl("t-ex-ev");
  kit.show(n.querySelector("[data-cert]"), !!cert);
  kit.fill(n, { cert });
  kit.show(n.querySelector("[data-srcs]"), srcs.length > 0);
  n.querySelector("[data-list]").append(
    ...srcs.flatMap((s, i) => {
      const a = kit.tpl("t-ex-src");
      kit.fill(a, { title: s.title });
      a.title = s.citation || "";
      if (/^https?:\/\//i.test(s.url || "")) a.href = s.url; // a link only for http(s)
      return [...(i ? ["; "] : []), a];
    }),
  );
  return n;
}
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
  if (exKit()) $("#detail").replaceChildren(cardNode(p, l, null)); // the new header at once: no frame shows the previous place
  placeDetail();
  history.replaceState(null, "", "#place-" + id);
  const bodies = await Promise.all(
    ns.map((n) => loadNoteBody(n).catch(() => n.text)),
  );
  if (seq !== showSeq) return; // another place was chosen while the notes were loading
  noteText = {};
  ns.forEach((n, i) => (noteText[n.id] = bodies[i]));
  shownId = p.id;
  if (!exKit()) return; // a node test page has no templates
  if (noteView.id !== p.id) Object.assign(noteView, { id: p.id, lang: "", desc: false, page: 0 });
  $("#detail").replaceChildren(cardNode(p, l, { scope, ns, inLang, bodies }));
  syncNoteAll();
  const body = $("#detail .dock-body");
  if (body && keepScroll) body.scrollTop = keepScroll;
}
let shownId = null; // the place whose details are drawn
// The notes of the open place: language chips, sort by date, 3 per page ("1–3 of 8").
const NOTES_PER_PAGE = 3,
  noteView = { id: null, lang: "", desc: false, page: 0 };
let noteCtx = null;
function drawNotes(root) {
  const box = root.querySelector("[data-notes]");
  if (!noteCtx || !box) return;
  const all = noteCtx.ns,
    langs = {};
  all.forEach((n) => (langs[n.lang] = (langs[n.lang] || 0) + 1));
  const codes = Object.keys(langs).sort((a, b) => langs[b] - langs[a] || a.localeCompare(b)),
    chips = root.querySelector("[data-nlangs]");
  kit.list(chips, [{ id: "all", v: "", label: "All", count: all.length }, ...codes.map((c) => ({ id: c, v: c, label: c, count: langs[c] }))], "t-ex-chip", (b, it) => {
    kit.fill(b, { label: it.label, count: it.count });
    b.dataset.v = it.v;
    b.classList.toggle("on", noteView.lang === it.v);
  });
  chips.hidden = codes.length < 2;
  let list = all.filter((n) => !noteView.lang || n.lang === noteView.lang);
  if (noteView.desc) list = list.slice().reverse();
  const pages = Math.max(1, Math.ceil(list.length / NOTES_PER_PAGE));
  noteView.page = Math.min(noteView.page, pages - 1);
  const from = noteView.page * NOTES_PER_PAGE,
    slice = list.slice(from, from + NOTES_PER_PAGE);
  box.replaceChildren(...slice.map((n) => noteNode(n, noteCtx.bodies[n.id])));
  const pager = root.querySelector("[data-pager]");
  pager.hidden = pages < 2;
  kit.list(root.querySelector("[data-pages]"), Array.from({ length: pages }, (_, i) => ({ id: String(i) })), "t-ex-pg", (b, it) => {
    b.textContent = +it.id + 1;
    b.dataset.pg = it.id;
    b.classList.toggle("btn-primary", +it.id === noteView.page);
  });
  root.querySelector("[data-pg=prev]").disabled = noteView.page === 0;
  root.querySelector("[data-pg=next]").disabled = noteView.page >= pages - 1;
  kit.fill(pager, { range: `${list.length ? from + 1 : 0}–${from + slice.length} of ${list.length}` });
  const sort = root.querySelector("[data-notesort]");
  sort.title = noteView.desc ? "Newest first" : "Oldest first";
  root.querySelector("[data-nonotes]").hidden = list.length > 0;
}
exOn($("#detail"), "[data-nlangs] [data-chip], [data-notesort], [data-pg]", (e, t) => {
  if (t.matches("[data-chip]")) (noteView.lang = t.dataset.v), (noteView.page = 0);
  else if (t.matches("[data-notesort]")) noteView.desc = !noteView.desc;
  else noteView.page = t.dataset.pg === "prev" ? noteView.page - 1 : t.dataset.pg === "next" ? noteView.page + 1 : +t.dataset.pg;
  drawNotes($("#detail"));
  syncNoteAll();
});
// One note: the kit's note (clamped to 3 lines, Show more / Show less); editors get the edit button.
function noteNode(n, text) {
  const el = fields.note({ title: n.title, lang: n.lang, when: n.date ? dateText(n.date) : "", text });
  el.dataset.nid = n.id;
  el.lang = n.lang;
  if (AHM_CONFIG.canEdit) {
    const b = kit.tpl("t-ex-noteact");
    b.dataset.id = n.id;
    el.querySelector("[data-actions]").append(b);
  }
  return el;
}
// "Expand all / Collapse all": shown when two or more notes are long enough to be clamped.
function syncNoteAll() {
  const all = $("#detail [data-note-all]");
  if (!all) return;
  const ms = [...$("#detail").querySelectorAll("[data-more]:not([hidden])")];
  all.hidden = ms.length < 2;
  all.textContent = ms.some((m) => m.textContent === "Show more") ? "Expand all" : "Collapse all";
}
$("#detail").addEventListener("click", (e) => {
  if (e.target.closest("[data-note-all]")) {
    const ms = [...$("#detail").querySelectorAll("[data-more]:not([hidden])")],
      open = ms.some((m) => m.textContent === "Show more"); // any folded: open all; else fold all
    ms.forEach((m) => (m.textContent === "Show more") === open && m.click());
  }
  if (e.target.closest("[data-note-all], [data-more]")) syncNoteAll();
});
function closeDetail() {
  stopEditPlace();
  cur = null;
  AHM.state.set('selected', null);
  update(); // folds the details and removes the highlight of the row
  history.replaceState(null, "", location.pathname + location.search);
}
