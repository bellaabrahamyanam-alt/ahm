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
  else if (a === "add") newPlace(p);
  else if (a === "note") openDlg("note", p);
  else if (a === "editplace") editPlace(p);
}
$("#detail").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"), // the Save / Cancel bar of the place form (the card's buttons are in places.js)
    a = b && b.dataset.act;
  if (a === "canceledit") show(cur.id);
  else if (a === "saveedit") saveEditPlace();
});
// ---- search: Enter looks for other places in the geocoder, Esc clears ----
$("#q").addEventListener("input", () => {
  if ($("#q").value === "") $("#geo").replaceChildren(); // the ✕ (or Esc) also drops the other-places results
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
/** Draws the "other places" block of the search: rows of the geocoder (or a state), the credit and the help line, from templates. */
function geoDraw(parts) {
  $("#geo").replaceChildren(kit.tpl("t-ex-geohd"), ...parts);
}
function doGeo() {
  const q = $("#q").value.trim();
  if (q.length < 3) return;
  geoDraw([kit.tpl("t-ex-geobusy")]);
  geocode(q, $("#lang").value || "en")
    .then((rs) => {
      geoRes = rs;
      if (!rs.length) return geoDraw([kit.tpl("t-ex-geonone")]);
      const ul = document.createElement("ul");
      ul.className = "ex-geolist";
      ul.append(
        ...rs.map((r, i) => {
          const li = kit.tpl("t-ex-georow"),
            [first, ...rest] = r.name.split(",");
          kit.fill(li, { name: first.trim(), sub: rest.join(",").trim() });
          li.dataset.i = i;
          return li;
        }),
      );
      geoDraw([ul, kit.tpl("t-ex-geocredit"), kit.tpl("t-ex-geohelp")]);
    })
    .catch(() => geoDraw([kit.tpl("t-ex-geoerr")]));
}
const geoPick = (li) => {
  const r = geoRes[li.dataset.i];
  AHM.map.focusPoint(r, 11);
  pickPoint({ lon: r.lon, lat: r.lat, name: r.name.split(",")[0] });
};
$("#geo").addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (li) geoPick(li);
});
$("#geo").addEventListener("keydown", (e) => {
  const li = e.target.closest("li");
  if (li && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    geoPick(li);
  }
});
// ---- add place / add note / edit place ----

// ---- the note fields of the dialog, one for notes of places, layers, borders and routes ----
function noteFill(note) {
  $("#nLang").innerHTML = langOptions(note ? note.lang : $("#lang").value || "en");
  $("#nDate").replaceChildren(fields.date(note ? note.date : null));
  $("#nTitle").value = note ? note.title : "";
  $("#nText").value = note ? (noteText[note.id] || note.text).trim() : "";
}
/** What was typed, as the note to save; throws when the title or the text is missing. */
function noteRead(note) {
  const title = $("#nTitle").value.trim(),
    text = $("#nText").value.trim();
  if (!title) throw Error("A note needs a title.");
  if (!text) throw Error("Write the note text.");
  const date = fields.dateRead($("#nDate .ahm-date"), "Note date"); // optional: null when the date is unknown
  return { id: note && note.id, lang: $("#nLang").value, title, date, text };
}

function openDlg(mode, p, note) {
  dlg = { mode, p, note };
  $("#dErr").textContent = "";
  $("#dPlace").style.display = mode === "place" ? "" : "none";
  $("#dTitle").textContent =
    mode === "place"
      ? "New place"
      : (note ? "Edit note" : "New note") + " · " + label(p, $("#lang").value);
  if (mode === "place")
    $("#dPlaceForm").replaceChildren(
      placeFormBody(
        {
          lat: p.lat.toFixed(6),
          lon: p.lon.toFixed(6),
          type: "settlement",
          date_from: null,
          date_to: null,
          height_m: null,
          names: [{ lang: $("#lang").value || "en", name: p.name || "" }],
        },
        { note: true },
      ),
    );
  lyDlgLayers(mode, p, note);
  noteFill(note);
  $("#dlg").showModal();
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
$("#dSave").onclick = async () => {
  if (dlg.mode === "lnote") return lyDlgSave(); // a note of a layer
  const body = {},
    tagged = lyDlgChecked();
  try {
    if (dlg.mode === "place") {
      body.place = readPlaceForm($("#dPlaceForm"));
      if (tagged.length) body.layer_ids = tagged;
    } else body.place_id = dlg.p.id;
    if (dlg.mode === "note" || $("#nText").value.trim()) { // a new place may come without a note
      body.note = noteRead(dlg.note);
      if (tagged.length || dlg.mode === "note") body.note.layers = tagged;
    }
    await saveAndShow(body);
    $("#dlg").close();
    AHM.map.setPick(null);
    $("#pick").innerHTML = "";
  } catch (e) {
    $("#dErr").textContent = e.message;
  }
};

// ---- edit a place in the sidebar: drag the pin (or type the coordinates), change names, type, dates. The form replaces the body of the open card (s7). ----
function editPlace(p) {
  stopEditPlace();
  cur = p;
  AHM.state.set('selected', p.id);
  ex.mode = "full"; // the form takes the whole panel (s64), whatever mode the card was in
  placeDetail();
  if (typeof fields !== "undefined") {
    const f = fields.form("Edit place"),
      err = kit.tpl("t-ex-pferr"),
      card = $("#detail .ex-card");
    f.querySelector("[data-body]").append(placeFormBody(p));
    f.querySelector("[data-body]").after(err);
    f.querySelector('[data-act="save"]').onclick = saveEditPlace;
    f.querySelector('[data-act="cancel"]').onclick = () => {
      ex.mode = "inline";
      show(cur.id);
    };
    const bar = f.querySelector(".ahm-pin");
    if (card) {
      card.dataset.editing = "1"; // the header is the one of a list card (chevron), as the Borders edit view
      card.querySelector(".ex-ch").hidden = false;
      card.querySelector(".ex-b").replaceChildren(f);
      $("#detail").append(bar); // the Save / Cancel bar sits under the card, at the bottom of the panel (s7)
    } else $("#detail").replaceChildren(f);
  }
  AHM.map.hidePlace(p.id); // hide the old symbol so the pin does not leave a ghost behind
  document.body.classList.add("ex-form"); // the period footer is hidden while the form is open (s64)
  editMk = AHM.map.editPin(p, (l) => {
    $("#detail [data-f=lat]").value = l.lat.toFixed(6);
    $("#detail [data-f=lon]").value = l.lon.toFixed(6);
  });
}
// ---- a new place: the form fills the panel (s64, s65); the grey pin stays on the map until it closes ----
function newPlace(p) {
  if (typeof fields === "undefined") {
    pickBusy = true; // the Node tests' stand-in DOM has no form kit: the old dialog
    return openDlg("place", p);
  }
  closeDetail();
  ex.mode = "full";
  pickBusy = true;
  pick = p;
  AHM.map.setPick(p);
  const f = fields.form("New place"),
    err = kit.tpl("t-ex-pferr");
  f.querySelector("[data-body]").append(
    placeFormBody(
      { lat: p.lat.toFixed(6), lon: p.lon.toFixed(6), type: "settlement", date_from: null, date_to: null, height_m: null, names: [{ lang: $("#lang").value || "en", name: p.name || "" }] },
      { note: true, layers: true },
    ),
  );
  f.querySelector("[data-body]").after(err);
  f.querySelector('[data-act="save"]').onclick = saveNewPlace;
  f.querySelector('[data-act="cancel"]').onclick = endNewPlace;
  const bar = f.querySelector(".ahm-pin");
  $("#detail").replaceChildren(f);
  $("#detail").append(bar);
  $("#dock").hidden = $("#detail").hidden = false;
  $("#dock").classList.add("max");
  document.body.classList.add("ex-full", "ex-form");
}
function endNewPlace() {
  pickBusy = false;
  pick = null;
  AHM.map.setPick(null);
  closeDetail();
}
async function saveNewPlace() {
  const err = $("#detail [data-pferr]");
  err.textContent = "";
  try {
    const body = { place: readPlaceForm($("#detail .ex-pf")) },
      tagged = [...document.querySelectorAll("#detail [data-lylist] input:checked")].map((i) => i.value);
    if (tagged.length) body.layer_ids = tagged;
    err.textContent = "Saving…";
    await saveAndShow(body);
    pickBusy = false;
    pick = null;
    AHM.map.setPick(null);
  } catch (e) {
    err.textContent = e.invalid ? "" : e.message;
  }
}
function stopEditPlace() {
  if (!editMk) return;
  editMk.remove();
  editMk = null;
  document.body.classList.remove("ex-form");
  AHM.map.hidePlace(null);
}
async function saveEditPlace() {
  const err = $("#detail [data-pferr]");
  err.textContent = "";
  try {
    const v = readPlaceForm($("#detail .ex-pf"));
    err.textContent = "Saving…";
    await saveAndShow({ place_update: { id: cur.id, ...v } });
  } catch (e) {
    err.textContent = e.invalid ? "" : e.message; // field problems are shown under their fields
  }
}
$("#detail").addEventListener("input", (e) => {
  // typing coordinates moves the pin
  if (!editMk || !e.target.matches("[data-f=lat], [data-f=lon]")) return;
  const lat = parseFloat($("#detail [data-f=lat]").value),
    lon = parseFloat($("#detail [data-f=lon]").value);
  if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)
    editMk.setPosition({ lon, lat });
});
