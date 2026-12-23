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
  else if (a === "note") exNoteForm(null);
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

// ---- the note form (s046, s067) and the notes list (s045): one of each for places, layers, borders, routes and rivers ----
const NOTE_PAGE = 3; // notes per page
const noteUi = new Map(); // owner key -> what the reader chose: { lang, desc, page, open: Set of note ids }
const noteState = (key) => noteUi.get(key) || (noteUi.set(key, { lang: "", desc: false, page: 0, open: new Set() }), noteUi.get(key));

/** One checkbox row per layer in `list`: items [{ id, name }], checked = the ticked ids. */
function checkRows(list, items, checked = []) {
  list.replaceChildren(
    ...items.map((x) => {
      const r = kit.tpl("t-ex-pflayer"),
        i = r.querySelector("input");
      i.value = x.id;
      i.checked = checked.includes(x.id);
      kit.fill(r, { title: x.name });
      return r;
    }),
  );
}
/** The names typed into a name list; `what` names the object in the error. */
function checkedNames(box, what) {
  const names = fields.readNames(box);
  if (!names.length) throw Error(`Give the ${what} at least one name.`);
  names.forEach((n) => {
    if (!languages.some((l) => l.code === n.lang)) throw Error(`The language “${n.lang || "?"}” is not in the list. Ask an administrator to add it.`);
  });
  return names;
}

/** Puts the fields of a note into `host` (a copy of t-ex-noteform). o.layers = [{ id, name }] adds the "belongs to layers" boxes, o.checked = the ticked ids. */
function noteFill(host, note, o = {}) {
  const body = kit.tpl("t-ex-noteform"),
    q = (s) => body.querySelector(s),
    ly = o.layers || [];
  q("[data-lang]").append(fields.pills(pfLangs(), note ? note.lang : $("#lang").value || "en"));
  kit.show(q('[data-g="layers"]'), !!ly.length);
  checkRows(q("[data-lylist]"), ly, o.checked);
  q("[data-date]").append(fields.date(note ? note.date : null));
  q('[data-f="title"]').value = note ? note.title : "";
  q('[data-f="text"]').value = note ? (noteText[note.id] || note.text).trim() : "";
  if (note) body.prepend(q('[data-g="title"]')); // the edit form of s046 starts with the title, the new note of s067 with the language
  host.replaceChildren(body);
  return body;
}
/** The ticked layers of a note form. */
const noteLayers = (host) => [...host.querySelectorAll("[data-lylist] input:checked")].map((i) => i.value);
/** What was typed, as the note to save. Every problem is shown under its own field (kit.invalid) and one Error is thrown. */
function noteRead(host, note) {
  const q = (s) => host.querySelector(s),
    bad = [],
    title = q('[data-f="title"]'),
    text = q('[data-f="text"]'),
    lang = q(".ahm-pills").dataset.value;
  kit.clear(host);
  if (!title.value.trim()) bad.push(kit.invalid(title, "A note needs a title."));
  if (!languages.some((l) => l.code === lang)) bad.push(kit.invalid(q("[data-lang]"), `The language “${lang || "?"}” is not in the list. Ask an administrator to add it.`));
  let date = null;
  try {
    date = fields.dateRead(q(".ahm-date"), "Note date"); // optional: null when the date is unknown
  } catch (e) {
    bad.push(kit.invalid(q("[data-date]"), e.message));
  }
  if (!text.value.trim()) bad.push(kit.invalid(text, "Write the note text."));
  if (bad.length) throw Object.assign(Error("Check the fields marked in red."), { invalid: true });
  return { id: note && note.id, lang, title: title.value.trim(), date, text: text.value.trim() };
}
/** The note form: the form frame (Save | Cancel bar), the fields and an error line. o = { title, note, layers, checked, save(note, layerIds), cancel() }. The caller puts it in the page. */
function noteForm(o) {
  const f = fields.form(o.title),
    body = f.querySelector("[data-body]"),
    err = kit.tpl("t-ex-pferr"),
    save = f.querySelector('[data-act="save"]');
  noteFill(body, o.note, o);
  body.after(err);
  save.onclick = async () => {
    err.textContent = "";
    let note;
    try {
      note = noteRead(body, o.note);
    } catch (e) {
      const bad = body.querySelector("[aria-invalid]");
      if (bad && bad.focus) bad.focus();
      if (!e.invalid) err.textContent = e.message;
      return;
    }
    save.disabled = true;
    try {
      await o.save(note, noteLayers(body));
    } catch (e) {
      err.textContent = e.message;
      save.disabled = false;
    }
  };
  f.querySelector('[data-act="cancel"]').onclick = () => o.cancel();
  f.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation(); // the Escape of the page would close the whole card
    o.cancel();
  });
  return f;
}
/** Focus goes to the chosen language (the first field), or to the title when that pill is in the "+N" menu. */
function noteFocus(f) {
  (f.querySelector('.ahm-pill[aria-pressed="true"]:not([hidden])') || f.querySelector('[data-f="title"]')).focus();
  f.scrollIntoView({ block: "nearest" });
}
/** Opens the form inside a notes list: in place of the note that is edited, or at the end for a new one. o.hide = elements that stay hidden until the view is drawn again. */
function noteOpenIn(host, o) {
  const f = noteForm(o),
    at = o.note && host.querySelector(`[data-nid="${o.note.id}"]`);
  if (at) at.replaceWith(f);
  else host.append(f);
  (o.hide || []).forEach((el) => el && (el.hidden = true));
  noteFocus(f);
  return f;
}

/** What the list shows (pure, tested in node): the notes of the chosen language, in the chosen order, and the ones of the chosen page. st is corrected when it points outside. */
function noteView(items, st, size = NOTE_PAGE) {
  const langs = [...new Set(items.map((n) => n.lang))];
  if (st.lang && !langs.includes(st.lang)) st.lang = "";
  const list = items.filter((n) => !st.lang || n.lang === st.lang);
  if (st.desc) list.reverse();
  const pages = Math.max(1, Math.ceil(list.length / size)),
    from = (st.page = Math.max(0, Math.min(st.page, pages - 1))) * size;
  return { langs, list, pages, from, shown: list.slice(from, from + size) };
}
/**
 * The notes of one owner (s045): language chips, sort, fold all, the notes of one page, the pager.
 * o = { key, items: [{ id, title, lang, when, text }] (oldest first), can, managed, fold, edit(id), del(id), after() }.
 * managed: the caller handles "Show more", edit and delete itself (the place card); otherwise this list does.
 */
/** The delete question of a note: a small bar under the note itself (no modal). Resolves true on Delete, false on Cancel or Escape. */
function noteAsk(row, text) {
  return new Promise((done) => {
    row.querySelector(".ex-ndel")?.remove();
    const bar = kit.tpl("t-ex-ndel");
    bar.querySelector("[data-t=text]").textContent = text;
    const end = (v) => {
      bar.remove();
      done(v);
    };
    bar.querySelector("[data-ok]").addEventListener("click", () => end(true));
    bar.querySelector("[data-no]").addEventListener("click", () => end(false));
    bar.addEventListener("keydown", (e) => e.key === "Escape" && (e.stopPropagation(), end(false)));
    row.append(bar);
    bar.querySelector("[data-no]").focus();
  });
}
function noteList(host, o) {
  host._no = o;
  if (!host._nl) {
    host._nl = true;
    let lastW = 0;
    host.addEventListener("click", (e) => {
      const b = e.target.closest("[data-nact]"),
        o = host._no;
      if (!b || !o || !host.contains(b)) return;
      const st = noteState(o.key),
        n = b.closest("[data-note]"),
        a = b.dataset.nact;
      if (a === "edit") return o.edit(n.dataset.nid);
      if (a === "del") return o.del(n.dataset.nid, n);
      if (a === "lang") Object.assign(st, { lang: b.dataset.nlang, page: 0 });
      else if (a === "sort") Object.assign(st, { desc: !st.desc, page: 0 });
      else if (a === "page") st.page = Number(b.dataset.page ?? (b.dataset.npg === "prev" ? st.page - 1 : st.page + 1));
      else if (a === "more") st.open.has(n.dataset.nid) ? st.open.delete(n.dataset.nid) : st.open.add(n.dataset.nid);
      else if (a === "fold") {
        const ids = [...host.querySelectorAll("[data-note]")].map((x) => x.dataset.nid),
          all = ids.every((id) => st.open.has(id));
        ids.forEach((id) => (all ? st.open.delete(id) : st.open.add(id)));
      }
      noteList(host, o);
    });
    if (typeof ResizeObserver === "function")
      new ResizeObserver(() => {
        if (host.clientWidth !== lastW && (lastW = host.clientWidth)) noteFit(host);
      }).observe(host);
  }
  const st = noteState(o.key),
    { langs, list, pages, from, shown } = noteView(o.items, st),
    parts = [];
  if (o.items.length > 1) {
    const tools = kit.tpl("t-ex-ntools"),
      chips = tools.querySelector("[data-nchips]"),
      sort = tools.querySelector('[data-nact="sort"]'),
      fold = tools.querySelector('[data-nact="fold"]');
    if (langs.length > 1)
      [["", "All", o.items.length], ...langs.map((c) => [c, c, o.items.filter((n) => n.lang === c).length]).sort((a, b) => b[2] - a[2])].forEach(([code, label, count]) => {
        const c = kit.tpl("t-ex-tchip");
        kit.fill(c, { label, count });
        c.dataset.nact = "lang";
        c.dataset.nlang = code;
        c.classList.toggle("on", st.lang === code);
        c.setAttribute("aria-pressed", String(st.lang === code));
        chips.append(c);
      });
    sort.title = sort.ariaLabel = st.desc ? "Newest first" : "Oldest first";
    kit.show(fold, o.fold !== false);
    parts.push(tools);
  }
  shown.forEach((n) => {
    const a = fields.note({ title: n.title, lang: n.lang, when: n.when, text: n.text }, { managed: true });
    a.dataset.nid = n.id;
    a.lang = n.lang;
    a.querySelector("[data-more]").dataset[o.managed ? "ex" : "nact"] = "more";
    if (o.can) {
      const tools = kit.tpl("t-ex-noteact");
      tools.querySelectorAll("button").forEach((x) => {
        x.dataset.id = n.id;
        if (!o.managed) {
          x.dataset.nact = x.dataset.ex === "editnote" ? "edit" : "del";
          delete x.dataset.ex;
        }
      });
      a.querySelector("[data-actions]").append(tools);
    }
    parts.push(a);
  });
  if (list.length > NOTE_PAGE) {
    const pg = kit.tpl("t-ex-npager"),
      prev = pg.querySelector('[data-npg="prev"]'),
      next = pg.querySelector('[data-npg="next"]');
    kit.fill(pg, { range: `${from + 1}–${Math.min(from + NOTE_PAGE, list.length)} of ${list.length}` });
    prev.disabled = st.page === 0;
    next.disabled = st.page === pages - 1;
    pg.querySelector("[data-pages]").append(
      ...Array.from({ length: pages }, (_, i) => {
        const b = kit.tpl("t-ex-pgbtn");
        kit.fill(b, { n: i + 1 });
        b.dataset.page = i;
        b.classList.toggle("btn-active", i === st.page);
        if (i === st.page) b.setAttribute("aria-current", "page");
        return b;
      }),
    );
    parts.push(pg);
  }
  host.replaceChildren(...parts);
  if (o.managed) o.after && o.after();
  else requestAnimationFrame(() => noteFit(host));
}
/** Folds or opens the text of every note of a list (not the managed one: the place card has exFit). */
function noteFit(host) {
  const o = host._no;
  if (!o || o.managed) return;
  const st = noteState(o.key);
  host.querySelectorAll("[data-note]").forEach((a) => fields.noteFit(a, st.open.has(a.dataset.nid)));
}

/** The new-place dialog: the place form and an optional note (the note is the same form as everywhere). */
function openDlg(mode, p) {
  dlg = { mode, p };
  $("#dErr").textContent = "";
  $("#dTitle").textContent = "New place";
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
  lyDlgLayers();
  noteFill($("#dNote"), null);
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
  const body = {},
    tagged = lyDlgChecked();
  try {
    body.place = readPlaceForm($("#dPlaceForm"));
    if (tagged.length) body.layer_ids = tagged;
    if ($('#dNote [data-f="text"]').value.trim()) { // a new place may come without a note
      body.note = noteRead($("#dNote"), null);
      if (tagged.length) body.note.layers = tagged;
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
    if (card) {
      card.dataset.editing = "1"; // the header is the one of a list card (chevron), as the Borders edit view
      card.querySelector(".ex-ch").hidden = false;
      card.querySelector(".ex-b").replaceChildren(f);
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
  $("#detail").replaceChildren(f); // the bar stays in the form: the one pinned bar of every tab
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
