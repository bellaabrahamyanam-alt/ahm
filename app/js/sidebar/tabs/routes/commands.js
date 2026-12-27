// The commands of the Routes tab. The classic scripts read `rts`; the views read store.js.
import { flush } from 'solid-js';
import { drawLine, fit, fitWay, focus, highlight, preview, setHash, showWay } from '../../effects.routes.js';
import { start, step } from '../../logic/machine.mjs';
import { asks, can } from '../../logic/rules.mjs';
import { legacy } from './legacy.js';
import { takeSecondClick } from '../../view/dom/secondClick.js';
import { drawInfo } from './logic/draw.mjs';
import { findView } from './logic/finder.mjs';
import { routeKind } from './logic/kind.mjs';
import { placeFor, stopsOf } from './logic/route.mjs';
import { ends, found, setBusy, setEnds, setError, setFacts, setFinderOpen, setForm, setFound, setPanel, setPlaceNames, setProblem, setRows } from './store.js';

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
  get form() {
    return this.state.name === 'form' ? fields : null;
  },
  get draw() {
    return this.state.name === 'drawing' ? { mode: this.state.mode, id: this.state.id, ctl } : null;
  },
};

/** Moves the machine; false when the state or the rules refuse the event. */
function send(event, data = {}) {
  const next = step(rts.state, event, { canEdit: legacy.canEdit(), ...data });
  if (next === rts.state) return false;
  rts.state = next;
  return true;
}

let listed = null; // the names the place inputs offer now
export function keys() {
  const map = legacy.keys(rts);
  if (map !== listed) {
    listed = map;
    setPlaceNames([...map.keys()]);
    flush();
  }
  return map;
}
export const visible = () => legacy.visible(rts.types);
const current = () => rts.open && legacy.get(rts.open);
/** Asks the rule table about the open tab. */
const may = (rule, path) => can(rule, rts.state, { canEdit: legacy.canEdit(), path });
const body = (route, patch) => routeKind.toBody(route, legacy.body(route), patch);
const hashOf = (id) => `#${routeKind.hash}-${id}`;

// ---- the path finder ----
let searched = null; // [from id, to id] of the search on screen

const publish = (result) => {
  setFound(result);
  flush();
  showWay(result?.ways[result.pick]);
};
const searchWay = (pick) =>
  publish(findView(...searched, legacy.paths(...searched), pick, { ...legacy, dated: legacy.dated() }));
const fail_ = (text, field = null) => {
  setError({ text, field });
  flush();
};
/** The period, the routes or the language changed: the way may be another one. */
const runWay = () => searched && searchWay(found()?.pick ?? 0);

/** Drops the search result (the inputs stay). */
export function forget() {
  searched = null;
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

export function find(move = true) {
  const { from, to } = ends();
  fail_('');
  try {
    const a = placeIn(from, 'from', 'start'),
      b = placeIn(to, 'to', 'end');
    if (!a || !b) throw Object.assign(Error('Choose both places.'), { field: a ? 'to' : 'from' });
    if (a === b) throw Error('The start and the end are the same place.');
    searched = [a, b];
    searchWay(0);
    renderList();
    if (move && found()?.ways.length) fitWay(found().ways[found().pick]);
  } catch (e) {
    forget();
    fail_(e.message, e.field);
  }
}

/** The texts of the finder inputs live in the signal `ends`. */
function writeEnds(next) {
  setEnds(next);
  flush();
}
export const setEnd = (field, text) => writeEnds({ ...ends(), [field]: text });
export const swapEnds = () => writeEnds({ from: ends().to, to: ends().from });
/** Empties these inputs and drops the search result. */
export function clearEnds(...fields) {
  writeEnds({ ...ends(), ...Object.fromEntries(fields.map((field) => [field, ''])) });
  forget();
}

export function pickWay(pick) {
  if (!searched) return;
  searchWay(pick);
  fitWay(found().ways[found().pick]);
}

export const searchBox = (id, placeholder, label) => legacy.searchField(id, placeholder, label);
export const openRoute = (id) => open(id, true);
export function rowClick(id, detail) {
  if (detail > 1) return; // the second click of a double click
  const closed = rts.open !== id;
  toggle(id);
  if (closed && detail === 1) takeSecondClick(() => open(id, true));
}
export function toggled(open) {
  setFinderOpen(open);
  flush();
  renderList();
}
/** Leaves the open card or edit form; a drawing and the form of a new line stay. */
function leaveCard() {
  if (!rts.open) return;
  if (send('discard')) setForm(null); // an open edit form goes back to its card first
  send('close');
}
/** The place card asks for a path from its place (window.rtFindFrom). */
export function findFrom(placeId) {
  leaveCard();
  legacy.tab();
  const from = [...keys()].find(([, id]) => id === placeId)?.[0] ?? '';
  setFinderOpen(true);
  setEnd('from', from);
  renderList();
  legacy.focusFinderEnd();
}

// ---- the list ----
export function renderList() {
  const shown = visible(),
    all = legacy.all(),
    card = current(),
    rows = card && !shown.includes(card) ? [card, ...shown] : shown,
    loaded = legacy.loaded();
  keys();
  if (!rts.form) setProblem(''); // the card is made anew
  setRows(loaded ? rows.map((r) => legacy.row(r, r === card, rts.hidden, changeLayer, may)) : []);
  flush(); // the rows first: switching the view in the same flush moves a scrolled panel to the top
  setFacts({
    state: rts.state,
    canEdit: legacy.canEdit(),
    loaded,
    loadError: rts.loadError,
    card: !!card,
    total: all.length,
    count: shown.length,
    chips: legacy.chips(all, rts.types),
  });
  flush();
  if (card) legacy.fillRanges();
  else runWay();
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

/** The error line of the open card or form; without one the message goes to a toast. */
function say(message = '') {
  if (rts.form || current()) {
    setProblem(message);
    flush();
  } else if (message) legacy.toast(message);
}

/** Runs a server write; a refusal is shown in the card. */
async function guarded(write) {
  try {
    await write();
  } catch (e) {
    say(e.message);
  }
}

const changeLayer = (route, layerId, op) =>
  may('edit') &&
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
    say();
    if ('twoway' in patch) renderView();
  } catch (e) {
    Object.assign(route, old);
    legacy.push();
    renderView();
    say(e.message);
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
  if (!route || !may('edit')) return;
  if (input.name === 'rtSw' || input.id === 'rtColor') {
    await setStyle(route, { color: input.value });
    renderList();
  } else if (input.id === 'rtOp') setStyle(route, { opacity: +input.value });
  else if (input.id === 'rtWidth') setStyle(route, { width: +input.value });
  else if (input.id === 'rtLabel') setStyle(route, { label: input.checked });
}

export const showPlace = (id) => {
  const place = legacy.place(id);
  if (place) focus(place);
};
export const addName = () => legacy.addName();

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

const TOOL = {
  fit: (route) => fit(legacy.corners([route])),
  addnote: (route, button) => legacy.addNote(route, button),
  edit: (route) => send('edit') && openForm({ ...route }),
  editpath: (route) => startDraw({ mode: 'edit', id: route.id }),
  addversion: (route) => startDraw({ mode: 'version', id: route.id }),
  reverse,
  delete: remove,
};

/** A button of the open card. */
export function cardTool(act, button) {
  const route = current(),
    rule = act === 'addnote' ? 'note' : routeKind.buttons[act][2];
  if (!route || (rule && !may(rule, legacy.path(route)))) return;
  TOOL[act](route, button);
}

// ---- the form ----
/** f: a route being edited ({ id, ... }) or { id: null } for the line just drawn (the state's pending). */
function openForm(f) {
  fields = f;
  setProblem('');
  setBusy(false);
  setForm({ ...legacy.formModel(f, f.id ? null : rts.state.pending), back: may('back') });
  legacy.tab();
  renderList();
}

function saving(on) {
  setBusy(on);
  flush();
}

export async function saveRoute() {
  const f = rts.form;
  say();
  try {
    const input = legacy.readForm();
    saving(true);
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
    saving(false);
    say(e.message);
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
export async function discardForm() {
  const f = rts.form;
  if (asks('discard', rts.state) && !(await askDiscard(f?.prevId ? 'rt-discard-version' : 'discard-route'))) return;
  if (rts.form === f) cancelForm();
}

/** From the form of a new line back to the drawing of it. */
export function backToMap() {
  const prevId = rts.form?.prevId;
  const { pending } = rts.state;
  if (!send('back')) return; // not through cancelForm: it would go back to the card
  setForm(null);
  startDraw({ mode: prevId ? 'version' : 'new', id: prevId, pending });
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
  panel({ roads: on }); // the checkbox is made anew with the drawing view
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
  const event = { new: 'draw', edit: 'redraw', version: 'newVersion' }[mode],
    facts = { canEdit: legacy.canEdit(), path: true }; // the caller chose to draw on this line, so for the rules its path is there
  if (!can(event, rts.state, facts)) return;
  cancelForm();
  if (rts.draw) ctl.remove();
  legacy.cancelShapeDraw();
  const line = legacy.startLine(id, startPlace, pending);
  ctl = drawLine({ kind: 'line', ...line, snap: true, locate: legacy.locate, labels: true, expand: road }, drawChanged);
  send(event, { id, ...facts });
  panel({ mode, roads: rts.roads, need: false, noRoad: false });
  drawChanged();
  renderView();
  legacy.push();
  if (line.coords.length) fit(line.coords.length > 1 ? line.coords : [line.coords[0], line.coords[0]]);
}

export async function finishDraw() {
  const d = rts.draw;
  await d.ctl.ready(); // a click that is still asking for its road
  if (!can('finish', rts.state, { count: d.ctl.count() })) return panel({ need: true });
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
  if (failed) say(failed);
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
