// Add borders: a result of the OpenStreetMap search, or the outlines of a GeoJSON file. And the river selection.
import { flush } from 'solid-js';
import { baseRivers, fitOutline, highlightRivers, previewOutline, selectBox } from '../../effects.borders.js';
import { legacy } from './legacy.js';
import { outlineName, outlines } from './logic/geojson.mjs';
import { osmNames, osmText } from './logic/osm.mjs';
import { addLabel, foundMessage, isBase, rectHint, selectionList } from './logic/select.mjs';
import { picked, setSearch, setSelect } from './store.js';

const publish = (status, rows = []) => {
  setSearch({ status, rows });
  flush();
};

export async function run(text) {
  const q = text.trim();
  legacy.keep(q);
  if (!q) return;
  publish({ kind: 'loading', text: 'Searching…' });
  try {
    const results = await legacy.geocode(q);
    if (!results.length)
      return publish({ kind: 'empty', text: 'Nothing with an outline found. Try another spelling, or draw it.' });
    publish(
      null,
      results.map((result) => {
        const type = legacy.typeOf(result);
        return { result, type, ...osmText(result.name, legacy.label(type)) };
      })
    );
  } catch (e) {
    publish({ kind: 'down', text: e.message, retry: () => run(legacy.query()) });
  }
}

export function show(result) {
  previewOutline(result.geometry);
  fitOutline(legacy.corners(result.geometry));
}

export async function add(result) {
  legacy.message('Adding…', true);
  try {
    const id = await legacy.create(result, osmNames(result, legacy.languages()));
    previewOutline(null);
    await legacy.added(id);
  } catch (e) {
    legacy.message(e.message);
  }
}

export async function importFile(file) {
  try {
    const found = outlines(JSON.parse(await file.text()));
    if (!found.length) return legacy.message('No areas or lines found in this file.');
    if (found.length > 100)
      return legacy.message('The file has ' + found.length + ' shapes; the limit is 100 at once. Split it.');
    if (!(await legacy.file.confirm(found.length, legacy.file.full().label))) return;
    const lang = legacy.file.nameLang();
    let n = 0,
      last = null;
    for (const f of found) {
      last = await legacy.file.create(lang, outlineName(f.properties, n + 1), f.geometry);
      legacy.message(`Imported ${++n} of ${found.length}…`, true);
    }
    await legacy.added(last);
  } catch (e) {
    legacy.message('Import failed: ' + e.message);
  }
}

// ---- "Select rivers" (T-057): by a rectangle on the map or by the name of an area ----
const tool = {
  open: false,
  rect: false, // Rectangle, else Area name
  box: false, // the rectangle tool of the map is on
  area: '', // the text of the area field
  areas: [], // its chips: made when the tool opens or closes, on typing and on a choice (Clear leaves them as they are)
  chosen: null, // the area whose chip stays marked (s101)
  inside: false, // only rivers fully inside
  message: '',
  all: false, // every selected river is listed
  adding: false, // the selected base-map rivers are being saved
};
export const selectOpen = () => tool.open;

/** Forgets the rivers that were deleted since they were selected. */
function prune() {
  for (const id of picked.ids) if (!(isBase(id) ? picked.base.has(id) : legacy.rivers.get(id))) picked.ids.delete(id);
  if (!picked.ids.size) picked.only = false;
}
/** The selected rivers by name: [{ id, name, base }]. */
export function selection() {
  prune();
  return [...picked.ids]
    .map((id) => ({ id, base: isBase(id), name: isBase(id) ? picked.base.get(id).name : legacy.rivers.name(id) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
/** Does the map show this river? Not when only the selected ones are asked for and it is not one. */
export const shows = (id) => !(picked.only && picked.ids.size) || picked.ids.has(id);

/** The selected rivers of the base map that are not saved under the same name yet. */
function toAdd() {
  const unsaved = legacy.rivers.unsaved();
  return [...picked.ids]
    .filter((id) => isBase(id) && unsaved(picked.base.get(id).name))
    .map((id) => picked.base.get(id));
}
export function renderSelect() {
  const rows = selection(),
    list = selectionList(rows, tool.all),
    n = toAdd().length;
  tool.all = list.all;
  setSelect({
    open: tool.open,
    rect: tool.rect,
    inside: tool.inside,
    hint: rectHint(tool.box),
    areas: tool.areas,
    message: tool.message,
    count: `${rows.length} selected`,
    only: picked.only,
    any: rows.length > 0,
    rows: list.rows,
    more: list.more,
    add: { label: addLabel(n, tool.adding), off: !n || tool.adding, hidden: !legacy.rivers.canEdit() },
  });
  flush();
}
function listAreas() {
  tool.areas = legacy.rivers.areas(tool.area).map((a) => ({ ...a, on: a.id === tool.chosen }));
}
function stopBox() {
  if (!tool.box) return;
  selectBox(false);
  tool.box = false;
}
function openSelect(on) {
  if (tool.open === on) return;
  tool.open = on;
  if (!on) stopBox();
}
export function toggleSelect(on = !tool.open) {
  if (on) legacy.rivers.closeViews();
  openSelect(on);
  if (on) tool.rect = true; // it opens on the rectangle (s101)
  listAreas();
  renderSelect();
  legacy.rivers.renderTab();
}
/** The fold was closed by its own header. */
export const folded = () => tool.open && toggleSelect(false);
/** A card opens or closes: the tool gives way to it. */
export function closeSelect() {
  openSelect(false);
  renderSelect();
}
/** The tab is left: the rectangle belongs to it. */
export function leaveSelect() {
  stopBox();
  tool.adding = false;
  closeSelect();
}
export function boxTool() {
  tool.box = !tool.box;
  selectBox(tool.box);
  tool.rect = true;
  renderSelect();
}
export function byArea() {
  stopBox();
  tool.rect = false;
  renderSelect();
}
export function typeArea(text) {
  tool.area = text;
  tool.chosen = null;
  listAreas();
  renderSelect();
}
export function setInside(inside) {
  tool.inside = inside;
  renderSelect();
}
export function toggleAll() {
  tool.all = !tool.all;
  renderSelect();
}
/** After the selection changed: the tool, the glow on the map, the rivers the map shows. */
function sync() {
  renderSelect();
  highlightRivers([...picked.ids].sort((a, b) => isBase(a) - isBase(b))); // your rivers first
  legacy.rivers.push();
}
/** Adds every river that touches `area` (a box or a geometry): yours, then those of the base map loaded in the view. */
function addTouching(area, what) {
  const mode = tool.inside ? 'inside' : 'cross',
    base = baseRivers(),
    own = legacy.rivers.touching(area, mode),
    others = legacy.rivers.touchingOf(base, area, mode),
    before = picked.ids.size;
  others.forEach((id) =>
    picked.base.set(
      id,
      base.find((b) => b.id === id)
    )
  );
  [...own, ...others].forEach((id) => picked.ids.add(id));
  tool.message = foundMessage(picked.ids.size - before, { ids: [...own, ...others], base: others.length }, what);
  sync();
}
export function boxSelected(bbox) {
  tool.box = false;
  addTouching(bbox);
}
export function boxCancelled() {
  tool.box = false;
  renderSelect();
}
export function chooseArea(id) {
  const area = legacy.rivers.get(id);
  if (!area) return;
  tool.chosen = id;
  listAreas();
  addTouching(area.geometry, legacy.rivers.name(id));
}
export function drop(id) {
  picked.ids.delete(id);
  sync();
}
export function openRow(id) {
  if (!isBase(id)) legacy.rivers.open(id);
}
export function clear() {
  picked.ids.clear();
  picked.base.clear();
  tool.message = '';
  tool.chosen = null;
  sync();
}
export function toggleOnly() {
  picked.only = !picked.only;
  sync();
}
export function zoom() {
  const corners = [...picked.ids].flatMap((id) =>
    legacy.rivers.corners(isBase(id) ? picked.base.get(id) : legacy.rivers.get(id), isBase(id))
  );
  if (corners.length) fitOutline(corners);
}
export function cancelSelect() {
  clear();
  toggleSelect(false);
}
/** Saves the selected base-map rivers as rivers of this map. */
export async function addSelected() {
  const rivers = toAdd();
  if (!rivers.length || tool.adding) return;
  tool.adding = true;
  renderSelect();
  let n = 0;
  try {
    for (const river of rivers) {
      await legacy.rivers.create(river);
      picked.ids.delete(river.id);
      n++;
    }
  } catch (e) {
    legacy.rivers.toast(`Added ${n} of ${rivers.length} rivers. ${e.message}`, 'error');
  }
  tool.adding = false;
  await legacy.rivers.reload();
  sync();
  if (n === rivers.length) {
    legacy.rivers.toast(`Added ${n} river${n === 1 ? '' : 's'}.`, 'ok');
    toggleSelect(false);
  }
}
