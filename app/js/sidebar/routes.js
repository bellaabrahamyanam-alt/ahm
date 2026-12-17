// The Routes tab (sidebar domain): historical routes through places and free waypoints (trade, military, migration, journeys, roads).
// A route is a shape (core/shapes.js) of a route type: a line stored in the same file, with the same layers, period filter and drawing tool
// as a border. Extra fields: stops (the ordered ids of the places the line passes: a place is a stop when a point of the line sits on it) and
// twoway (usable both ways; a one-way route is drawn with arrows). Routes that share a stop chain into journeys: "Find a path" (core/routes.js).
// Add one by drawing it on the map: click the start (A), the points it passes and the destination (B); a click on a place marker makes that
// place a stop, any other click is a free point. Optionally the line follows modern roads between the clicks (OSRM). Then its names, type,
// direction and dates. Drag the handle of a segment to insert a point.
const rts = {
  open: null, // id of the route whose card is open
  types: new Set(), // type filter
  hidden: new Set(), // routes switched off in the list (this session only)
  form: null, // { id | null, ...fields } while the form is shown
  draw: null, // { mode: 'new' | 'edit', id, ctl, body } while the drawing tool is on
  found: null, // { a, b, paths, pick } the path search of the finder
  loadError: '', // the data could not be loaded (rtFail)
  asking: false, // a "discard" question is open
  keys: null, // place name → id for the inputs, see rtKeys
  pending: null, // { coords, ids, road }: the line just drawn, while its form is open
  roads: false, // follow modern roads between the clicks
};
const rtCan = () => AHM_CONFIG.canEdit;
const rtHasKit = () => typeof kit !== 'undefined'; // a node test page has no template kit: nothing to draw there
/** The error line of the open card or form; without one the message goes to a toast. */
function rtErr(m) {
  const el = $('#rtErr');
  if (!el || !el.parentElement) return m && dialogs.toast(m, 'error');
  el.textContent = m || '';
  el.parentElement.hidden = !m;
}
const rtVisible = () => shapesRun({ q: $('#rtQ') ? $('#rtQ').value : '', lang: $('#lang').value, types: rts.types, period: periodBounds(), group: 'route' });
/** addEventListener on one of the fixed elements of the tab. */
function rtOn(selector, event, fn) {
  $(selector).addEventListener(event, fn);
}
const rtCur = () => rts.open && shapeById(rts.open);
const placeById = (id) => places.find((p) => p.id === id);
const rtName = (id) => (placeById(id) ? label(placeById(id), $('#lang').value) : '?');
const rtKm = (km) => (km < 1 ? '' : Math.round(km).toLocaleString('en') + ' km');
const rtStops = (s) => (s.stops || []).filter((id) => placeById(id));
const rtBody = (s, o = {}) => ({ ...shBody(s), stops: s.stops || [], twoway: s.twoway, ...(s.width ? { width: s.width } : {}), ...o });
const rtClone = (id, map) => kit.fill(kit.tpl(id), map || {});
/** The ids of the places that the points of a line sit on (null for a free point), in the order of the points. */
function rtVertexIds(coords) {
  const near = (v, p) => Math.abs(v[0] - p.lon) < 1e-5 && Math.abs(v[1] - p.lat) < 1e-5;
  return coords.map((v) => (places.find((p) => near(v, p)) || {}).id || null);
}
/** The stops of a drawn line, in order, without a place twice in a row. */
const rtStopsOf = (ids) => ids.filter((id, i) => id && id !== ids.slice(0, i).reverse().find(Boolean));
/** Place name → id, for every input that takes a place (the datalist #rtPlaceList). The name shown now; two places with one name also get the type and position. */
function rtKeys() {
  const l = $('#lang').value,
    sig = places.length + '|' + l + '|' + (places[0] ? places[0].id : '');
  if (rts.keys && rts.keys.sig === sig) return rts.keys.map;
  const count = {},
    map = new Map();
  places.forEach((p) => (count[label(p, l)] = (count[label(p, l)] || 0) + 1));
  places.forEach((p) => map.set(count[label(p, l)] > 1 ? `${label(p, l)} (${typeLabel(p.type, l)}, ${p.lat.toFixed(2)}, ${p.lon.toFixed(2)})` : label(p, l), p.id));
  rts.keys = { sig, map };
  if (rtHasKit())
    $('#rtPlaceList').replaceChildren(
      ...[...map.keys()].map((k) => {
        const o = kit.tpl('t-rt-opt');
        o.value = k;
        return o;
      })
    );
  return map;
}
/** The id of the place typed into an input ('' when empty); throws a message when it is not a place of the map. */
function rtPlaceIn(input, word) {
  const v = input.value.trim();
  if (!v) return '';
  const keys = rtKeys(),
    hit = keys.get(v) || [...keys].find(([k]) => norm(k) === norm(v));
  if (!hit) throw Object.assign(Error(`“${v}” is not a place of the map. Choose the ${word} from the list.`), { field: input });
  return Array.isArray(hit) ? hit[1] : hit;
}

async function rtReload() {
  shapes = await loadShapes();
  sh.loaded = true;
  rts.loadError = '';
  shRefresh();
  rtRenderView();
}
/** A load error (ui.js calls it): the list shows the message and "Try again". */
function rtFail(e) {
  rts.loadError = 'Could not load routes (' + ((e && e.message) || e) + ').';
  rtRenderList();
}
$('#rtRetry').onclick = () => {
  if (!sh.loaded) return location.reload(); // the first load failed: places and layers are missing too
  rtReload().catch(rtFail);
};

// ---- the list ----
/** Which of the three panels is on (list, drawing, form) and which parts of the list panel show. */
function rtLayout(rows, all) {
  const view = rts.form ? 'form' : rts.draw ? 'draw' : 'list',
    open = !!(rtCur() && view === 'list'),
    loading = !sh.loaded && !rts.loadError,
    ready = sh.loaded && !rts.loadError,
    none = ready && !all,
    result = !!rts.found && $('#rtFinder').open && !open;
  kit.show($('#rtMain'), view === 'list');
  kit.show($('#rtAdd'), view !== 'form');
  kit.show($('#rtDrawView'), view === 'draw');
  kit.show($('#rtFormView'), view === 'form');
  kit.show($('#rtIntro'), !open && !result);
  kit.show($('#rtFinder'), ready && !!all && !open);
  kit.show($('.rt-search'), !none && !result && (ready || loading));
  kit.show($('#rtTypes'), ready && !!all && !result);
  kit.show($('.rt-countline'), ready && !!all && !result);
  kit.show($('#rtList'), ready && !result);
  kit.show($('#rtNone'), none);
  kit.show($('#rtNoMatch'), ready && !!all && !rows && !open && !result);
  kit.show($('#rtLoading'), loading);
  kit.show($('#rtLoadErr'), !!rts.loadError);
  $('#rtLoadErrText').textContent = rts.loadError;
  kit.show($('#rtPinAdd'), view === 'list' && rtCan() && !result);
  kit.show($('#rtPinDraw'), view === 'draw');
}
function rtRenderList() {
  if (!rtHasKit()) return;
  const l = $('#lang').value,
    visible = rtVisible(),
    all = shapes.filter(isRoute),
    open = rtCur(),
    rows = open && !visible.includes(open) ? [open, ...visible] : visible, // the open route stays in its place in the list, like a border
    c = {};
  rtKeys();
  all.forEach((s) => (c[s.type] = (c[s.type] || 0) + 1));
  kit.list($('#rtTypes'), ROUTE_TYPE_LIST.filter((t) => c[t] || rts.types.has(t)).map((t) => ({ id: t })), 't-rt-type', (b, { id }) => {
    kit.fill(b, { label: SHAPE_TYPES[id].label, count: c[id] || 0 });
    b.dataset.t = id;
    b.classList.toggle('btn-primary', rts.types.has(id));
    b.setAttribute('aria-pressed', String(rts.types.has(id)));
    b.style.setProperty('--c', SHAPE_TYPES[id].color);
  });
  kit.fill($('#rtCount'), { n: visible.length, rest: 'of ' + all.length + ' routes' });
  kit.list($('#rtList'), sh.loaded ? rows.map((s) => ({ id: s.id, s })) : [], 't-rt-row', (li, { s }) => rtFillRow(li, s, l, !!open && open.id === s.id));
  if (rts.found && !open) rtFindRun(); // the period or the routes changed: the path may be another one
  rtLayout(visible.length, all.length);
  if (open) rtFillRanges();
}
function rtFillRow(li, s, l, open) {
  const t = shapeType(s.type),
    st = rtStops(s),
    km = open ? rtKm(geomLengthKm(s.geometry)) : '',
    ends = !open && st.length > 1 ? `${rtName(st[0])} → ${rtName(st[st.length - 1])}` : '',
    body = li.querySelector('.rt-body');
  li.dataset.sid = s.id;
  li.classList.toggle('rt-open', open);
  li.style.setProperty('--c', s.color);
  kit.fill(li.querySelector('.rt-row'), { name: shapeName(s, l), sub: [t.label, !open && !s.twoway ? 'one way' : '', km, ends, shapeWhen(s)].filter(Boolean).join(' · ') });
  li.querySelector('.rt-ht').setAttribute('aria-expanded', String(open));
  const vis = li.querySelector('[data-vis]');
  vis.dataset.vis = s.id;
  vis.checked = !rts.hidden.has(s.id);
  kit.show(body, open);
  body.replaceChildren(...(open ? [rtCardNode(s, l)] : []));
}
// the rows (click opens, double click also moves the map), the eye, the type chips, search, fit, reset
rtOn('#rtList', 'click', (e) => {
  if (e.target.closest('.rt-eye') || e.target.closest('.rt-body')) return;
  const row = e.target.closest('.rt-row');
  if (!row || e.detail > 1) return;
  const id = row.parentElement.dataset.sid;
  rts.open === id ? rtClose() : rtOpen(id);
});
rtOn('#rtList', 'keydown', (e) => {
  if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.classList.contains('rt-ht')) return;
  e.preventDefault();
  const id = e.target.closest('li').dataset.sid;
  rts.open === id ? rtClose() : rtOpen(id);
});
rtOn('#rtList', 'dblclick', (e) => {
  const row = e.target.closest('.rt-row');
  if (row && !e.target.closest('.rt-eye')) rtOpen(row.parentElement.dataset.sid, true);
});
rtOn('#rtList', 'change', (e) => {
  const id = e.target.dataset.vis;
  if (!id) return;
  e.target.checked ? rts.hidden.delete(id) : rts.hidden.add(id);
  shPush();
});
rtOn('#rtTypes', 'click', (e) => {
  const b = e.target.closest('[data-t]');
  if (!b) return;
  rts.types.has(b.dataset.t) ? rts.types.delete(b.dataset.t) : rts.types.add(b.dataset.t);
  shRefresh();
});
rtOn('#rtQ', 'input', () => {
  if (rts.open) rtClose(); // searching goes back to the list
  shRefresh();
});
$('#rtFit').onclick = () => AHM.map.fitTo(rtVisible().flatMap((s) => bboxCorners(shBox(s))));
$('#rtReset').onclick = () => {
  rts.types.clear();
  $('#rtQ').value = '';
  const period = $('#ftClear');
  if (period && !period.disabled) period.click();
  lyClearFilters();
  shRefresh();
};
$('#rtMore').onclick = () => {
  const more = $('#rtIntroMore');
  more.hidden = !more.hidden;
  $('#rtMore').textContent = more.hidden ? 'More' : 'Less';
  $('#rtMore').setAttribute('aria-expanded', String(!more.hidden));
};

// ---- find a path: the routes that share a place chain into a journey (core/routes.js) ----
function rtFindRun() {
  const f = rts.found;
  if (!f) return;
  const routes = shapesRun({ period: periodBounds(), group: 'route' });
  f.paths = findRoutePaths(routes, placeById, f.a, f.b);
  f.pick = Math.min(f.pick || 0, Math.max(0, f.paths.length - 1));
  rtFindRender();
}
function rtFindRender() {
  if (!rtHasKit()) return;
  const f = rts.found,
    l = $('#lang').value,
    paths = f ? f.paths : [];
  $('#rtFindSub').textContent = !f ? 'Chains routes that share a place' : paths.length ? `${rtName(f.a)} → ${rtName(f.b)}` : 'No path';
  kit.show($('#rtFindHelp'), !f);
  kit.show($('#rtNoPath'), !!f && !paths.length);
  kit.show($('#rtWayCount'), !!paths.length);
  $('#rtNoPath').textContent =
    f && !paths.length
      ? `No chain of routes leads from ${rtName(f.a)} to ${rtName(f.b)}${periodBounds()[0] === null ? '' : ' in this period'}. A route joins another one only at a place that both pass, and a one-way route only runs in its own direction.`
      : '';
  $('#rtWayCount').textContent = paths.length ? `${paths.length} way${paths.length > 1 ? 's' : ''}, shortest first.` : '';
  kit.list($('#rtFound'), paths.map((p, i) => ({ id: i, p })), 't-rt-way', (li, { id, p }) => {
    li.dataset.pi = id;
    li.classList.toggle('rt-on', id === f.pick);
    li.querySelector('.rt-wpick').setAttribute('aria-pressed', String(id === f.pick));
    kit.fill(li.querySelector('.rt-wpick'), { title: p.stops.map(rtName).join(' → '), sum: `${rtKm(p.km) || '< 1 km'} · ${p.legs.length} route${p.legs.length > 1 ? 's' : ''}` });
    li.querySelector('[data-legs]').replaceChildren(
      ...p.legs.map((g) => {
        const via = g.stops.length > 2 ? 'via ' + g.stops.slice(1, -1).map(rtName).join(', ') : '',
          n = rtClone('t-rt-leg', { route: shapeName(g.route, l), ends: `${rtName(g.from)} → ${rtName(g.to)}`, km: [rtKm(g.km), via].filter(Boolean).join(' · ') });
        n.querySelector('[data-rtact]').dataset.sid = g.route.id;
        return n;
      })
    );
  });
  const p = paths[f ? f.pick : 0];
  AHM.map.showFound(p ? { type: 'MultiLineString', coordinates: p.legs.map((g) => g.coords) } : null);
}
/** The red field and the line under the pair; an empty message clears both. */
function rtFindError(message, input) {
  $('#rtFindErr').textContent = message;
  kit.show($('.rt-ferr'), !!message);
  ['#rtFrom', '#rtTo'].forEach((id) => {
    const bad = !!input && $(id) === input;
    $(id).parentElement.classList.toggle('input-error', bad);
    $(id).setAttribute('aria-invalid', String(bad));
  });
}
function rtFind(fit = true) {
  rtFindError('');
  try {
    const a = rtPlaceIn($('#rtFrom'), 'start'),
      b = rtPlaceIn($('#rtTo'), 'end');
    if (!a || !b) throw Object.assign(Error('Choose both places.'), { field: $(a ? '#rtTo' : '#rtFrom') });
    if (a === b) throw Error('The start and the end are the same place.');
    rts.found = { a, b, paths: [], pick: 0 };
    rtFindRun();
    rtRenderList();
    const p = rts.found.paths[0];
    if (fit && p) AHM.map.fitTo(p.legs.flatMap((g) => g.coords));
  } catch (e) {
    rtForget();
    rtFindError(e.message, e.field);
  }
}
/** Drops the search result (the inputs stay). */
function rtForget() {
  rts.found = null;
  rtFindRender();
  rtRenderList();
}
$('#rtFind').onclick = () => rtFind();
$('#rtFindClear').onclick = () => {
  $('#rtFrom').value = $('#rtTo').value = '';
  rtFindError('');
  rtForget();
};
$('#rtToClear').onclick = () => {
  $('#rtTo').value = '';
  rtFindError('');
  rtForget();
  $('#rtTo').focus();
};
$('#rtSwap').onclick = () => {
  const a = $('#rtFrom').value;
  $('#rtFrom').value = $('#rtTo').value;
  $('#rtTo').value = a;
  if (rts.found) rtFind();
};
['#rtFrom', '#rtTo'].forEach((id) => rtOn(id, 'keydown', (e) => e.key === 'Enter' && rtFind()));
rtOn('#rtFinder', 'toggle', () => rtRenderList());
rtOn('#rtFound', 'click', (e) => {
  const b = e.target.closest('[data-rtact="open"]');
  if (b) return rtOpen(b.dataset.sid, true);
  const li = e.target.closest('.rt-way');
  if (!li || !rts.found) return;
  rts.found.pick = +li.dataset.pi;
  rtFindRender();
  AHM.map.fitTo(rts.found.paths[rts.found.pick].legs.flatMap((g) => g.coords));
});

// ---- the card ----
function rtOpen(id, fit) {
  if (!shapeById(id)) return;
  rtCancelForm();
  rts.open = id;
  tab('routes');
  rtRenderView();
  const li = $('#rtList li.rt-open');
  if (li) revealRow(li);
  history.replaceState(null, '', '#route-' + id);
  if (fit) AHM.map.fitTo(bboxCorners(shBox(shapeById(id))));
}
function rtClose() {
  rtCancelForm();
  rts.open = null;
  rtRenderView();
  history.replaceState(null, '', location.pathname + location.search);
}
/** Called by tab() and after every change: the highlight on the map and the whole tab. */
function rtRenderView() {
  if (!rtHasKit()) return;
  const s = rtCur();
  if (curTab === 'routes') AHM.map.highlightShape(s && !rts.form ? s.id : null);
  rtRenderList();
}
/** The chain of a route: place › place km … */
function rtChain(box, s) {
  const segs = routeSegments(s, placeById),
    st = rtStops(s),
    nodes = [];
  st.forEach((id, i) => {
    const b = rtClone('t-rt-chip', { label: rtName(id) });
    b.dataset.rtact = 'place';
    b.dataset.pid = id;
    b.title = 'Show on the map';
    if (i) nodes.push(kit.tpl('t-rt-next'));
    nodes.push(b);
    const g = i && segs.find((x) => x.from === st[i - 1] && x.to === id);
    if (g && rtKm(g.km)) nodes.push(rtClone('t-rt-km', { km: rtKm(g.km) }));
  });
  box.replaceChildren(...nodes);
  return st.length;
}
function rtRouteChip(r, label, current) {
  const b = rtClone('t-rt-chip', { label });
  b.dataset.rtact = 'open';
  b.dataset.sid = r.id;
  if (current) {
    b.classList.add('btn-primary');
    b.setAttribute('aria-current', 'true');
  }
  return b;
}
function rtCardNode(s, l) {
  const n = kit.tpl('t-rt-card'),
    q = (a) => n.querySelector(`[data-${a}]`),
    can = rtCan(),
    others = s.names.filter((x) => x.name !== shapeName(s, l)),
    versions = shapeVersions(s),
    inLy = layers.filter((ly) => lyMembers[ly.id] && lyMembers[ly.id].has(s.id)),
    free = layers.filter((ly) => !inLy.includes(ly)),
    st = rtStops(s),
    freePts = Math.max(0, geomPoints(s.geometry).length - rtVertexIds(geomLines(s.geometry)[0] || []).filter(Boolean).length), // the points that are not on a place
    allRoutes = shapes.filter(isRoute),
    joins = [...new Set(st.flatMap((id) => routesThrough(allRoutes, id).filter((r) => r.id !== s.id).map((r) => r.id)))].map(shapeById),
    notes = layerNotes.filter((x) => x.layer === s.id && (!l || x.lang === l)).sort((a, b) => dateKey(a.date) - dateKey(b.date) || a.title.localeCompare(b.title));
  ['edit', 'editpath', 'addversion', 'reverse', 'delete'].forEach((a) => {
    const b = n.querySelector(`.rt-tools [data-rtact="${a}"]`);
    b.hidden = !can || ((a === 'editpath' || a === 'addversion') && !geomToDraw(s.geometry));
  });
  q('names').replaceChildren(...others.map((x) => rtClone('t-rt-name', { name: x.name, lang: x.lang.toUpperCase() })));
  q('names').hidden = !others.length;
  if (versions.length) {
    const list = [...versions, s].sort((a, b) => dateKey(a.date_from) - dateKey(b.date_from));
    q('versions').hidden = false;
    kit.fill(n, { vtitle: 'Versions in time · ' + list.length });
    q('vlist').replaceChildren(...list.map((v) => rtRouteChip(v, shapeWhen(v) || 'no dates', v.id === s.id)));
  }
  q('nostops').hidden = !!rtChain(q('chain'), s);
  if (freePts) {
    q('free').hidden = false;
    kit.fill(n, { free: `and ${freePts} free waypoint${freePts > 1 ? 's' : ''} that only give the line its course.` });
  }
  q('joins').hidden = !joins.length;
  q('jlist').replaceChildren(...joins.slice(0, 12).map((r) => rtRouteChip(r, shapeName(r, l))));
  const colour = String(s.color).toLowerCase(),
    swatches = UI_SWATCHES.map((x) => {
      const w = kit.tpl('t-rt-swatch'),
        i = w.querySelector('input');
      w.style.setProperty('--c', x);
      i.value = x;
      i.checked = x === colour;
      i.disabled = !can;
      i.setAttribute('aria-label', 'Colour ' + x);
      return w;
    }),
    custom = kit.tpl('t-rt-custom'),
    ci = custom.querySelector('input');
  ci.value = colour;
  ci.disabled = !can;
  custom.classList.toggle('rt-on', !UI_SWATCHES.includes(colour));
  q('swatches').replaceChildren(...swatches, custom);
  const op = n.querySelector('#rtOp'),
    wd = n.querySelector('#rtWidth');
  op.value = s.opacity;
  wd.value = s.width || shapeType(s.type).width;
  op.disabled = wd.disabled = !can;
  n.querySelector('#rtOpVal').value = Math.round(s.opacity * 100) + '%';
  n.querySelector('#rtWidthVal').value = Number(wd.value) + ' px';
  const lb = n.querySelector('#rtLabel');
  lb.checked = !!s.label;
  lb.disabled = !can;
  q('layers').replaceChildren(
    ...inLy.map((ly) => {
      const b = rtClone('t-rt-lychip', { label: lyName(ly, l) });
      b.dataset.lid = ly.id;
      if (ly.color) b.style.setProperty('--c', ly.color);
      return b;
    })
  );
  q('nolayer').hidden = !!inLy.length;
  q('addwrap').hidden = !(can && free.length);
  q('lymenu').replaceChildren(
    ...free.map((ly) => {
      const b = rtClone('t-rt-lyopt', { label: lyName(ly, l) });
      b.dataset.lid = ly.id;
      return b;
    })
  );
  rtPopoverFallback(q('lymenu'));
  q('notes').replaceChildren(
    ...notes.map((x) => {
      const a = fields.note({ title: x.title, lang: langName(x.lang), when: x.date ? dateText(x.date) : '', text: x.text });
      if (can) {
        const b = kit.tpl('t-rt-noteact');
        b.dataset.id = x.id;
        a.querySelector('[data-actions]').append(b);
      }
      return a;
    })
  );
  q('nonotes').hidden = !!notes.length;
  q('can').hidden = !can;
  q('osm').hidden = !/^osrm:/.test(s.source || '');
  return n;
}
const rtFillRanges = () => ['#rtOp', '#rtWidth'].forEach((id) => $(id) && typeof mrFill === 'function' && mrFill($(id)));

// ---- platform features with a fallback: invoker commands and anchor positioning for the "Add to a layer" menu ----
const rtNative = () => !!window.HTMLButtonElement && 'commandForElement' in window.HTMLButtonElement.prototype && !!window.CSS && window.CSS.supports('anchor-name: --a');
/** Without them the menu is a plain block under its button (routes.css), opened by the click handler below. */
function rtPopoverFallback(menu) {
  if (rtNative()) return;
  menu.removeAttribute('popover');
  menu.hidden = true;
}
const rtMenuClose = () => {
  const m = $('#rtLyMenu');
  if (!m) return;
  if (m.hasAttribute('popover')) m.matches(':popover-open') && m.hidePopover();
  else m.hidden = true;
};
if (!rtNative())
  rtOn('#rtList', 'click', (e) => {
    const m = $('#rtLyMenu');
    if (m && e.target.closest('#rtLyBtn')) m.hidden = !m.hidden;
    else if (m && !e.target.closest('#rtLyMenu')) m.hidden = true;
  });

/** Saves a change at once (the map is already showing it). */
async function rtStyle(s, patch) {
  const old = Object.fromEntries(Object.keys(patch).map((k) => [k, s[k]]));
  Object.assign(s, patch);
  shPush();
  rtFillRanges();
  setTimeout(() => AHM.map.previewShape(s.id, null), 500);
  try {
    await postJSON(shUrl().shapeSave, rtBody(s));
    rtErr('');
    if ('twoway' in patch) (rtRenderList(), rtRenderView());
  } catch (e) {
    Object.assign(s, old);
    shPush();
    rtRenderView();
    rtErr(e.message);
  }
}
rtOn('#rtList', 'input', (e) => {
  const s = rtCur();
  if (!s) return;
  if (e.target.id === 'rtColor') AHM.map.previewShape(s.id, { color: e.target.value });
  if (e.target.id === 'rtOp') {
    AHM.map.previewShape(s.id, { opacity: +e.target.value });
    $('#rtOpVal').value = Math.round(e.target.value * 100) + '%';
  }
  if (e.target.id === 'rtWidth') {
    AHM.map.previewShape(s.id, { width: +e.target.value });
    $('#rtWidthVal').value = Number(e.target.value) + ' px';
  }
});
rtOn('#rtList', 'change', async (e) => {
  const s = rtCur();
  if (!s) return;
  const t = e.target;
  if (t.name === 'rtSw' || t.id === 'rtColor') {
    await rtStyle(s, { color: t.value });
    rtRenderList();
  } else if (t.id === 'rtOp') rtStyle(s, { opacity: +t.value });
  else if (t.id === 'rtWidth') rtStyle(s, { width: +t.value });
  else if (t.id === 'rtLabel') rtStyle(s, { label: t.checked });
});
async function rtCardClick(b) {
  const act = b.dataset.rtact,
    s = rtCur();
  if (act === 'open') return rtOpen(b.dataset.sid, true);
  if (act === 'place') {
    const p = placeById(b.dataset.pid);
    return p && AHM.map.focusPoint(p, Math.max(AHM.map.getZoom(), 8));
  }
  if (!s) return;
  if (act === 'fit') AHM.map.fitTo(bboxCorners(shBox(s)));
  else if (act === 'layer') lyOpen(b.dataset.lid);
  else if (act === 'addnote') lyOpenNoteDlg(s, null, 'route');
  else if (act === 'editnote') lyOpenNoteDlg(s, layerNotes.find((n) => n.id === b.dataset.id), 'route');
  else if (act === 'edit') rtOpenForm({ ...s });
  else if (act === 'editpath') rtStartDraw({ mode: 'edit', id: s.id });
  else if (act === 'addversion') rtStartDraw({ mode: 'version', id: s.id });
  else if (act === 'addlayer') {
    rtMenuClose();
    try {
      await postJSON(shUrl().layerSave, { layer_members: { id: b.dataset.lid, add: [s.id] } });
      await lyReload();
      rtRenderView();
    } catch (err) {
      rtErr(err.message);
    }
  } else if (act === 'reverse') {
    try {
      await postJSON(shUrl().shapeSave, rtBody(s, { geometry: geomReverse(s.geometry), stops: (s.stops || []).slice().reverse() }));
      await rtReload();
    } catch (err) {
      rtErr(err.message);
    }
  } else if (act === 'delete') {
    if (!(await dialogs.confirm('delete', { name: shapeName(s, $('#lang').value) }))) return;
    try {
      await postJSON(shUrl().shapeDelete, { id: s.id });
      rts.open = null;
      history.replaceState(null, '', location.pathname + location.search);
      await rtReload();
      await lyReload();
    } catch (err) {
      rtErr(err.message);
    }
  }
}
rtOn('#rtList', 'click', (e) => {
  const b = e.target.closest('.rt-body [data-rtact]');
  if (b) rtCardClick(b);
});

// ---- the form: after the line is drawn, its names, type, direction and dates ----
/** The places of a line being saved; a run of free points is one "free point" chip. */
function rtFormChain(box, ids) {
  if (!ids.some(Boolean)) return box.replaceChildren(kit.tpl('t-rt-none'));
  const items = [];
  ids.forEach((id) => {
    if (id ? items[items.length - 1] !== id : items[items.length - 1] !== null) items.push(id || null);
  });
  box.replaceChildren(
    ...items.flatMap((id, i) => {
      const n = id ? rtClone('t-rt-chip', { label: rtName(id) }) : kit.tpl('t-rt-free');
      if (id) {
        n.dataset.rtact = 'place';
        n.dataset.pid = id;
      }
      return i ? [kit.tpl('t-rt-arrow'), n] : [n];
    })
  );
}
const rtTypeItems = () => ROUTE_TYPE_LIST.map((t) => ({ code: t, name: SHAPE_TYPES[t].label }));
/** f: a route being edited ({ id, ... }) or { id: null } for the line just drawn (rts.pending). */
function rtOpenForm(f) {
  rts.form = f;
  const l = $('#lang').value,
    pend = f.id ? null : rts.pending,
    stops = pend ? rtStopsOf(pend.ids) : [],
    names = f.names && f.names.length ? f.names : [{ lang: l || 'en', name: stops.length > 1 ? `${rtName(stops[0])} – ${rtName(stops[stops.length - 1])}` : '' }],
    type = f.type || 'trade',
    prev = f.prevId && shapeById(f.prevId),
    title = f.id ? 'Edit route' : prev ? `New version of “${shapeName(prev, l)}”` : 'Save the route',
    km = pend ? rtKm(lineKm(pend.coords)) || '< 1 km' : rtKm(geomLengthKm(f.geometry)) || '< 1 km',
    view = $('#rtFormView'),
    form = fields.form(title, { save: f.id ? 'Save' : prev ? 'Save version' : 'Save route', cancel: pend ? 'Discard' : 'Cancel' }),
    body = kit.tpl('t-rt-fields'),
    q = (a) => body.querySelector(`[data-${a}]`),
    bar = form.querySelector('.ahm-bar'),
    save = bar.querySelector('[data-act="save"]'),
    cancel = bar.querySelector('[data-act="cancel"]');
  form.id = 'rtForm';
  kit.show(form.querySelector('.ahm-title'), false);
  cancel.classList.remove('btn-soft');
  save.dataset.rtact = 'save';
  cancel.dataset.rtact = 'cancel';
  if (pend) cancel.before(kit.tpl('t-rt-back'));
  bar.classList.toggle('rt-three', !!pend);
  kit.fill(body, {
    title,
    sub: pend ? `${km} · ${pend.coords.length} points. Places are matched from the ends.` : km,
    vnote: prev ? `The path you just drew is saved as a new version of the same route. “${shapeWhen(prev) || 'no dates'}” stays as it is. Give the dates of the new one; names, type and direction are taken over, change them if they differ.` : '',
  });
  q('vnote').hidden = !prev;
  rtFormChain(q('chain'), pend ? pend.ids : rtVertexIds(geomLines(f.geometry)[0] || []));
  q('stophint').hidden = !f.id;
  form.querySelector('[data-body]').append(body);
  view.replaceChildren(form);
  fields.nameList(body.querySelector('#rtNames'), languages, names);
  if (typeof lyPillNames === 'function') lyPillNames(body.querySelector('#rtNames')); // language code + name in the +N menu, as in the other forms
  const pills = fields.typePills(rtTypeItems(), type),
    two = body.querySelector('#rtTwo');
  pills._pills.forEach((b) => {
    const ico = kit.tpl('t-rt-typeico');
    ico.style.setProperty('--c', shapeType(b.dataset.code).color);
    b.prepend(ico);
  });
  q('type').append(pills);
  two.checked = f.id || prev ? !!f.twoway : !!SHAPE_TYPES[type].twoway;
  two.addEventListener('change', () => (two.dataset.touched = '1')); // the person chose: the type no longer sets it
  pills.addEventListener('change', () => {
    if (!two.dataset.touched) two.checked = !!SHAPE_TYPES[pills.dataset.value].twoway; // each type has its usual direction
  });
  q('from').append(fields.date(f.date_from || null));
  q('to').append(fields.date(f.date_to || null));
  q('closeprev').hidden = !(prev && !prev.date_to);
  tab('routes');
  rtRenderList();
}
function rtReadForm() {
  const root = $('#rtForm'),
    names = fields.readNames(root.querySelector('#rtNames'));
  if (!names.length) throw Error('Give the route at least one name.');
  names.forEach((n) => {
    if (!languages.some((l) => l.code === n.lang)) throw Error(`The language “${n.lang || '?'}” is not in the list. Ask an administrator to add it.`);
  });
  const from = fields.dateRead(root.querySelector('[data-from] .ahm-date'), 'Began'),
    to = fields.dateRead(root.querySelector('[data-to] .ahm-date'), 'Ended');
  dateOrderCheck(from, to);
  return { names, type: root.querySelector('[data-type] .ahm-pills').dataset.value, date_from: from, date_to: to, twoway: $('#rtTwo').checked };
}
rtOn('#rtFormView', 'click', (e) => {
  const b = e.target.closest('[data-rtact]');
  if (!b) return;
  const act = b.dataset.rtact;
  if (act === 'addname') {
    const rows = $('#rtNames').querySelectorAll('.ahm-name');
    {
      const row = fields.nameAdd($('#rtNames'), rows.length ? rows[rows.length - 1]._pills.dataset.value : 'en');
      if (typeof lyPillNames === 'function') lyPillNames(row);
    }
  } else if (act === 'save') rtSaveForm();
  else if (act === 'cancel') rtDiscardForm();
  else if (act === 'back') {
    const prevId = rts.form && rts.form.prevId;
    rts.form = null; // not through rtCancelForm: it would go back to the card
    rtStartDraw({ mode: prevId ? 'version' : 'new', id: prevId, pending: rts.pending });
  } else if (act === 'place') {
    const p = placeById(b.dataset.pid);
    if (p) AHM.map.focusPoint(p, Math.max(AHM.map.getZoom(), 8));
  }
});
rtOn('#rtFormView', 'submit', (e) => e.preventDefault());
async function rtSaveForm() {
  const f = rts.form,
    btn = $('#rtFormView [data-rtact="save"]');
  rtErr('');
  try {
    const fields = rtReadForm();
    btn.disabled = true;
    if (f.id) {
      await postJSON(shUrl().shapeSave, rtBody(shapeById(f.id), fields));
      rts.form = null;
      await rtReload();
      return rtOpen(f.id);
    }
    const p = rts.pending,
      prev = f.prevId && shapeById(f.prevId);
    if (prev && !prev.series) await postJSON(shUrl().shapeSave, rtBody(prev, { series: f.series })); // the route we started from joins the series first (T-041)
    await rtCreate(
      {
        ...shapeDefaults(fields.type, 'line'),
        ...fields,
        ...(f.look || {}),
        ...(f.series ? { series: f.series } : {}),
        source: p.road ? 'osrm:driving' : '',
        stops: rtStopsOf(p.ids),
        geometry: { type: 'LineString', coordinates: p.coords },
      },
      prev && $('#rtClosePrev') && $('#rtClosePrev').checked ? { prev, end: versionEndBefore(prev, fields.date_from) } : null,
    );
  } catch (e) {
    btn.disabled = false;
    rtErr(e.message);
  }
}
async function rtCreate(body, close = null) {
  const id = (await postJSON(shUrl().shapeSave, body)).id;
  if (close && close.end) await postJSON(shUrl().shapeSave, rtBody(close.prev, { date_to: close.end })); // the version before ends the day before the new one
  rts.form = null;
  rts.pending = null;
  await rtReload();
  rtOpen(id, true);
}
function rtCancelForm() {
  if (!rts.form) return;
  const back = rts.form.prevId;
  rts.form = null;
  rts.pending = null;
  if (rtHasKit()) $('#rtFormView').replaceChildren();
  rtRenderView();
  if (back && shapeById(back)) rtOpen(back);
}
/** Asks before a drawn line is thrown away (one question at a time). */
async function rtAskDiscard(kind) {
  if (rts.asking) return false;
  rts.asking = true;
  try {
    return await dialogs.confirm(kind);
  } finally {
    rts.asking = false;
  }
}
/** The person closes the form: a line that was just drawn is only lost after a confirmation. */
async function rtDiscardForm() {
  // registered on use: dialogs.js comes later, and in the one-script bundle even typeof throws at load
  dialogs.texts['rt-discard-version'] ||= { title: () => 'Discard this version?', body: () => 'The path you drew is lost.', ok: 'Discard', danger: true };
  const form = rts.form;
  if (rts.pending && !(await rtAskDiscard(form && form.prevId ? 'rt-discard-version' : 'discard-route'))) return;
  if (rts.form === form) rtCancelForm();
}

// ---- drawing: click the map for the start (A), the points the route passes, and the destination (B) ----
// A click on a place marker makes it a stop; any other click is a free point. Options: follow modern roads between the clicks.
async function rtRoad(a, b) {
  if (!rts.roads) return null;
  try {
    const leg = simplifyGeometry((await route({ lon: a[0], lat: a[1] }, { lon: b[0], lat: b[1] })).geometry, 30).coordinates;
    rtDrawError('#rtNoRoad', false);
    return leg.slice(1, -1);
  } catch (e) {
    rtDrawError('#rtNoRoad', true); // the routing service is down or finds no road
    return null;
  }
}
const rtDrawError = (id, on) => rtHasKit() && kit.show($(id), on);
function rtDrawInfo() {
  const d = rts.draw;
  if (!d || !rtHasKit()) return;
  const n = d.ctl.count();
  $('#rtDrawInfo').textContent = !n
    ? 'Click the map to set the start (A).'
    : n === 1
      ? 'Start set. Click the map to add the next point.'
      : `${n} points · ${rtKm(lineKm(d.ctl.points())) || '< 1 km'}. The last point is the destination (B): keep clicking to continue.`;
  $('#rtFinish').disabled = n < 2;
  if (n >= 2) rtDrawError('#rtNeed', false);
}
/** mode 'version': the line of route `id` as the start of a new version of it (T-041); mode 'new': a fresh line (pending: the points of a line that came back from the form; startPlace: a place to start from); mode 'edit': the line of route `id`. */
function rtStartDraw({ mode, id, pending, startPlace }) {
  rtCancelForm();
  if (rts.draw) rts.draw.ctl.remove();
  if (sh.draw) shCancelDraw();
  const s = id && shapeById(id),
    sp = startPlace && placeById(startPlace),
    coords = pending ? pending.coords : s ? (geomLines(s.geometry)[0] || []).map((c) => c.slice()) : sp ? [[sp.lon, sp.lat]] : [],
    ids = pending ? pending.ids : s ? rtVertexIds(coords) : sp ? [sp.id] : [],
    ctl = AHM.map.drawShape({ kind: 'line', coords, ids, snap: true, locate: (pid) => (placeById(pid) ? [placeById(pid).lon, placeById(pid).lat] : null), labels: true, expand: rtRoad }, () => {
      rtDrawInfo();
    });
  rts.open = null;
  rts.draw = { mode, id, ctl };
  rts.pending = null;
  rtRenderDraw();
  rtRenderView();
  shPush();
  if (coords.length) AHM.map.fitTo(coords.length > 1 ? coords : [coords[0], coords[0]]);
}
async function rtFinishDraw() {
  const d = rts.draw;
  await d.ctl.ready(); // a click that is still asking for its road
  if (d.ctl.count() < 2) return rtDrawError('#rtNeed', true);
  const coords = d.ctl.points(),
    ids = d.ctl.ids(),
    road = d.ctl.flags().includes('road');
  d.ctl.remove();
  rts.draw = null;
  if (d.mode === 'new') {
    rts.pending = { coords, ids, road };
    return rtOpenForm({ id: null });
  }
  if (d.mode === 'version') {
    const prev = shapeById(d.id);
    rts.pending = { coords, ids, road };
    return rtOpenForm({ id: null, prevId: prev.id, series: prev.series || shNewUuid(), names: prev.names, type: prev.type, twoway: prev.twoway, look: { color: prev.color, opacity: prev.opacity, label: prev.label, ...(prev.width ? { width: prev.width } : {}) } });
  }
  const s = shapeById(d.id);
  let failed = '';
  try {
    await postJSON(shUrl().shapeSave, rtBody(s, { geometry: { type: 'LineString', coordinates: coords }, stops: rtStopsOf(ids), source: road ? 'osrm:driving' : s.source || '' }));
  } catch (e) {
    failed = e.message;
  }
  await rtReload();
  rtOpen(d.id);
  if (failed) rtErr(failed);
}
async function rtCancelDraw() {
  const d = rts.draw;
  if (!d) return;
  if (d.mode === 'new' && d.ctl.count() >= 2 && !(await rtAskDiscard('discard-route'))) return;
  if (rts.draw !== d) return;
  d.ctl.remove();
  rts.draw = null;
  shPush();
  rtRenderView();
  if (d.id) rtOpen(d.id);
}
AHM.on('draw:finish', () => rts.draw && rtFinishDraw());
AHM.on('draw:cancel', () => rts.draw && rtCancelDraw());

// ---- adding ----
/** The words of the drawing panel for the mode that starts. */
function rtRenderDraw() {
  const d = rts.draw;
  if (!d || !rtHasKit()) return;
  $('#rtDrawTitle').textContent = d.mode === 'version' ? 'New version: move the points' : d.mode === 'edit' ? 'Editing the path' : 'Drawing the route';
  kit.show($('#rtDrawSub'), d.mode === 'version');
  $('#rtFinish').textContent = d.mode === 'version' ? 'Next: dates' : d.mode === 'edit' ? 'Save path' : 'Finish';
  $('#rtRoads').checked = rts.roads;
  rtDrawError('#rtNeed', false);
  rtDrawError('#rtNoRoad', false);
  rtDrawInfo();
}
rtOn('#rtAdd', 'click', (e) => {
  const b = e.target.closest('[data-rtadd]');
  if (!b) return;
  const a = b.dataset.rtadd;
  if (a === 'new') rtStartDraw({ mode: 'new' });
  else if (a === 'undo') rts.draw.ctl.undo();
  else if (a === 'finish') rtFinishDraw();
  else if (a === 'canceldraw') rtCancelDraw();
});
rtOn('#rtAdd', 'change', (e) => {
  if (e.target.id === 'rtRoads') rts.roads = e.target.checked;
});
if (rtHasKit()) rtLayout(0, 0); // until the data arrives: the loading block (the first list is drawn by update())

// ---- the place card: the routes that pass the place, and a shortcut into "Find a path" ----
function rtPlaceNode(p) {
  const all = shapes.filter(isRoute),
    l = $('#lang').value;
  if (!all.length || !rtHasKit()) return null;
  const through = routesThrough(all, p.id),
    n = kit.tpl('t-rt-place'),
    from = n.querySelector('[data-rtfrom]'),
    start = n.querySelector('[data-rtstart]');
  from.before(
    ...through.map((r) => {
      const b = rtClone('t-rt-pchip', { label: shapeName(r, l) });
      b.dataset.rtopen = r.id;
      b.prepend(shIconNode(r.type));
      return b;
    })
  );
  n.querySelector('[data-nothrough]').hidden = !!through.length;
  from.dataset.rtfrom = start.dataset.rtstart = p.id;
  start.hidden = !rtCan();
  return n;
}
/** places.js (explore) still joins the place card as one string: this is the serialised template clone, until it appends rtPlaceNode(p) itself. */
function rtPlaceHTML(p) {
  const n = rtPlaceNode(p);
  return n ? n.outerHTML : '';
}
$('#detail').addEventListener('click', (e) => {
  const o = e.target.closest('[data-rtopen]'),
    f = e.target.closest('[data-rtfrom]'),
    st = e.target.closest('[data-rtstart]');
  if (st) {
    tab('routes');
    rtStartDraw({ mode: 'new', startPlace: st.dataset.rtstart });
  } else if (o) rtOpen(o.dataset.rtopen, true);
  else if (f) {
    rts.open = null;
    tab('routes');
    $('#rtFinder').open = true;
    $('#rtFrom').value = ([...rtKeys()].find(([, id]) => id === f.dataset.rtfrom) || [''])[0];
    $('#rtTo').focus();
  }
});
