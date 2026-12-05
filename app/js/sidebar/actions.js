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
  else if (a === "delnote") deleteNote(b.dataset.id);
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
  if ($("#q").value === "") exGeoClear(); // the ✕ (or Esc) also drops the other-places results
  // searching is navigation too: go back to the results (and to the Explore tab)
  if (cur && !editMk) closeDetail();
  if (curTab !== "explore" && $("#q").value) tab("explore");
});
$("#q").addEventListener("keydown", (e) => {
  // Enter searches other places (OpenStreetMap); typing never does (public-server policy)
  if (e.key === "Enter") doGeo();
  if (e.key === "Escape") {
    $("#q").value = "";
    exGeoClear();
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
/** Hides the other-places block (results, state, credit). */
function exGeoClear() {
  $("#geo").hidden = true;
  $("#geoList").replaceChildren();
  geoRes = [];
  exGeoHint();
}
/** "Press Enter..." shows while there is search text (s061). */
function exGeoHint() {
  $("#geoHint").hidden = !$("#q").value.trim();
}
function doGeo() {
  const q = $("#q").value.trim();
  if (q.length < 3) return;
  const box = $("#geo");
  box.hidden = false;
  $("#geoCap").hidden = true;
  $("#geoList").hidden = true;
  $("#geoCredit").hidden = true;
  kit.state($("#geoState"), "loading", "Searching…");
  exGeoHint();
  geocode(q, $("#lang").value || "en")
    .then((rs) => {
      geoRes = rs;
      $("#geoCredit").hidden = false;
      $("#geoCap").hidden = !rs.length;
      $("#geoList").hidden = !rs.length;
      rs.length ? $("#geoState").replaceChildren() : kit.state($("#geoState"), "empty", "No other places found.");
      kit.list($("#geoList"), rs.map((r, i) => ({ id: String(i), r })), "t-ex-geo", (n, it) => {
        const [first, ...rest] = it.r.name.split(",");
        kit.fill(n, { name: first.trim(), sub: rest.join(",").trim() });
        n.dataset.i = it.id;
      });
    })
    .catch(() => kit.state($("#geoState"), "down", "The search service is not available right now."));
}
$("#geoList").addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const r = geoRes[li.dataset.i];
  AHM.map.focusPoint(r, 11);
  pickPoint({ lon: r.lon, lat: r.lat, name: r.name.split(",")[0] });
});
$("#geoList").addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("li")) {
    e.preventDefault();
    e.target.click();
  }
});
// ---- add place / add note / edit place ----
// The place form and the note form are screens of the Explore tab (placeform.js). The dialog #dlg now only serves the notes of layers.
function openDlg(mode, p, note) {
  if (mode === "place") return pfOpen("new", p);
  return nfOpen(p, note);
}
$("#dCancel").onclick = () => $("#dlg").close();

// Sends one change to the server, reloads the data and shows the place.
async function saveAndShow(body, keepId) {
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
  show(keepId || j.id);
}
/** Delete one note of the open place after the confirm dialog (the server action `note_delete` is a request to the server team). */
async function deleteNote(id) {
  const n = notes.find((x) => x.id === id);
  if (!n || !cur || !(await dialogs.confirm("delete", { name: n.title }))) return;
  try {
    await saveAndShow({ note_delete: { id, place_id: cur.id } }, cur.id);
    dialogs.toast("Note deleted", "ok");
  } catch (e) {
    dialogs.toast(e.message, "error");
  }
}
$("#dSave").onclick = () => lyDlgSave(); // the dialog is opened by layers.js for a layer note

// ---- edit a place in the sidebar: the place form (placeform.js), the red pin follows the coordinates ----
function editPlace(p) {
  cur = p;
  AHM.state.set("selected", p.id);
  placeDetail();
  pfOpen("edit", p);
}
function stopEditPlace() {
  if (!editMk) return;
  editMk.remove();
  editMk = null;
  AHM.map.hidePlace(null);
}
