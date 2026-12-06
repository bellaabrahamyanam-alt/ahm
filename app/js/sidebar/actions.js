// Sidebar actions: directions, the actions of the point card, the geocoder search, add / edit a place or a note.
// ---- directions ----
const ptName = (p) => (p ? p.name || p.lat.toFixed(4) + ", " + p.lon.toFixed(4) : "— choose on the map");
let rtRes = null; // { km, min } of the route that is drawn, or null
function renderRoute() {
  [["#rFrom", rt.a], ["#rTo", rt.b]].forEach(([id, p]) => {
    $(id).textContent = ptName(p);
    $(id).classList.toggle("mr-empty-pt", !p);
  });
  $("#rInfo").textContent = rtRes ? "" : rtInfo;
  $("#rInfo").classList.toggle("mr-err", rtInfo.startsWith("No route found"));
  $("#rInfo").hidden = !$("#rInfo").textContent;
  $("#rStats").hidden = !rtRes;
  if (rtRes) {
    const m = Math.round(rtRes.min);
    $("#rKm").textContent = rtRes.km >= 100 ? Math.round(rtRes.km) : rtRes.km.toFixed(1);
    $("#rHours").hidden = m < 60;
    $("#rH").textContent = Math.floor(m / 60);
    $("#rM").textContent = m % 60;
  }
}
function markers() {
  AHM.map.setRouteMarkers(rt);
}
function setPt(k, p) {
  rt[k] = p;
  rtRes = null;
  markers();
  tab("route");
  if (rt.a && rt.b) doRoute();
  else {
    rtInfo =
      "Now choose the " +
      (k === "a" ? "destination" : "start") +
      " on the map.";
    renderRoute();
  }
}
function doRoute() {
  rtRes = null;
  rtInfo = "Routing…";
  renderRoute();
  route(rt.a, rt.b)
    .then((r) => {
      AHM.map.setRoute(r.geometry);
      rtRes = { km: r.km, min: r.min };
      rtInfo = `${r.km.toFixed(1)} km · ${Math.round(r.min)} min by car`;
      renderRoute();
      AHM.map.fitRoute(r.geometry.coordinates);
    })
    .catch((e) => {
      rtInfo = "No route found (" + e.message + ").";
      renderRoute();
    });
}
$("#rSwap").onclick = () => {
  [rt.a, rt.b] = [rt.b, rt.a];
  rtRes = null;
  markers();
  rt.a && rt.b ? doRoute() : renderRoute();
};
$("#rClear").onclick = () => {
  rt = { a: null, b: null };
  rtRes = null;
  rtInfo = "";
  markers();
  AHM.map.setRoute(null);
  renderRoute();
};
// ---- actions from the point card and the detail view ----
function act(a, p) {
  if (a === "from") setPt("a", p);
  else if (a === "to") setPt("b", p);
  else if (a === "add") openDlg("place", p);
  else if (a === "note") openDlg("note", p);
  else if (a === "editplace") editPlace(p);
}
$("#detail").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"), // an icon button: the click lands on its svg
    a = b && b.dataset.act;
  if (!a) return;
  if (a === "closedetail") closeDetail();
  else if (a === "dockmax") setDockFull(!dockFull);
  else if (a === "locate") AHM.map.focusPlace(cur.id);
  else if (a === "editnote")
    openDlg(
      "note",
      cur,
      notes.find((n) => n.id === b.dataset.id),
    );
  else if (cur)
    act(
      a,
      a === "note" || a === "editplace"
        ? cur
        : { lon: cur.lon, lat: cur.lat, name: label(cur, $("#lang").value) },
    );
});
// ---- search: Enter looks for other places in the geocoder, Esc clears ----
$("#q").addEventListener("input", () => {
  if ($("#q").value === "") $("#geo").replaceChildren(); // the ✕ (or Esc) also drops the other-places results
  $("#exGeoHint").hidden = $("#q").value.trim() === "";
  // searching is navigation too: go back to the results (and to the Explore tab)
  if (cur && !editMk) closeDetail();
  if (curTab !== "explore" && $("#q").value) tab("explore");
});
$("#q").addEventListener("keydown", (e) => {
  // Enter searches other places (OpenStreetMap); typing never does (public-server policy)
  if (e.key === "Enter") doGeo();
  if (e.key === "Escape") {
    $("#q").value = "";
    $("#geo").replaceChildren();
    searchFieldSync();
    update();
  }
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    cur &&
    !$("#dlg").open &&
    !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)
  )
    closeDetail();
});
// Other places (OpenStreetMap, s061 / s062): a block in #geo made from templates; the states are a skeleton, "none found" and "service down".
function geoShow(state, rs) {
  const box = kit.tpl("t-ex-geo"),
    body = box.querySelector("[data-body]");
  if (state === "searching") body.append(kit.tpl("t-ex-geoskel"));
  else if (state === "down") body.append(kit.tpl("t-ex-geodown"));
  else if (!rs.length) body.append(kit.tpl("t-ex-geonone"));
  else {
    const ul = document.createElement("ul");
    ul.className = "ex-list";
    rs.forEach((r, i) => {
      const li = kit.tpl("t-ex-georow"),
        [first, ...rest] = r.name.split(", ");
      li.dataset.i = i;
      kit.fill(li, { name: first, sub: rest.join(", ") });
      ul.append(li);
    });
    body.append(ul);
    box.querySelector("[data-credit]").hidden = false;
  }
  $("#geo").replaceChildren(box);
}
function doGeo() {
  const q = $("#q").value.trim();
  if (q.length < 3 || typeof kit === "undefined") return;
  geoShow("searching");
  geocode(q, $("#lang").value || "en")
    .then((rs) => {
      geoRes = rs;
      geoShow("done", rs);
    })
    .catch(() => geoShow("down"));
}
$("#geo").addEventListener("click", (e) => {
  const li = e.target.closest("li[data-i]");
  if (!li) return;
  const r = geoRes[li.dataset.i];
  AHM.map.focusPoint(r, 11);
  pickPoint({ lon: r.lon, lat: r.lat, name: r.name.split(",")[0] });
});
// ---- add place / add note / edit place: a form in the Explore panel (s046, s064-s067) ----
let exFormMode = null; // "new" | "edit" | "note" while a form is open
function exFormOpen(title, node, mode, onSave) {
  if (curTab !== "explore") tab("explore"); // the form lives in the Explore tab
  const f = fields.form(title);
  f.querySelector("[data-body]").append(node);
  exFormMode = mode;
  $("#exMain").hidden = true;
  $("#detail").hidden = true;
  dockSync();
  $("#exForm").replaceChildren(f);
  $("#exForm").hidden = false;
  f.addEventListener("submit", (e) => e.preventDefault());
  f.querySelector('[data-act="save"]').addEventListener("click", () => onSave(node));
  f.querySelector('[data-act="cancel"]').addEventListener("click", () => exFormClose(true));
  f.scrollIntoView({ block: "start" });
}
// Closes the form; restore = show the open place again (Cancel of an edit).
function exFormClose(restore) {
  if (!exFormMode) return;
  exFormMode = null;
  $("#exForm").hidden = true;
  $("#exForm").replaceChildren();
  $("#exMain").hidden = false;
  stopEditPlace();
  pickBusy = false;
  pick = null;
  AHM.map.setPick(null);
  if (restore && cur) show(cur.id);
  else placeDetail();
}
const exFormErr = (node, errors) => placeFormShowErrors(node, errors);
function openDlg(mode, p, note) {
  stopEditPlace();
  if (mode === "place") {
    pickBusy = true; // the grey pin stays until the form closes
    const node = placeFormNode(
      { lat: p.lat.toFixed(6), lon: p.lon.toFixed(6), type: "settlement", date_from: null, date_to: null, height_m: null, names: [{ lang: $("#lang").value || "en", name: p.name || "" }] },
      "new",
    );
    exFormOpen("New place", node, "new", async (root) => {
      const r = placeFormCheck(root),
        nr = readNoteForm(root.querySelector(".ex-fnote"), false), // the optional first note
        errors = { ...r.errors, ...nr.err };
      exFormErr(root, errors);
      if (Object.keys(errors).length) return;
      const body = { place: r.value },
        tagged = [...root.querySelectorAll("[data-layers] input:checked")].filter((i) => !i.closest(".ex-fnote")).map((i) => i.value);
      if (tagged.length) body.layer_ids = tagged;
      if (nr.note) body.note = { ...nr.note, ...(tagged.length ? { layers: tagged } : {}) };
      try {
        await saveAndShow(body);
        exFormClose(false);
      } catch (e) {
        exFormErr(root, { form: e.message });
      }
    });
  } else {
    const node = noteFormNode(p, note);
    exFormOpen((note ? "Edit note" : "New note") + " · " + label(p, $("#lang").value), node, "note", async (root) => {
      const r = readNoteForm(root, true);
      placeFormShowErrors(root, r.err);
      if (Object.keys(r.err).length) return;
      try {
        await saveAndShow({ place_id: p.id, note: { id: note && note.id, ...r.note, layers: r.layers } });
        exFormClose(false);
      } catch (e) {
        exFormErr(root, { form: e.message });
      }
    });
  }
}
$("#dCancel").onclick = () => $("#dlg").close();

// Sends one change to the server, reloads the data and shows the place.
async function saveAndShow(body) {
  const r = await fetch(AHM_CONFIG.url.save, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error("Save failed: " + (j.error || "HTTP " + r.status));
  const [p, n] = await Promise.all([loadPlaces(), loadNotesIndex()]);
  setData(p, n);
  await lyReload(); // layers changed too (a new place may have joined some)
  show(j.id);
}
$("#dSave").onclick = () => {
  if (dlg && dlg.mode === "lnote") return lyDlgSave(); // a note of a layer (the shared dialog)
};

// ---- edit a place in the sidebar: drag the pin (or type the coordinates), change names, type, dates ----
function editPlace(p) {
  exFormClose(false);
  stopEditPlace();
  cur = p;
  AHM.state.set("selected", p.id);
  placeDetail();
  if (typeof kit === "undefined") return; // a node test page has no templates
  const node = placeFormNode(p, "edit");
  exFormOpen("Edit place", node, "edit", async (root) => {
    const r = placeFormCheck(root);
    exFormErr(root, r.errors);
    if (Object.keys(r.errors).length) return;
    try {
      await saveAndShow({ place_update: { id: cur.id, ...r.value } });
      exFormClose(false);
    } catch (e) {
      exFormErr(root, { form: e.message });
    }
  });
  AHM.map.hidePlace(p.id); // hide the old symbol so the pin does not leave a ghost behind
  editMk = AHM.map.editPin(p, (l) => {
    node.querySelector(".pf-lat").value = l.lat.toFixed(6);
    node.querySelector(".pf-lon").value = l.lon.toFixed(6);
  });
}
function stopEditPlace() {
  if (!editMk) return;
  editMk.remove();
  editMk = null;
  AHM.map.hidePlace(null);
}
$("#exForm").addEventListener("input", (e) => {
  // typing coordinates moves the pin
  if (!editMk || !e.target.matches(".pf-lat, .pf-lon")) return;
  const lat = parseFloat($("#exForm .pf-lat").value),
    lon = parseFloat($("#exForm .pf-lon").value);
  if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) editMk.setPosition({ lon, lat });
});
