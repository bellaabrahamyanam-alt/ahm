// Sidebar places: filters and the result list, the selected point, and the place card (inline in the list, in the dock, on the whole panel).
// Rendering = clones of <template>s of the tpl-explore region (kit.tpl / kit.fill); no markup is built from strings here.
/** The language of the filter ("" = all). */
const exLang = () => $("#lang").value;
/** Adds 1 to the counter `k` of the object `o`. */
const bump = (o, k) => (o[k] = (o[k] || 0) + 1);
/** Adds `v` to the Set `s`, or removes it when it is already in. */
const toggleIn = (s, v) => (s.has(v) ? s.delete(v) : s.add(v));
const exEl = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
/** A snippet of a note with the searched text marked: text nodes and a <mark>, never markup from a string. */
function exHit(el, t, q) {
  const i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1;
  el.replaceChildren();
  if (i < 0) return el.append(t.slice(0, 100) + "…");
  const a = Math.max(0, i - 30);
  el.append((a ? "…" : "") + t.slice(a, i), exEl("mark", "", t.slice(i, i + q.length)), t.slice(i + q.length, i + q.length + 70) + "…");
}
const exIcons = {};
/** The symbol of a place type as an <img> node (cached data URL). */
function exIcon(type) {
  const i = exEl("img", "ti");
  i.alt = "";
  i.src = exIcons[typeof type === "object" && type ? JSON.stringify(type) : type] ||= iconCanvas(type, 16, 2).toDataURL();
  return i;
}
// ---- filters and results ----
function fillLangs() {
  const v = exLang();
  const langs = [
    ...new Set([
      ...places.flatMap((p) => p.names.map((n) => n.lang)),
      ...notes.map((n) => n.lang),
    ]),
  ].sort();
  if (typeof kit === "undefined") return; // the stand-in DOM of the Node tests has no template kit
  const sel = $("#lang");
  const opt = (text, value) => Object.assign(document.createElement("option"), { textContent: text, value });
  sel.replaceChildren(opt("All languages", ""), ...langs.map((l) => opt(`${langName(l)} (${l})`, l)));
  sel.value = v;
  exLangBuild();
}
// The language filter (s055): the top languages as chips, the rest in the "+N" picker (Foundation fields.langFilter). The search takes one language, so the newest pick wins.
let exLangNode = null;
function exLangBuild() {
  if (typeof fields === "undefined" || typeof kit === "undefined") return;
  const host = $("#langFilter"),
    cnt = {};
  places.forEach((p) => new Set([...p.names.map((n) => n.lang), ...(by[p.id] || []).map((n) => n.lang)]).forEach((c) => bump(cnt, c)));
  const open = !!(exLangNode && exLangNode.querySelector(".ahm-more").open),
    items = [...$("#lang").options].filter((o) => o.value).map((o) => ({ code: o.value, name: o.value, count: cnt[o.value] || 0 })),
    node = fields.langFilter(items, exLang() ? [exLang()] : [], 5);
  node.addEventListener("change", () => {
    const prev = exLang();
    $("#lang").value = node.selected().find((c) => c !== prev) || "";
    $("#lang").dispatchEvent(new Event("input", { bubbles: true }));
  });
  host.replaceChildren(node);
  node.querySelector(".ahm-more").open = open;
  exLangNode = node;
}
/** The chips follow #lang when code changes it (Reset, a removed chip, another tab). */
function exLangSync() {
  if (exLangNode && (exLangNode.selected()[0] || "") !== exLang()) exLangBuild();
}
/** One type filter chip, used by Explore, Borders and Routes: label, count, optional mark (a point type code or a node); on = selected. */
function exSqMark(color) {
  const i = kit.tpl("t-sqmark");
  i.style.setProperty("--c", color);
  return i;
}
function exChip(label, count, on, key, val, type) {
  const b = kit.tpl("t-ex-tchip");
  kit.fill(b, { label, count });
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", String(on));
  b.dataset[key] = val;
  if (type !== undefined) {
    const m = b.querySelector("[data-mark]");
    m.hidden = false;
    m.append(typeof type === "string" ? exIcon(type) : type);
  }
  return b;
}
function fillTypes() {
  if (typeof kit === "undefined") return;
  const c = {},
    l = exLang();
  places.forEach((p) => bump(c, p.type));
  $("#typeChips").replaceChildren(
    ...Object.keys(c)
      .sort((a, b) => typeLabel(a, l).localeCompare(typeLabel(b, l)))
      .map((t) => exChip(typeLabel(t, l), c[t], state.types.has(t), "t", t, t)),
  );
  renderTypes(); // the list of the Place types fold shows the same names and counts
  fillEvidence();
}
/** The certainty and source chips of Filters (T-046): the counts are of places; only sources that a place uses are listed. */
function fillEvidence() {
  if (typeof kit === "undefined") return;
  const cc = {},
    sc = {};
  places.forEach((p) => {
    if (p.certainty) bump(cc, p.certainty);
    (p.sources || []).forEach((s) => bump(sc, s));
  });
  $("#certChips").replaceChildren(...Object.keys(CERT_LABELS).map((k) => exChip(CERT_LABELS[k], cc[k] || 0, state.certainty.has(k), "cert", k)));
  const used = sources.filter((s) => sc[s.id]);
  $("#srcLabel").hidden = $("#srcChips").hidden = !used.length;
  $("#srcChips").replaceChildren(
    ...used.map((s) => {
      const b = exChip(s.title, sc[s.id], state.sources.has(s.id), "src", s.id);
      b.title = s.citation || "";
      return b;
    }),
  );
}
function setData(p, n) {
  places = p;
  notes = n;
  by = {};
  n.forEach((x) => (by[x.place] ??= []).push(x));
  fillLangs();
  fillTypes();
}
/** One row of the list (s1): symbol tile, name, dates, note count; an old name or a note found by the search is shown under it. */
function exRow(p, hits, l, q) {
  const li = kit.tpl("t-ex-row"),
    n = (by[p.id] || []).length,
    also = nameMatch(p, q, l);
  li.dataset.id = p.id;
  kit.fill(li, { name: label(p, l), when: placeWhen(p) || "", count: n, also: also ? "also called " + also : "" });
  li.querySelector("[data-mark]").append(exIcon(p.type));
  li.querySelector("[data-mark]").title = typeLabel(p.type, l);
  kit.show(li.querySelector("[data-nn]"), n > 0);
  kit.show(li.querySelector("[data-also]"), !!also);
  const hit = li.querySelector("[data-hit]");
  kit.show(hit, !!hits[0]);
  if (hits[0]) exHit(hit, hits[0].text, q);
  return li;
}
// The open place: ex.mode says where its card is. inline = it replaces its row in the list (s3, s71, s70); dock = under the list (s97); full = the whole panel (s98).
const ex = { mode: "inline", card: null };
function placeDetail() {
  if (typeof kit === "undefined") return; // the node tests run these scripts with a stand-in DOM
  const d = $("#detail");
  document.querySelectorAll("#list li.on").forEach((x) => x.classList.remove("on", "sel", "ex-open"));
  const full = !!cur && ex.mode === "full";
  $("#dock").classList.toggle("max", full);
  document.body.classList.toggle("ex-full", full);
  document.body.classList.toggle("ex-form", full && typeof editMk !== "undefined" && !!editMk);
  if (!cur) {
    d.hidden = true;
    d.replaceChildren();
    ex.card = null;
    dockSync();
    return;
  }
  let li = $(`#list li[data-id="${cur.id}"]`);
  if (!li) {
    // the place is filtered out of the list: show its row anyway, so the open place always has a row
    const e = $("#list .empty");
    if (e) e.remove();
    $("#list").prepend(exRow(cur, [], exLang(), ""));
    li = $("#list li");
  }
  li.classList.add("on"); // the open place is marked in its row (inline: the row is the card)
  if (ex.mode === "inline") {
    d.hidden = true;
    if (ex.card) {
      li.classList.add("ex-open");
      li.classList.remove("ex-row"); // the open card is the list item itself, not a row with a card inside
      li.replaceChildren(ex.card);
    }
  } else {
    li.classList.add("sel");
    if (ex.card && ex.card.parentNode !== d) d.replaceChildren(ex.card);
    d.hidden = false;
  }
  dockSync();
  exFit();
  revealRow(li);
}
/** What run() needs from the sidebar fields (INTERFACES.md I-3). */
const searchOptions = () => ({ q: $("#q").value, lang: exLang(), sort: $("#sort").value, period: periodBounds(), certainty: state.certainty, sources: state.sources });
/** The filter button badge, the removable chips with Clear all, and the count line "N places", "N of M places", "N places at c. 85 BCE" (s1, s2, s22, s60). */
function exHeader(n, nf) {
  if (typeof kit === "undefined") return;
  const l = exLang(),
    fc = $("#fcount"),
    chips = [
      ...[...state.types].map((t) => ["type:" + t, typeLabel(t, l)]),
      ...[...state.certainty].map((k) => ["cert:" + k, CERT_LABELS[k]]),
      ...[...state.sources].map((id) => ["src:" + id, (sourceById(id) || { title: id }).title]),
      ...(l ? [["lang", langName(l)]] : []),
      ...(periodActive() ? [["period", "Period " + exPeriodText()]] : []),
    ];
  fc.hidden = !nf;
  fc.textContent = nf || "";
  $("#fbtn").classList.toggle("on", nf > 0);
  $("#fActive").replaceChildren(
    ...chips.map(([k, t]) => {
      const c = kit.tpl("t-ex-fchip");
      kit.fill(c, { label: t });
      c.querySelector("[data-clear]").dataset.clear = k;
      return c;
    }),
  );
  $("#activeBar").hidden = !chips.length && !$("#lyActive").children.length;
  const total = places.length,
    when = timeActive() ? " at " + dateText({ fmt: "y", ts: timeState.at, mode: "approx", ts_to: null }) : "",
    count = $("#count");
  count.replaceChildren(exEl("b", "", String(n)), (n === total || when ? " places" : " of " + total + " places") + when);
}
/** "800 – 500 BCE", "from 335" or "until 1236" for the period fields. */
function exPeriodText() {
  const a = fields.dateSafe(periodNode("from")),
    b = fields.dateSafe(periodNode("to"));
  return spanText(a && !a.error ? a : null, b && !b.error ? b : null);
}
/** The point of a place for the map (properties: what the map draws and labels). */
const placeFeature = (p, l) => ({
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
});
function update() {
  exLangSync();
  const r = run(searchOptions()),
    l = exLang(),
    q = $("#q").value.trim();
  const nf = state.types.size + state.certainty.size + state.sources.size + (l ? 1 : 0) + (periodActive() ? 1 : 0) + lyFilterCount(); // the moment is not a filter: the count line says "at c. 85 BCE" (s22)
  exHeader(r.length, nf);
  if (typeof kit !== "undefined") $("#list").replaceChildren(...(r.length ? r.map(({ p, hits }) => exRow(p, hits, l, q)) : [kit.tpl("t-ex-none")]));
  placeDetail();
  const fc = { type: "FeatureCollection", features: r.map(({ p }) => placeFeature(p, l)) };
  AHM.map.setFeatures(fc);
  shRefresh(); // the borders follow the same filters
}
$("#activeBar").addEventListener("click", (e) => {
  const k = e.target.closest("[data-clear]") && e.target.closest("[data-clear]").dataset.clear;
  if (!k) return;
  if (k === "all") return exReset();
  if (k.startsWith("type:")) state.types.delete(k.slice(5));
  else if (k.startsWith("cert:")) state.certainty.delete(k.slice(5));
  else if (k.startsWith("src:")) state.sources.delete(k.slice(4));
  else if (k === "lang") $("#lang").value = "";
  else if (k === "period") initPeriod();
  else if (k === "time") return tbOff();
  fillTypes();
  update();
});
// the sort button cycles the hidden #sort (A-Z, By date); its tooltip names the current order
$("#sortBtn").addEventListener("click", () => {
  const s = $("#sort");
  s.value = s.value === "name" ? "date" : "name";
  s.dispatchEvent(new Event("input", { bubbles: true }));
});
$("#sort").addEventListener("input", () => {
  const d = $("#sort").value === "date";
  $("#sortBtn").title = "Sort: " + (d ? "By date" : "A–Z") + " (click for " + (d ? "A–Z" : "By date") + ")";
});
// the filter button folds the panel of Filters
$("#fbtn").addEventListener("click", () => {
  const p = $("#fpanel");
  p.hidden = !p.hidden;
  $("#fbtn").setAttribute("aria-expanded", String(!p.hidden));
});
["q", "lang", "sort"].forEach((i) =>
  $("#" + i).addEventListener("input", update),
);
// one format for both fields: a format chosen in one is copied to the other
["from", "to"].forEach((which) =>
  $(which === "from" ? "#fFrom" : "#fTo").addEventListener("change", () => {
    const a = periodNode(which),
      b = periodNode(which === "from" ? "to" : "from");
    if (a && b && a.dataset.fmt !== b.dataset.fmt) fields.dateSetFmt(b, a.dataset.fmt);
  }),
);
// the period filter: two date fields
initPeriod();
["#fFrom", "#fTo"].forEach((id) => ["input", "change"].forEach((ev) => $(id).addEventListener(ev, update)));
$("#typeChips").addEventListener("click", (e) => {
  const t = e.target.closest("[data-t]");
  if (!t) return;
  toggleIn(state.types, t.dataset.t);
  fillTypes();
  update();
});
$("#certChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cert]");
  if (!b) return;
  toggleIn(state.certainty, b.dataset.cert);
  fillEvidence();
  update();
});
$("#srcChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-src]");
  if (!b) return;
  toggleIn(state.sources, b.dataset.src);
  fillEvidence();
  update();
});
/** Clears the search and every filter (Clear all, Reset filters). */
function exReset() {
  ["q", "lang"].forEach((i) => ($("#" + i).value = ""));
  initPeriod();
  state.types.clear();
  state.certainty.clear();
  state.sources.clear();
  lyClearFilters();
  $("#geo").replaceChildren();
  searchFieldSync();
  fillTypes();
  update();
}
$("#fit").onclick = () => {
  AHM.map.fitTo(run(searchOptions()).map(({ p }) => [p.lon, p.lat]));
};
$("#list").addEventListener("click", (e) => {
  if (e.target.closest("[data-ex=reset]")) return exReset();
  const li = e.target.closest("li[data-id]");
  if (!li || e.target.closest(".ex-card") || e.detail > 1) return; // the card has its own buttons; the second click of a double click is left to dblclick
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
// A click on an empty point of the map opens a small menu at that point (map.js): add place, route from, route to.
const pointActions = (p) => [
  ...(p && p.shapes && p.shapes.length ? [{ id: "border", icon: "area", label: "Open border: " + shapeName(shapeById(p.shapes[0].id), exLang()) }] : []),
  ...(AHM_CONFIG.canEdit ? [{ id: "add", icon: "plus", label: "Add place here" }] : []),
  { id: "from", icon: "route-from", label: "Route from here" },
  { id: "to", icon: "route-to", label: "Route to here" },
  ...(AHM_CONFIG.canEdit ? [] : [{ id: "add", icon: "lock", label: "Add place here", disabled: true }]), // shown, greyed, with the reason below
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
    newPlace(pick);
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
// ---- the place card (one template, t-ex-card, in three places: s3/s71/s70 inline, s97 dock, s98 whole panel) ----
const evCert = (p) => [p.certainty ? CERT_LABELS[p.certainty] : "", p.radius_m ? "about " + radiusText(p.radius_m) : ""].filter(Boolean).join(", ");
/** Certainty, radius and sources of the card (T-046). Only http(s) sources are links. */
function exFillEvidence(card, p) {
  const cert = evCert(p),
    srcs = (p.sources || []).map(sourceById).filter(Boolean),
    certEl = card.querySelector("[data-cert]"),
    srcEl = card.querySelector("[data-srcs]");
  kit.show(certEl, !!cert);
  certEl.textContent = cert ? "Certainty: " + cert : "";
  kit.show(srcEl, !!srcs.length);
  card.querySelector("[data-srclist]").append(
    ...srcs.flatMap((s, i) => {
      const x = /^https?:\/\//i.test(s.url || "") ? exEl("a", "", s.title) : exEl("span", "", s.title);
      if (x.tagName === "A") Object.assign(x, { href: s.url, target: "_blank", rel: "noopener noreferrer" });
      x.title = s.citation || "";
      return i ? ["; ", x] : [x];
    }),
  );
}
/** The routes through the place, as chips (the route shortcuts are buttons of the template). */
function exFillRoutes(card, p, l) {
  const through = typeof shapes !== "undefined" ? routesThrough(shapes.filter(isRoute), p.id) : [];
  card.querySelector("[data-rtchips]").append(
    ...through.map((r) => {
      const b = kit.tpl("t-ex-rtchip");
      kit.fill(b, { label: shapeName(r, l) });
      b.dataset.rid = r.id;
      return b;
    }),
  );
  kit.show(card.querySelector("[data-noroute]"), !through.length);
}
/** Visitors get the lock line instead of the add buttons. */
function exFillLock(card, mode) {
  const lock = card.querySelector("[data-lock]");
  lock.hidden = AHM_CONFIG.canEdit || !lock.dataset.in.split(" ").includes(mode);
  if (AHM_CONFIG.canEdit) return;
  const msg = lock.querySelector("[data-lockmsg]");
  if (AHM_CONFIG.loggedIn) msg.textContent = "Adding places and notes is limited to administrators.";
  else {
    const a = exEl("a", "", "Log in");
    a.href = AHM_CONFIG.loginUrl;
    msg.append("Adding places and notes is limited to administrators. ", a);
  }
}
/** Fills the card for place p in the given mode from the cached notes (ex.data). */
function exBuild(p, mode) {
  const l = exLang(),
    can = AHM_CONFIG.canEdit,
    { ns, inLang, scope } = ex.data,
    card = kit.tpl("t-ex-card");
  card.dataset.mode = mode;
  card.dataset.id = p.id;
  kit.fill(card, { name: label(p, l), when: placeWhen(p) || "", count: inLang.length, notes: `Notes · ${inLang.length}` });
  const mk = card.querySelector("[data-mark]");
  mk.append(exIcon(p.type));
  mk.title = typeLabel(p.type, l);
  card.querySelectorAll("[data-in]").forEach((el) => (el.hidden = !el.dataset.in.split(" ").includes(mode)));
  card.querySelectorAll("[data-can]").forEach((el) => (el.hidden = el.hidden || !can));
  card.querySelector(".ex-h").setAttribute("aria-expanded", "true");
  // the names, each with its language tag (no dots between)
  card.querySelector("[data-names]").append(
    ...p.names
      .filter((n) => !l || n.lang === l)
      .map((n) => {
        const s = kit.tpl("t-ex-name");
        kit.fill(s, { name: n.name, lang: n.lang });
        s.firstElementChild.lang = n.lang;
        return s;
      }),
  );
  exFillEvidence(card, p);
  // layers (chips with a colour dot and x) and the "Add to a layer" menu
  const mine = layers.filter((x) => lyMembers[x.id].has(p.id)),
    others = layers.filter((x) => !lyMembers[x.id].has(p.id));
  const secs = fields.layerSection(
    mine.map((x) => ({ id: x.id, name: lyName(x, l), color: x.color })),
    others.map((x) => ({ id: x.id, name: lyName(x, l), color: x.color || "var(--ahm-muted)" })),
    { can, onOpen: (lid) => (closeDetail(), lyOpen(lid)), onLeave: (lid) => exLayerChange({ id: lid, op: "remove" }), onAdd: (lid) => exLayerChange({ id: lid, op: "add" }) },
  );
  card.querySelector("[data-layers]").replaceChildren(secs);
  exFillRoutes(card, p, l);
  // notes of the place; when a layer is open only its notes are shown, with a line to show all
  const scopeEl = card.querySelector("[data-scope]");
  kit.show(scopeEl, !!scope);
  if (scope) kit.fill(scopeEl, { scope: `Notes of the layer${scope.length > 1 ? "s" : ""} ${scope.map((id) => lyName(lyById(id), l)).join(", ")} (${ns.length} of ${inLang.length}) ·` });
  noteList(card.querySelector("[data-notes]"), {
    key: "place",
    items: ns.map((n) => ({ id: n.id, title: n.title, lang: n.lang, when: n.date ? dateText(n.date) : "", text: String(noteText[n.id] ?? n.text).trim() })),
    can,
    managed: true,
    after: exFit,
  });
  kit.show(card.querySelector("[data-nonotes]"), !ns.length);
  exFillLock(card, mode);
  return card;
}
let showSeq = 0;
/** Opens place `id` as the inline card (or in the given mode); the notes are loaded first, so the card appears whole. */
async function show(id, mode) {
  const p = places.find((x) => x.id === id);
  if (!p) return;
  if (lyState.editing) return lyToggleMember(id); // choosing places for a layer
  if (curTab !== "explore") tab("explore"); // the list lives in the Explore tab
  stopEditPlace();
  AHM.map.hideMenu(); // a chosen place replaces the point menu and its pin
  const l = exLang(),
    scope = lyScope(id, true),
    inLang = (by[id] || []).filter((n) => !l || n.lang === l),
    ns = inLang
      .filter((n) => lyNoteVisible(n, scope))
      .sort((a, b) => byDateKey({ date_from: a.date }, { date_from: b.date }) || a.title.localeCompare(b.title)),
    seq = ++showSeq;
  if (!cur || cur.id !== id) ex.mode = "inline"; // another place starts as the inline card
  if (mode) ex.mode = mode;
  cur = p;
  AHM.state.set("selected", p.id);
  const bodies = await Promise.all(ns.map((n) => loadNoteBody(n).catch(() => n.text)));
  if (seq !== showSeq) return; // another place was chosen while the notes were loading
  noteText = {};
  ns.forEach((n, i) => (noteText[n.id] = bodies[i]));
  if (shownId !== p.id) noteOpen.clear(); // another place: its notes start folded
  ex.fresh = shownId !== p.id; // a card for a new place opens with the height animation
  shownId = p.id;
  ex.data = { ns, inLang, scope };
  exRender();
  history.replaceState(null, "", "#place-" + id);
}
/** Draws the card again for the current mode from the cached notes (a mode change needs no new load). */
function exRender() {
  if (typeof kit === "undefined" || !cur || !ex.data) return; // the node tests run these scripts with a stand-in DOM
  const keep = ex.card && ex.card.querySelector(".ex-b"),
    top = keep ? keep.scrollTop : 0;
  ex.card = exBuild(cur, ex.mode);
  if (ex.fresh && ex.mode === "inline" && exAnimates()) {
    ex.card.dataset.anim = ""; // @starting-style gives the body its closed height for the first frame
    setTimeout(() => ex.card && delete ex.card.dataset.anim, 320);
  }
  ex.fresh = false;
  update(); // draws the list again (the row of the open place is the card, or a plain row) and mounts the card
  const body = $("#detail .ex-b");
  if (body && top) body.scrollTop = top;
}
/** The body animates its height only where interpolate-size exists and the reader allows motion. */
const exAnimates = () => typeof CSS !== "undefined" && CSS.supports("interpolate-size: allow-keywords") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A second click on the open place folds the card (height animation), then closes it. */
function exFold() {
  const card = ex.card;
  if (!card || !exAnimates()) return closeDetail();
  if (card.dataset.closing !== undefined) return;
  card.dataset.closing = "";
  card.querySelector(".ex-h").setAttribute("aria-expanded", "false");
  const body = card.querySelector(".ex-b");
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    closeDetail();
  };
  body.addEventListener("transitionend", end, { once: true });
  setTimeout(end, 320);
}
function exMode(mode) {
  ex.mode = mode;
  exRender();
  try {
    localStorage.setItem("ahm-dock-max", mode === "full" ? "1" : "0");
  } catch (e) {}
}
// ---- long notes: clamped to 3 lines (CSS), "Show more" only on a note that really is longer ----
const noteOpen = new Set(); // ids of long notes the reader has opened; kept while the card is redrawn
let shownId = null; // the place whose card is drawn
function exFit() {
  const root = ex.card;
  if (!root) return;
  let longs = 0,
    folded = 0;
  root.querySelectorAll(".ex-note").forEach((note) => {
    const open = noteOpen.has(note.dataset.nid),
      long = fields.noteFit(note, open);
    if (long) longs++;
    if (long && !open) folded++;
  });
  const all = root.querySelector("[data-ex=expandall]");
  if (!all) return; // the edit form has replaced the body of the card: no notes to fit
  all.hidden = !longs;
  all.querySelector("[data-bind=alllabel]").textContent = folded ? "Expand all" : "Collapse all";
  all.setAttribute("aria-expanded", String(!folded));
}
// A narrower or wider sidebar re-wraps the text: measure the notes again (only when the width really changed).
if (typeof ResizeObserver !== "undefined") {
  let lastW = 0,
    raf = 0;
  new ResizeObserver(() => {
    const w = $("#side").clientWidth;
    if (!w || w === lastW) return;
    lastW = w;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(exFit);
  }).observe($("#side"));
}
async function exLayerChange(body) {
  try {
    await postJSON(AHM_CONFIG.url.layerSave, { layer_members: { id: body.id, [body.op]: [cur.id] } });
    await lyReload();
    show(cur.id);
  } catch (x) {
    dialogs.toast(x.message, "error");
  }
}
const exPoint = () => ({ lon: cur.lon, lat: cur.lat, name: label(cur, exLang()) });
// one delegated handler for every button of the card, in whichever place it sits
$("#side").addEventListener("click", (e) => {
  const b = e.target.closest(".ex-card [data-ex]");
  if (!b || !cur) return;
  const a = b.dataset.ex,
    id = b.closest("[data-lid]") ? b.closest("[data-lid]").dataset.lid : b.dataset.lid;
  if (a === "noteall") {
    e.preventDefault();
    lyState.noteAll = true;
    show(cur.id);
  } else if (a === "head") {
    if (ex.mode === "inline" && !editMk) exFold(); // a second click on the open place folds it
  } else if (a === "size") exMode(ex.mode === "dock" ? "full" : "dock");
  else if (a === "close") closeDetail();
  else if (a === "edit") {
    exMode("dock");
    editPlace(cur);
  } else if (a === "from" || a === "to") act(a, exPoint());
  else if (a === "locate") AHM.map.focusPlace(cur.id);
  else if (a === "addnote") exNoteForm(null);
  else if (a === "editnote") exNoteForm(notes.find((n) => n.id === b.dataset.id));
  else if (a === "delnote") exDeleteNote(notes.find((n) => n.id === b.dataset.id), b.closest("[data-note]"));
  else if (a === "openroute") rtOpen(b.dataset.rid, true);
  else if (a === "startroute") {
    tab("routes");
    rtStartDraw({ mode: "new", startPlace: cur.id });
  } else if (a === "findpath") {
    rts.open = null;
    tab("routes");
    $("#rtFinder").open = true;
    $("#rtFrom").value = ([...rtKeys()].find(([, pid]) => pid === cur.id) || [""])[0];
    $("#rtTo").focus();
  } else if (a === "more") {
    const n = b.closest(".ex-note");
    toggleIn(noteOpen, n.dataset.nid);
    exFit();
  } else if (a === "expandall") {
    const open = [...ex.card.querySelectorAll(".ex-note")].some((n) => !noteOpen.has(n.dataset.nid));
    ex.card.querySelectorAll(".ex-note").forEach((n) => (open ? noteOpen.add(n.dataset.nid) : noteOpen.delete(n.dataset.nid)));
    exFit();
  }
});
/** The note form of the open place (s046 edit inline, s067 new note on the whole panel), in the notes of the card. */
function exNoteForm(note) {
  if (!cur || !ex.card) return;
  const l = exLang(),
    mine = layers.filter((x) => lyMembers[x.id].has(cur.id)).sort((a, b) => lyName(a, l).localeCompare(lyName(b, l))),
    ctx = [...(lyState.open ? [lyState.open] : []), ...lyState.only],
    o = {
      title: (note ? "Edit note" : "New note") + " · " + label(cur, l),
      note,
      layers: mine.map((x) => ({ id: x.id, name: lyName(x, l) })),
      checked: note ? note.layers || [] : ctx.filter((id) => mine.some((x) => x.id === id)),
      save: async (n, ids) => {
        n.layers = ids;
        await saveAndShow({ place_id: cur.id, note: n });
      },
      cancel: () => show(cur.id),
    };
  // new or edited, the form opens in place of the notes list inside the card: nothing else on the panel moves
  o.hide = ["[data-nonotes]", "[data-scope]", '[data-ex="addnote"]', '[data-ex="expandall"]'].map((q) => ex.card.querySelector(q));
  return noteOpenIn(ex.card.querySelector("[data-notes]"), o);
}
/** The trash of a note (s68): asks first. The server has no place-note delete yet (request in the report), so a "yes" only says so. */
async function exDeleteNote(n, row) {
  if (!n || !row || typeof dialogs === "undefined") return;
  if (await noteAsk(row, `Delete the note “${n.title}”? It is removed from this place.`)) dialogs.toast("Deleting a place note is not supported by the server yet.", "error");
}
function closeDetail() {
  stopEditPlace();
  cur = null;
  ex.mode = "inline";
  ex.data = ex.card = null;
  AHM.state.set("selected", null);
  update(); // folds the details and removes the highlight of the row
  history.replaceState(null, "", location.pathname + location.search);
}
