// What the Routes tab takes from the classic scripts: data, server calls, shared builders. Not reactive.
import { chain } from './logic/card.mjs';
import { routeKind } from './logic/kind.mjs';
import { kmText, placeKeys, stopsOf, vertexIds } from './logic/route.mjs';

const lang = () => document.getElementById('lang').value;
const can = () => AHM_CONFIG.canEdit;
const place = (id) => places.find((p) => p.id === id);
const name = (id) => (place(id) ? label(place(id), lang()) : '?');
const stopsIn = (s) => (s.stops || []).filter((id) => place(id));
const coordsOf = (s) => geomLines(s.geometry)[0] || [];
const routeChip = (r, text, current = false) => ({ sid: r.id, label: text, current });
const lengthText = (km) => kmText(km) || '< 1 km';

/** The open card of one route, as plain values and the builders that other tabs share. */
function card(s, l, onLayer) {
  const title = shapeName(s, l),
    versions = shapeVersions(s),
    inside = layers.filter((ly) => lyMembers[ly.id]?.has(s.id)),
    item = (ly) => ({ id: ly.id, name: lyName(ly, l), color: ly.color }),
    stops = stopsIn(s),
    onPlace = vertexIds(coordsOf(s), places).filter(Boolean).length,
    free = Math.max(0, geomPoints(s.geometry).length - onPlace), // the points that are not on a place
    all = shapes.filter(isRoute),
    joins = [...new Set(stops.flatMap((id) => routesThrough(all, id).filter((r) => r.id !== s.id).map((r) => r.id)))];
  return {
    can: can(),
    tools: routeKind.tools,
    path: !!geomToDraw(s.geometry),
    names: s.names.filter((x) => x.name !== title).map((x) => ({ name: x.name, lang: x.lang.toUpperCase() })),
    versions: versions.length
      ? [...versions, s]
          .sort((a, b) => dateKey(a.date_from) - dateKey(b.date_from))
          .map((v) => routeChip(v, shapeWhen(v) || 'no dates', v.id === s.id))
      : [],
    chain: chain(stops, routeSegments(s, place), name),
    free: free ? `and ${free} free waypoint${free > 1 ? 's' : ''} that only give the line its course.` : '',
    joins: joins.slice(0, 12).map((id) => routeChip(shapeById(id), shapeName(shapeById(id), l))),
    osm: /^osrm:/.test(s.source || ''),
    noNotes: !layerNotes.some((n) => n.layer === s.id && (!l || n.lang === l)),
    look: () =>
      fields.look({
        prefix: 'rt',
        color: s.color,
        opacity: s.opacity,
        width: s.width || shapeType(s.type).width,
        label: s.label,
        disabled: !can(),
      }),
    membership: () =>
      fields.layerSection(inside.map(item), layers.filter((ly) => !inside.includes(ly)).map(item), {
        can: can(),
        label: 'In layers',
        onOpen: lyOpen,
        onLeave: (id) => onLayer(s, id, 'remove'),
        onAdd: (id) => onLayer(s, id, 'add'),
      }),
    fillNotes: (host) => lyNotes(host, s, { can: can(), l }),
  };
}

/** One row of the list. */
function row(s, open, hidden, onLayer) {
  const l = lang(),
    type = shapeType(s.type),
    stops = stopsIn(s),
    km = open ? kmText(geomLengthKm(s.geometry)) : '',
    ends = !open && stops.length > 1 ? `${name(stops[0])} → ${name(stops.at(-1))}` : '';
  return {
    id: s.id,
    name: shapeName(s, l),
    sub: [type.label, !open && !s.twoway ? 'one way' : '', km, ends, shapeWhen(s)].filter(Boolean).join(' · '),
    color: s.color,
    tri: () => fields.tri({ name: 'vis-' + s.id, value: hidden.has(s.id) ? 'hide' : 'show', id: s.id }),
    open,
    cards: open ? [card(s, l, onLayer)] : [],
  };
}

/** The frame of the form around its fields, with the shared builders filled in. */
function frame(f, m, pend, body) {
  const l = lang(),
    stops = pend ? stopsOf(pend.ids) : [],
    ends = stops.length > 1 ? `${name(stops[0])} – ${name(stops.at(-1))}` : '',
    names = f.names?.length ? f.names : [{ lang: l || 'en', name: ends }],
    type = f.type || 'trade',
    form = fields.form(m.title, { save: m.save, cancel: pend ? 'Discard' : 'Cancel' }),
    part = (sel) => body.querySelector(sel),
    bar = form.querySelector('.ahm-pin'),
    cancel = bar.querySelector('[data-act="cancel"]');
  form.id = 'rtForm';
  cancel.classList.remove('btn-soft');
  bar.querySelector('[data-act="save"]').dataset.rtact = 'save';
  cancel.dataset.rtact = 'cancel';
  if (pend) cancel.before(kit.tpl('t-rt-back'));
  bar.classList.toggle('ahm-pin-three', !!pend);
  form.querySelector('[data-body]').append(body);
  let node = form;
  if (f.id) {
    node = kit.tpl('t-editcard');
    kit.fill(node, { title: shapeName(f, l), sub: [shapeType(f.type).label, m.km].filter(Boolean).join(' · ') });
    node.querySelector('[data-icon]').append(shIconNode(f.type, 'line'));
    node.querySelector('[data-slot]').append(form);
  }
  fields.nameList(part('#rtNames'), languages, names);
  const pills = fields.typePills(
      ROUTE_TYPE_LIST.map((t) => ({ code: t, name: SHAPE_TYPES[t].label })),
      type
    ),
    two = part('#rtTwo');
  pills._pills.forEach((b) => {
    const ico = kit.tpl('t-rt-typeico');
    ico.style.setProperty('--c', shapeType(b.dataset.code).color);
    b.prepend(ico);
  });
  part('[data-type]').append(pills);
  two.checked = f.id || f.prevId ? !!f.twoway : !!SHAPE_TYPES[type].twoway;
  two.onchange = () => (two.dataset.touched = '1'); // the person chose: the type no longer sets it
  pills.addEventListener('change', () => {
    if (!two.dataset.touched) two.checked = !!SHAPE_TYPES[pills.dataset.value].twoway;
  });
  part('[data-from]').append(fields.date(f.date_from || null));
  part('[data-to]').append(fields.date(f.date_to || null));
  return node;
}

function formModel(f, pend) {
  const l = lang(),
    prev = f.prevId && shapeById(f.prevId),
    km = lengthText(pend ? lineKm(pend.coords) : geomLengthKm(f.geometry)),
    ids = pend ? pend.ids : vertexIds(coordsOf(f), places),
    steps = [];
  // a run of free points is one "free point" chip
  ids.forEach((id) => (steps.length && steps.at(-1) === id) || steps.push(id));
  const m = {
    title: f.id ? 'Edit route' : prev ? `New version of “${shapeName(prev, l)}”` : 'Save the route',
    save: f.id ? 'Save' : prev ? 'Save version' : 'Save route',
    km,
    sub: pend ? `${km} · ${pend.coords.length} points. Places are matched from the ends.` : km,
    vnote: prev
      ? `The path you just drew is saved as a new version of the same route. “${shapeWhen(prev) || 'no dates'}” stays as it is. Give the dates of the new one; names, type and direction are taken over, change them if they differ.`
      : '',
    editing: !!f.id,
    closePrev: !!(prev && !prev.date_to),
    chain: ids.some(Boolean)
      ? steps.flatMap((id, i) => [...(i ? [{ sep: true }] : []), id ? { pid: id, label: name(id) } : {}])
      : [],
  };
  m.frame = (body) => frame(f, m, pend, body);
  return m;
}

export const legacy = {
  can,
  place,
  name,
  row,
  formModel,
  norm: (text) => norm(text),
  get: (id) => shapeById(id),
  loaded: () => sh.loaded,
  all: () => shapes.filter(isRoute),
  visible: (types) =>
    shapesRun({ q: $('#rtQ')?.value ?? '', lang: lang(), types, period: periodBounds(), group: 'route' }),
  chips: (all, on) => {
    const count = {};
    all.forEach((s) => (count[s.type] = (count[s.type] || 0) + 1));
    return ROUTE_TYPE_LIST.filter((t) => count[t] || on.has(t)).map((t) =>
      exChip(SHAPE_TYPES[t].label, count[t] || 0, on.has(t), 't', t, exSqMark(SHAPE_TYPES[t].color))
    );
  },
  /** Place name → id, for every input that takes a place (the datalist #rtPlaceList). Cached in `state.keys`. */
  keys(state) {
    const l = lang(),
      sig = places.length + '|' + l + '|' + (places[0] ? places[0].id : '');
    if (state.keys?.sig === sig) return state.keys.map;
    const map = placeKeys(
      places,
      (p) => label(p, l),
      (p) => typeLabel(p.type, l)
    );
    state.keys = { sig, map };
    $('#rtPlaceList').replaceChildren(
      ...[...map.keys()].map((k) => Object.assign(kit.tpl('t-rt-opt'), { value: k }))
    );
    return map;
  },
  routeName: (route) => shapeName(route, lang()),
  paths: (a, b) => findRoutePaths(shapesRun({ period: periodBounds(), group: 'route' }), place, a, b),
  dated: () => periodBounds()[0] !== null,
  finderOpen: () => !!$('#rtFinder')?.open,
  onTab: () => curTab === 'routes',
  tab: () => tab('routes'),
  reveal: () => {
    const li = $('#rtList li.rt-open');
    if (li) revealRow(li);
  },
  fillRanges: () =>
    ['#rtOp', '#rtWidth'].forEach((id) => $(id) && typeof mrFill === 'function' && mrFill($(id))),
  rangeText: (input) => {
    if (input.id === 'rtOp') $('#rtOpVal').value = Math.round(input.value * 100) + '%';
    if (input.id === 'rtWidth') $('#rtWidthVal').value = Number(input.value) + ' px';
  },
  /** The error line of the open card or form; without one the message goes to a toast. */
  error: (m) => {
    const el = $('#rtErr');
    if (!el || !el.parentElement) return m && dialogs.toast(m, 'error');
    el.textContent = m || '';
    el.parentElement.hidden = !m;
  },
  restart: () => location.reload(),
  /** Calls through the published name, as before: the browser tests put their own reload there. */
  published: { reload: () => window.rtReload() },
  reload: async () => {
    shapes = await loadShapes();
    sh.loaded = true;
  },
  refresh: () => shRefresh(),
  push: () => shPush(),
  corners: (list) => list.flatMap((s) => bboxCorners(shBox(s))),
  clearFilters: () => {
    $('#rtQ').value = '';
    const period = $('#ftClear');
    if (period && !period.disabled) period.click();
    lyClearFilters();
    shRefresh();
  },
  body: (s) => shBody(s),
  defaults: (type) => shapeDefaults(type, 'line'),
  save: (data) => postJSON(shUrl().shapeSave, data),
  remove: (id) => postJSON(shUrl().shapeDelete, { id }),
  reloadLayers: () => lyReload(),
  layerMembers: async (layerId, op, id) => {
    await postJSON(shUrl().layerSave, { layer_members: { id: layerId, [op]: [id] } });
    await lyReload();
  },
  reversed: (s) => ({ geometry: geomReverse(s.geometry), stops: (s.stops || []).slice().reverse() }),
  addNote: (s, button) => lyNoteForm(s, null, lyNoteHost(button)),
  /** The line can be drawn again: one ring or one line. */
  path: (s) => !!geomToDraw(s.geometry),
  confirmDelete: (s) => dialogs.confirm('delete', { name: shapeName(s, lang()) }),
  confirmDiscard: (kind) => {
    // registered on use: dialogs.js comes later, and in the one-script bundle even typeof throws at load
    dialogs.texts['rt-discard-version'] ||= {
      title: () => 'Discard this version?',
      body: () => 'The path you drew is lost.',
      ok: 'Discard',
      danger: true,
    };
    return dialogs.confirm(kind);
  },
  readForm() {
    const root = $('#rtForm'),
      names = fields.readNames(root.querySelector('#rtNames'));
    if (!names.length) throw Error('Give the route at least one name.');
    names.forEach((n) => {
      if (!languages.some((l) => l.code === n.lang))
        throw Error(`The language “${n.lang || '?'}” is not in the list. Ask an administrator to add it.`);
    });
    const from = fields.dateRead(root.querySelector('[data-from] .ahm-date'), 'Began'),
      to = fields.dateRead(root.querySelector('[data-to] .ahm-date'), 'Ended');
    dateOrderCheck(from, to);
    return {
      names,
      type: root.querySelector('[data-type] .ahm-pills').dataset.value,
      date_from: from,
      date_to: to,
      twoway: $('#rtTwo').checked,
    };
  },
  addName: () => {
    const rows = $('#rtNames').querySelectorAll('.ahm-name');
    fields.nameAdd($('#rtNames'), rows.length ? rows[rows.length - 1]._pills.dataset.value : 'en');
  },
  closePrevious: () => !!$('#rtClosePrev')?.checked,
  dayBefore: (prev, date) => versionEndBefore(prev, date),
  cancelShapeDraw: () => {
    if (sh.draw) shCancelDraw();
  },
  /** The points a drawing starts with: of a line that came back from the form, of a route, or of a start place. */
  startLine(id, startPlace, pending) {
    const s = id && shapeById(id),
      p = startPlace && place(startPlace);
    if (pending) return { coords: pending.coords, ids: pending.ids };
    if (s) {
      const coords = coordsOf(s).map((c) => c.slice());
      return { coords, ids: vertexIds(coords, places) };
    }
    return p ? { coords: [[p.lon, p.lat]], ids: [p.id] } : { coords: [], ids: [] };
  },
  locate: (id) => (place(id) ? [place(id).lon, place(id).lat] : null),
  length: (count, ctl) => (count < 2 ? 0 : lineKm(ctl.points())),
  /** The inner points of the road from a to b. */
  road: async (a, b) =>
    simplifyGeometry((await route({ lon: a[0], lat: a[1] }, { lon: b[0], lat: b[1] })).geometry, 30).coordinates.slice(1, -1),
  nextVersion: (id) => {
    const prev = shapeById(id);
    return {
      id: null,
      prevId: prev.id,
      series: prev.series || shNewUuid(),
      names: prev.names,
      type: prev.type,
      twoway: prev.twoway,
      look: { color: prev.color, opacity: prev.opacity, label: prev.label, ...(prev.width ? { width: prev.width } : {}) },
    };
  },
  native: () =>
    !!window.HTMLButtonElement &&
    'commandForElement' in window.HTMLButtonElement.prototype &&
    !!window.CSS &&
    window.CSS.supports('anchor-name: --a'),
};
