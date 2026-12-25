// The commands of the Routes tab. The classic scripts read `rts`; the views read store.js.
import { flush } from 'solid-js';
import { drawLine, fit, fitWay, focus, highlight, preview, setHash, showWay } from '../../effects.routes.js';
import { start, step } from '../../logic/machine.mjs';
import { asks, can } from '../../logic/rules.mjs';
import { legacy } from './legacy.js';
import { drawInfo } from './logic/draw.mjs';
import { findView } from './logic/finder.mjs';
import { routeKind } from './logic/kind.mjs';
import { placeFor, stopsOf } from './logic/route.mjs';
import { found, setError, setForm, setFound, setPanel, setRows, setShown, setView } from './store.js';

// What the tab is doing is one value of the machine (docs/15). These two hold what the value cannot: the fields of
// the open form and the drawing tool.
let fields = null, // { id | null, ...fields }
  ctl = null;

export const rts = {
  state: start,
  types: new Set(), // type filter
  hidden: new Set(), // routes switched off in the list (this session only)
  loadError: '',
  keys: null, // cache of keys()
  roads: false, // follow modern roads between the clicks
  get open() {
    const { name, mode, id } = this.state;
    return name === 'card' || (name === 'form' && mode === 'edit') ? id : null;
  },
  set open(none) {
    if (!none && this.open) this.state = start; // places.js leaves the card
  },
  get form() {
    return this.state.name === 'form' ? fields : null;
  },
  get draw() {
    return this.state.name === 'drawing' ? { mode: this.state.mode, id: this.state.id, ctl } : null;
  },
};

/** Moves the machine; false when the state or the rules refuse the event. */
function send(event, data = {}) {
  const next = step(rts.state, event, { canEdit: legacy.can(), ...data });
  if (next === rts.state) return false;
  rts.state = next;
  return true;
}

export const keys = () => legacy.keys(rts);
export const visible = () => legacy.visible(rts.types);
const current = () => rts.open && legacy.get(rts.open);
const body = (route, patch) => routeKind.toBody(route, legacy.body(route), patch);
const hashOf = (id) => `#${routeKind.hash}-${id}`;

// ---- the path finder ----
let ends = null; // [from id, to id] of the search on screen

const publish = (result) => {
  setFound(result);
  flush();
  showWay(result?.ways[result.pick]);
};
const searchWay = (pick) =>
  publish(findView(...ends, legacy.paths(...ends), pick, { ...legacy, dated: legacy.dated() }));
const fail_ = (text, field = null) => {
  setError({ text, field });
  flush();
};
const active = () => !!ends;
/** The period, the routes or the language changed: the way may be another one. */
const runWay = () => ends && searchWay(found()?.pick ?? 0);

/** Drops the search result (the inputs stay). */
export function forget() {
  ends = null;
  fail_('');
  publish(null);
  renderList();
}

function placeIn(text, field, word) {
  const id = placeFor(text, keys(), legacy.norm);
  if (id === null)
    throw Object.assign(Error(`“${text.trim()}” is not a place of the map. Choose the ${word} from the list.`), { field });
  return id;
}

export function find(fromText, toText, move = true) {
  fail_('');
  try {
    const a = placeIn(fromText, 'from', 'start'),
      b = placeIn(toText, 'to', 'end');
    if (!a || !b) throw Object.assign(Error('Choose both places.'), { field: a ? 'to' : 'from' });
    if (a === b) throw Error('The start and the end are the same place.');
    ends = [a, b];
    searchWay(0);
    renderList();
    if (move && found()?.ways.length) fitWay(found().ways[found().pick]);
  } catch (e) {
    forget();
    fail_(e.message, e.field);
  }
}

export function pickWay(pick) {
  if (!ends) return;
  searchWay(pick);
  fitWay(found().ways[found().pick]);
}

export const openRoute = (id) => open(id, true);
export const toggled = () => renderList();

// ---- the list ----
export function renderList() {
  const shown = visible(),
    all = legacy.all(),
    card = current(),
    rows = card && !shown.includes(card) ? [card, ...shown] : shown,
    loaded = legacy.loaded();
  keys();
  setRows(loaded ? rows.map((r) => legacy.row(r, r === card, rts.hidden, changeLayer)) : []);
  setShown(loaded && !rts.loadError && !!all.length && !card);
  flush();
  if (!card) runWay();
  layout(shown.length, all);
  if (card) legacy.fillRanges();
}

/** Which of the three panels is on and which parts of the list panel show. */
function layout(count, all) {
  const panel = rts.form ? 'form' : rts.draw ? 'draw' : 'list',
    card = !!(current() && panel === 'list'),
    loading = !legacy.loaded() && !rts.loadError,
    ready = legacy.loaded() && !rts.loadError,
    some = ready && !!all.length,
    result = active() && legacy.finderOpen() && !card;
  setView({
    view: panel,
    intro: !card && !result,
    search: !(ready && !all.length) && !result && (ready || loading),
    types: some && !result,
    chips: legacy.chips(all, rts.types),
    count,
    rest: 'of ' + all.length + ' routes',
    loading,
    error: rts.loadError,
    list: ready && !result,
    none: ready && !all.length,
    nomatch: some && !count && !card && !result,
  });
  setPanel((now) => ({ ...now, view: panel === 'draw', add: panel === 'list' && can('draw', rts.state, { canEdit: legacy.can() }) && !result }));
  flush();
}

/** After every change: the highlight on the map and the whole tab. */
export function renderView() {
  const card = current();
  if (legacy.onTab()) highlight(card && !rts.form ? card.id : null);
  renderList();
}

export async function reload() {
  await legacy.reload();
  rts.loadError = '';
  legacy.refresh();
  renderView();
}

/** A load error: the list shows the message and "Try again". */
export function fail(e) {
  rts.loadError = 'Could not load routes (' + ((e && e.message) || e) + ').';
  renderList();
}

export function retry() {
  if (!legacy.loaded()) return legacy.restart(); // the first load failed: places and layers are missing too
  legacy.published.reload().catch(fail);
}

export function filterType(type) {
  rts.types.has(type) ? rts.types.delete(type) : rts.types.add(type);
  legacy.refresh();
}
export function search() {
  if (rts.open) close(); // searching goes back to the list
  legacy.refresh();
}
export const fitList = () => fit(legacy.corners(visible()));
export function reset() {
  rts.types.clear();
  legacy.clearFilters();
}
export function setVisible(id, value) {
  value === 'show' ? rts.hidden.delete(id) : rts.hidden.add(id);
  legacy.push();
}

// ---- the card ----
export function open(id, move) {
  if (!legacy.get(id)) return;
  cancelForm();
  if (!send('open', { id })) return;
  legacy.tab();
  renderView();
  legacy.reveal();
  setHash(hashOf(id));
  if (move) fit(legacy.corners([legacy.get(id)]));
}
export function close() {
  cancelForm();
  send('close');
  renderView();
  setHash('');
}
export const toggle = (id) => (rts.open === id ? close() : open(id));

/** Runs a server write; a refusal is shown in the card. */
async function guarded(write) {
  try {
    await write();
  } catch (e) {
    legacy.error(e.message);
  }
}

const changeLayer = (route, layerId, op) =>
  guarded(async () => {
    await legacy.layerMembers(layerId, op, route.id);
    renderView();
  });

/** Saves a change of the look at once (the map is already showing it). */
async function setStyle(route, patch) {
  const old = Object.fromEntries(Object.keys(patch).map((k) => [k, route[k]]));
  Object.assign(route, patch);
  legacy.push();
  legacy.fillRanges();
  setTimeout(() => preview(route.id, null), 500);
  try {
    await legacy.save(body(route));
    legacy.error('');
    if ('twoway' in patch) renderView();
  } catch (e) {
    Object.assign(route, old);
    legacy.push();
    renderView();
    legacy.error(e.message);
  }
}

export function lookInput(input) {
  const route = current(),
    key = { rtColor: 'color', rtOp: 'opacity', rtWidth: 'width' }[input.id];
  if (!route || !key) return;
  preview(route.id, { [key]: key === 'color' ? input.value : +input.value });
  legacy.rangeText(input);
}

export async function lookChange(input) {
  const route = current();
  if (!route) return;
  if (input.name === 'rtSw' || input.id === 'rtColor') {
    await setStyle(route, { color: input.value });
    renderList();
  } else if (input.id === 'rtOp') setStyle(route, { opacity: +input.value });
  else if (input.id === 'rtWidth') setStyle(route, { width: +input.value });
  else if (input.id === 'rtLabel') setStyle(route, { label: input.checked });
}

const showPlace = (id) => {
  const place = legacy.place(id);
  if (place) focus(place);
};

const reverse = (route) =>
  guarded(async () => {
    await legacy.save(body(route, legacy.reversed(route)));
    await legacy.published.reload();
  });

async function remove(route) {
  if (!(await legacy.confirmDelete(route))) return;
  await guarded(async () => {
    await legacy.remove(route.id);
    send('remove');
    setHash('');
    await legacy.published.reload();
    await legacy.reloadLayers();
  });
}

export function cardClick(button) {
  const act = button.dataset.rtact,
    route = current();
  if (act === 'open') return open(button.dataset.sid, true);
  if (act === 'place') return showPlace(button.dataset.pid);
  if (!route) return;
  if (act === 'fit') fit(legacy.corners([route]));
  else if (act === 'addnote') legacy.addNote(route, button);
  else if (act === 'edit') send('edit') && openForm({ ...route });
  else if (act === 'editpath') startDraw({ mode: 'edit', id: route.id });
  else if (act === 'addversion') startDraw({ mode: 'version', id: route.id });
  else if (act === 'reverse') reverse(route);
  else if (act === 'delete') remove(route);
}

// ---- the form ----
/** f: a route being edited ({ id, ... }) or { id: null } for the line just drawn (the state's pending). */
function openForm(f) {
  fields = f;
  setForm(legacy.formModel(f, f.id ? null : rts.state.pending));
  legacy.tab();
  renderList();
}

async function save(button) {
  const f = rts.form;
  legacy.error('');
  try {
    const input = legacy.readForm();
    button.disabled = true;
    if (f.id) {
      await legacy.save(body(legacy.get(f.id), input));
      send('save', { id: f.id });
      setForm(null);
      await legacy.published.reload();
      return open(f.id);
    }
    const line = rts.state.pending,
      prev = f.prevId && legacy.get(f.prevId);
    if (prev && !prev.series) await legacy.save(body(prev, { series: f.series })); // the route we started from joins the series first
    await create(
      {
        ...legacy.defaults(input.type),
        ...input,
        ...(f.look || {}),
        ...(f.series ? { series: f.series } : {}),
        source: line.road ? 'osrm:driving' : '',
        stops: stopsOf(line.ids),
        geometry: { type: 'LineString', coordinates: line.coords },
      },
      prev && legacy.closePrevious() ? { prev, end: legacy.dayBefore(prev, input.date_from) } : null
    );
  } catch (e) {
    button.disabled = false;
    legacy.error(e.message);
  }
}

async function create(data, previous) {
  const { id } = await legacy.save(data);
  if (previous?.end) await legacy.save(body(previous.prev, { date_to: previous.end })); // ends the day before the new one
  send('save', { id });
  setForm(null);
  await legacy.published.reload();
  open(id, true);
}

export function cancelForm() {
  if (!rts.form) return;
  const back = rts.form.prevId;
  send('discard');
  setForm(null);
  renderView();
  if (back && legacy.get(back)) open(back);
}

/** Asks before a drawn line is thrown away (one question at a time). */
async function askDiscard(kind) {
  if (!send('ask')) return false;
  try {
    return await legacy.confirmDiscard(kind);
  } finally {
    send('answered');
  }
}

/** A line that was just drawn is only lost after a confirmation. */
async function discardForm() {
  const f = rts.form;
  if (asks('discard', rts.state) && !(await askDiscard(f?.prevId ? 'rt-discard-version' : 'discard-route'))) return;
  if (rts.form === f) cancelForm();
}

export function formClick(target) {
  const button = target.closest('[data-rtact]');
  if (!button) return;
  const act = button.dataset.rtact;
  if (act === 'addname') legacy.addName();
  else if (act === 'save') save(button);
  else if (act === 'cancel') discardForm();
  else if (act === 'place') showPlace(button.dataset.pid);
  else if (act === 'back') {
    const prevId = rts.form?.prevId;
    const { pending } = rts.state;
    send('back'); // not through cancelForm: it would go back to the card
    setForm(null);
    startDraw({ mode: prevId ? 'version' : 'new', id: prevId, pending });
  }
}

// ---- drawing: the start (A), the points the route passes, the destination (B) ----
/** Changes some fields of the drawing panel. */
function panel(patch) {
  setPanel((now) => ({ ...now, ...patch }));
  flush();
}

export async function road(a, b) {
  if (!rts.roads) return null;
  try {
    const points = await legacy.road(a, b);
    panel({ noRoad: false });
    return points;
  } catch (e) {
    panel({ noRoad: true }); // the routing service is down or finds no road
    return null;
  }
}

export const setRoads = (on) => {
  rts.roads = on;
};
export const undo = () => ctl.undo();

function drawChanged() {
  if (!rts.draw) return;
  const count = ctl.count();
  panel({ info: drawInfo(count, legacy.length(count, ctl)), short: !can('finish', rts.state, { count }), ...(count >= 2 ? { need: false } : {}) });
}

/** mode 'new': a fresh line (pending: a line that came back from the form; startPlace: a place to start from);
 *  'edit': the line of route `id`; 'version': that line as the start of a new version of the route. */
export function startDraw({ mode, id, pending, startPlace }) {
  cancelForm();
  if (rts.draw) ctl.remove();
  legacy.cancelShapeDraw();
  const line = legacy.startLine(id, startPlace, pending);
  ctl = drawLine({ kind: 'line', ...line, snap: true, locate: legacy.locate, labels: true, expand: road }, drawChanged);
  // the caller chose to draw on this line, so for the rules its path is there
  send({ new: 'draw', edit: 'redraw', version: 'newVersion' }[mode], { id, path: true });
  panel({ mode, roads: rts.roads, need: false, noRoad: false });
  drawChanged();
  renderView();
  legacy.push();
  if (line.coords.length) fit(line.coords.length > 1 ? line.coords : [line.coords[0], line.coords[0]]);
}

export async function finishDraw() {
  const d = rts.draw;
  await d.ctl.ready(); // a click that is still asking for its road
  if (d.ctl.count() < 2) return panel({ need: true });
  const coords = d.ctl.points(),
    ids = d.ctl.ids(),
    onRoad = d.ctl.flags().includes('road');
  d.ctl.remove();
  send('finish', { count: coords.length, pending: { coords, ids, road: onRoad } });
  if (d.mode !== 'edit') return openForm(d.mode === 'new' ? { id: null } : legacy.nextVersion(d.id));
  const route = legacy.get(d.id);
  let failed = '';
  try {
    await legacy.save(
      body(route, {
        geometry: { type: 'LineString', coordinates: coords },
        stops: stopsOf(ids),
        source: onRoad ? 'osrm:driving' : route.source || '',
      })
    );
  } catch (e) {
    failed = e.message;
  }
  await legacy.published.reload();
  open(d.id);
  if (failed) legacy.error(failed);
}

export async function cancelDraw() {
  const d = rts.draw;
  if (!d) return;
  if (asks('cancel', rts.state, { count: d.ctl.count() }) && !(await askDiscard('discard-route'))) return;
  if (rts.draw?.ctl !== d.ctl) return;
  d.ctl.remove();
  send('cancel');
  legacy.push();
  renderView();
  if (d.id) open(d.id);
}
