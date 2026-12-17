// Sidebar places: filters and the result list, the selected point, and the place card (inline in the list, in the dock, on the whole panel).
// Rendering = clones of <template>s of the tpl-explore region (kit.tpl / kit.fill); no markup is built from strings here.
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
  const v = $("#lang").value;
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
  places.forEach((p) => new Set([...p.names.map((n) => n.lang), ...(by[p.id] || []).map((n) => n.lang)]).forEach((c) => (cnt[c] = (cnt[c] || 0) + 1)));
  const open = !!(exLangNode && exLangNode.querySelector(".ahm-more").open),
    items = [...$("#lang").options].filter((o) => o.value).map((o) => ({ code: o.value, name: o.value, count: cnt[o.value] || 0 })),
    node = fields.langFilter(items, $("#lang").value ? [$("#lang").value] : [], 5);
  node.addEventListener("change", () => {
    const prev = $("#lang").value;
    $("#lang").value = node.selected().find((c) => c !== prev) || "";
    $("#lang").dispatchEvent(new Event("input", { bubbles: true }));
  });
  host.replaceChildren(node);
  node.querySelector(".ahm-more").open = open;
  exLangNode = node;
}
/** The chips follow #lang when code changes it (Reset, a removed chip, another tab). */
function exLangSync() {
  if (exLangNode && (exLangNode.selected()[0] || "") !== $("#lang").value) exLangBuild();
}
/** One chip of Filters: label, count, optional symbol; on = selected (s2). */
function exChip(label, count, on, key, val, type) {
  const b = kit.tpl("t-ex-tchip");
  kit.fill(b, { label, count });
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", String(on));
  b.dataset[key] = val;
  if (type !== undefined) {
    const m = b.querySelector("[data-mark]");
    m.hidden = false;
    m.append(exIcon(type));
  }
  return b;
}
function fillTypes() {
  if (typeof kit === "undefined") return;
  const c = {},
    l = $("#lang").value;
  places.forEach((p) => (c[p.type] = (c[p.type] || 0) + 1));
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
    if (p.certainty) cc[p.certainty] = (cc[p.certainty] || 0) + 1;
    (p.sources || []).forEach((s) => (sc[s] = (sc[s] || 0) + 1));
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
  const here = typeof curTab === "undefined" || curTab === "explore"; // another tab hides the card of the place but keeps it open (it is back when Explore is)
  $("#dock").classList.toggle("max", !!cur && here && ex.mode === "full");
  document.body.classList.toggle("ex-full", !!cur && here && ex.mode === "full");
  document.body.classList.toggle("ex-form", !!cur && here && ex.mode === "full" && typeof editMk !== "undefined" && !!editMk);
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
    $("#list").prepend(exRow(cur, [], $("#lang").value, ""));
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
    d.hidden = !here;
  }
  dockSync();
  exFit();
  revealRow(li);
}
/** What run() needs from the sidebar fields (INTERFACES.md I-3). */
const searchOptions = () => ({ q: $("#q").value, lang: $("#lang").value, sort: $("#sort").value, period: periodBounds(), certainty: state.certainty, sources: state.sources });
/** The filter button badge, the removable chips with Clear all, and the count line "N places", "N of M places", "N places at c. 85 BCE" (s1, s2, s22, s60). */
function exHeader(n, nf) {
  if (typeof kit === "undefined") return;
  const l = $("#lang").value,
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
  const a = dfSafe($("#fFrom .df")),
    b = dfSafe($("#fTo .df"));
  return spanText(a && !a.error ? a : null, b && !b.error ? b : null);
}
function update() {
  exLangSync();
  exPeriodExact(); // a reset of the footer brings back "Any"
  const r = run(searchOptions()),
    l = $("#lang").value,
    q = $("#q").value.trim();
  const nf = state.types.size + state.certainty.size + state.sources.size + (l ? 1 : 0) + (periodActive() ? 1 : 0) + lyFilterCount(); // the moment is not a filter: the count line says "at c. 85 BCE" (s22)
  exHeader(r.length, nf);
  if (typeof kit !== "undefined") $("#list").replaceChildren(...(r.length ? r.map(({ p, hits }) => exRow(p, hits, l, q)) : [kit.tpl("t-ex-none")]));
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
$("#activeBar").addEventListener("click", (e) => {
  const k = e.target.closest("[data-clear]") && e.target.closest("[data-clear]").dataset.clear;
  if (!k) return;
  if (k === "all") return exReset();
  if (k.startsWith("type:")) state.types.delete(k.slice(5));
  else if (k.startsWith("cert:")) state.certainty.delete(k.slice(5));
  else if (k.startsWith("src:")) state.sources.delete(k.slice(4));
  else if (k === "lang") $("#lang").value = "";
  else if (k === "period") (initPeriod(), exPeriodExact());
  else if (k === "time") return tbOff();
  fillTypes();
  update();
});
// the filter button folds the panel of Filters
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
$("#fbtn").addEventListener("click", () => {
  const p = $("#fpanel");
  p.hidden = !p.hidden;
  $("#fbtn").setAttribute("aria-expanded", String(!p.hidden));
});
["q", "lang", "sort"].forEach((i) =>
  $("#" + i).addEventListener("input", update),
);
/** An empty field means "no limit" (s2): the Period fields always show their inputs, so "Any" becomes "Exact" with nothing typed. */
function exPeriodExact() {
  ["#fFrom", "#fTo"].forEach((id) => {
    const m = $(id + " .df-mode");
    if (m && m.value === "none") {
      m.value = "exact";
      m.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
}
// one format chip for both fields: the first field's format is copied to the second
$("#fFrom").addEventListener("change", (e) => {
  const to = $("#fTo .df-fmt");
  if (e.target.matches(".df-fmt") && to && to.value !== e.target.value) {
    to.value = e.target.value;
    to.dispatchEvent(new Event("change", { bubbles: true }));
  }
});
// Escape and a click outside close the open pickers (the language "+N", the date format); Escape then does nothing else
const exOpenMenus = () => [...document.querySelectorAll("#side details.ahm-more[open], #side details.ahm-fmt[open]")];
document.addEventListener(
  "keydown",
  (e) => {
    const o = exOpenMenus();
    if (e.key !== "Escape" || !o.length) return;
    o.forEach((d) => (d.open = false));
    e.stopImmediatePropagation();
  },
  true,
);
document.addEventListener("click", (e) => exOpenMenus().forEach((d) => d.contains(e.target) || (d.open = false)));
// the period filter: two date fields (dfWire first, so a changed format is redrawn before the list is refiltered)
initPeriod();
["#fFrom", "#fTo"].forEach((s) => {
  dfWire($(s));
  ["input", "change"].forEach((ev) => $(s).addEventListener(ev, update));
});
exPeriodExact();
$("#typeChips").addEventListener("click", (e) => {
  const t = e.target.closest("[data-t]");
  if (!t) return;
  state.types.has(t.dataset.t)
    ? state.types.delete(t.dataset.t)
    : state.types.add(t.dataset.t);
  fillTypes();
  update();
});
$("#certChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cert]");
  if (!b) return;
  state.certainty.has(b.dataset.cert) ? state.certainty.delete(b.dataset.cert) : state.certainty.add(b.dataset.cert);
  fillEvidence();
  update();
});
$("#srcChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-src]");
  if (!b) return;
  state.sources.has(b.dataset.src) ? state.sources.delete(b.dataset.src) : state.sources.add(b.dataset.src);
  fillEvidence();
  update();
});
/** Clears the search and every filter (Clear all, Reset filters). */
function exReset() {
  ["q", "lang"].forEach((i) => ($("#" + i).value = ""));
  initPeriod();
  exPeriodExact();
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
  ...(p && p.shapes && p.shapes.length ? [{ id: "border", icon: "area", label: "Open border: " + shapeName(shapeById(p.shapes[0].id), $("#lang").value) }] : []),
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
/** Fills the card for place p in the given mode from the cached notes (ex.data). */
function exBuild(p, mode) {
  const l = $("#lang").value,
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
  // certainty, radius and sources (T-046)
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
  // layers (chips with a colour dot and x) and the "Add to a layer" menu
  const mine = layers.filter((x) => lyMembers[x.id].has(p.id)),
    others = layers.filter((x) => !lyMembers[x.id].has(p.id));
  card.querySelector("[data-lychips]").append(
    ...mine.map((x) => {
      const c = kit.tpl("t-ex-lychip");
      kit.fill(c, { label: lyName(x, l) });
      c.dataset.lid = x.id;
      c.querySelector("[data-dot]").style.setProperty("--c", x.color || "var(--ahm-muted)");
      c.querySelector("[data-can]").hidden = !can;
      return c;
    }),
  );
  kit.show(card.querySelector("[data-nolayer]"), !mine.length);
  // "Add to a layer": one in-flow list inside the card (no top-layer popover, so it needs no anchor positioning)
  const list = card.querySelector("[data-lylist]");
  list.append(
    ...(others.length
      ? others.map((x) => {
          const b = kit.tpl("t-ex-menuitem");
          kit.fill(b, { label: lyName(x, l) });
          b.dataset.lid = x.id;
          b.querySelector("[data-dot]").style.setProperty("--c", x.color || "var(--ahm-muted)");
          return b;
        })
      : [kit.tpl("t-ex-lyempty")]),
  );
  card.querySelector("[data-lychips]").append(card.querySelector(".ex-add")); // the dashed chip sits in the row of the layer chips (s3)
  // routes through the place, and the two route shortcuts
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
  // notes of the place; when a layer is open only its notes are shown, with a line to show all
  const scopeEl = card.querySelector("[data-scope]");
  kit.show(scopeEl, !!scope);
  if (scope) kit.fill(scopeEl, { scope: `Notes of the layer${scope.length > 1 ? "s" : ""} ${scope.map((id) => lyName(lyById(id), l)).join(", ")} (${ns.length} of ${inLang.length}) ·` });
  card.querySelector("[data-notes]").append(
    ...ns.map((n) => {
      const a = kit.tpl("t-ex-note");
      a.dataset.nid = n.id;
      a.lang = n.lang;
      kit.fill(a, { title: n.title, lang: n.lang, when: n.date ? dateText(n.date) : "No date", text: String(noteText[n.id] ?? n.text).trim() });
      a.querySelector("[data-ex=editnote]").dataset.id = n.id;
      a.querySelector("[data-ex=delnote]").dataset.id = n.id;
      a.querySelectorAll("[data-can]").forEach((x) => (x.hidden = !can));
      return a;
    }),
  );
  kit.show(card.querySelector("[data-nonotes]"), !ns.length);
  // visitors: the lock line instead of the add buttons
  const lock = card.querySelector("[data-lock]");
  lock.hidden = can || !lock.dataset.in.split(" ").includes(mode);
  if (!can) {
    const msg = lock.querySelector("[data-lockmsg]");
    if (AHM_CONFIG.loggedIn) msg.textContent = "Adding places and notes is limited to administrators.";
    else {
      const a = exEl("a", "", "Log in");
      a.href = AHM_CONFIG.loginUrl;
      msg.append("Adding places and notes is limited to administrators. ", a);
    }
  }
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
  const l = $("#lang").value,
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
    const text = note.querySelector("p"),
      btn = note.querySelector("[data-ex=more]"),
      open = noteOpen.has(note.dataset.nid);
    text.classList.toggle("ex-clamp", !open);
    const long = open || text.scrollHeight > text.clientHeight + 1; // folded text that does not fit its 3 lines
    btn.hidden = !long;
    btn.querySelector("[data-bind=morelabel]").textContent = open ? "Show less" : "Show more";
    btn.setAttribute("aria-expanded", String(open));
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
// open or close the one "Add to a layer" list of the card; both the tools icon and the dashed button drive it
function exLayerList(open) {
  const list = ex.card && ex.card.querySelector("[data-lylist]");
  if (!list) return;
  const on = open === undefined ? list.hidden : open;
  list.hidden = !on;
  ex.card.querySelectorAll('[data-ex="lytoggle"]').forEach((b) => b.setAttribute("aria-expanded", String(on)));
  if (on) {
    list.scrollIntoView({ block: "nearest" });
    const first = list.querySelector("button");
    if (first) first.focus();
  }
}
const exPoint = () => ({ lon: cur.lon, lat: cur.lat, name: label(cur, $("#lang").value) });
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
  } else if (a === "size") exMode(ex.mode === "inline" ? "dock" : ex.mode === "dock" ? "full" : "dock");
  else if (a === "close") closeDetail();
  else if (a === "edit") {
    exMode("dock");
    editPlace(cur);
  } else if (a === "from" || a === "to") act(a, exPoint());
  else if (a === "locate") AHM.map.focusPlace(cur.id);
  else if (a === "addnote") act("note", cur);
  else if (a === "editnote") openDlg("note", cur, notes.find((n) => n.id === b.dataset.id));
  else if (a === "delnote") exDeleteNote(notes.find((n) => n.id === b.dataset.id));
  else if (a === "lytoggle") exLayerList();
  else if (a === "joinlayer") exLayerChange({ id, op: "add" });
  else if (a === "leave") exLayerChange({ id, op: "remove" });
  else if (a === "golayer") {
    closeDetail();
    lyOpen(id);
  } else if (a === "openroute") rtOpen(b.dataset.rid, true);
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
    noteOpen.has(n.dataset.nid) ? noteOpen.delete(n.dataset.nid) : noteOpen.add(n.dataset.nid);
    exFit();
  } else if (a === "expandall") {
    const open = [...ex.card.querySelectorAll(".ex-note")].some((n) => !noteOpen.has(n.dataset.nid));
    ex.card.querySelectorAll(".ex-note").forEach((n) => (open ? noteOpen.add(n.dataset.nid) : noteOpen.delete(n.dataset.nid)));
    exFit();
  }
});
/** The trash of a note (s68): asks first. The server has no place-note delete yet (request in the report), so a "yes" only says so. */
async function exDeleteNote(n) {
  if (!n || typeof dialogs === "undefined") return;
  if (await dialogs.confirm("delete", { name: n.title })) dialogs.toast("Deleting a place note is not supported by the server yet.", "error");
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
