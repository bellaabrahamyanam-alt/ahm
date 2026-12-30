// The commands of the Layers tab: they move the machine (docs/15) and write the layer state that the core rules read.
import { flush } from 'solid-js';
import { announce, fit as fitMap } from '../../effects.layers.js';
import { start, step } from '../../logic/machine.mjs';
import { legacy } from './legacy.js';
import { setMode, toggleFilter } from './logic/filters.mjs';
import { ensureColour, pickOwn, pickSwatch, startColour } from './logic/colour.mjs';
import { changes, startPick as pickStart, stopPick as pickStop, toggleStaged } from './logic/members.mjs';
import { category, colour, descriptions, expanded, form, setCategory, setColour, setDescriptions, setExpanded, setForm, setFormError, setPickQuery, setProblem, setState, setUseColor, setVersion, useColor } from './store.js';

let layerTab = start; // the signal `state` follows it

function layerEvent(event, data = {}) {
  const next = step(layerTab, event, { canEdit: legacy.canEdit(), ...data });
  if (next === layerTab) return false;
  layerTab = next;
  setState(next);
  return true;
}

/** The data, the filters or the language changed: the views read them again. */
export function changed() {
  const layerState = legacy.lyState();
  if (layerTab.id && !legacy.get(layerTab.id)) backToList();
  else if (layerTab.name === 'drawing' && !layerState.editing) layerEvent('cancel');
  if (category() && !legacy.categories().some((c) => c.id === category())) setCategory('');
  setProblem('');
  setVersion((v) => v + 1);
  flush();
}
/** The open layer was deleted: back to the list. */
function backToList() {
  layerTab = start;
  setState(start);
  setForm(null);
}

// ---- the filters ----
function applyToState(change) {
  change(legacy.lyState());
  announce();
  changed();
  legacy.update();
}
export const setFilter = (id, mode) => applyToState((s) => setMode(s, id, mode));
export const unfilter = (kind, id) => applyToState((s) => toggleFilter(s, kind, id));

// ---- open and close ----
export function open(id) {
  if (!legacy.get(id)) return;
  stopPick();
  closeForm();
  layerEvent('open', { id });
  Object.assign(legacy.lyState(), { open: id, noteAll: false });
  legacy.tab();
  changed();
  legacy.showList();
  legacy.setHash('#layer-' + id);
}
export function close() {
  stopPick();
  closeForm();
  layerEvent('close');
  Object.assign(legacy.lyState(), { open: null, noteAll: false });
  changed();
  legacy.setHash('');
}
export const toggle = (id) => (legacy.lyState().open === id ? close() : open(id));

export function toggleMore(id) {
  setExpanded((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  flush();
}

// ---- choosing places and borders ----
export function startPick() {
  const layer = legacy.get(legacy.lyState().open);
  if (!layer || !layerEvent('redraw', { id: layer.id, path: true })) return;
  setPickQuery('');
  applyToState((s) => pickStart(s, layer));
}
export function stopPick(event = 'cancel') {
  if (!legacy.lyState().editing) return;
  layerEvent(event, { outline: true });
  applyToState(pickStop);
}
export const toggleMember = (id) => applyToState((s) => toggleStaged(s, id));

/** The line under the list of the pick view, or in the open card. */
function showProblem(message) {
  setProblem(message);
  flush();
}
/** Sends a change of the layers and loads them again; a refusal is shown. */
async function sendAndReload(body) {
  try {
    if (body) await legacy.post(legacy.urls().layerSave, body);
    await legacy.published.reload();
  } catch (e) {
    showProblem(e.message);
  }
}

export async function savePlaces() {
  const layer = legacy.get(legacy.lyState().editing),
    { add, remove } = changes(layer, legacy.lyState().staged);
  try {
    if (add.length || remove.length) await legacy.post(legacy.urls().layerSave, { layer_members: { id: layer.id, add, remove } });
    stopPick('finish');
    await legacy.published.reload();
  } catch (e) {
    showProblem(e.message);
  }
}
export const leave = (id, member) => sendAndReload({ layer_members: { id, remove: [member] } });

export async function remove(id) {
  if (!(await legacy.confirmDelete(legacy.name(legacy.get(id))))) return;
  try {
    await legacy.post(legacy.urls().layerDelete, { id });
    close();
    await legacy.published.reload();
  } catch (e) {
    showProblem(e.message);
  }
}
export const fit = (id) => fitMap(legacy.corners(id));
export const retry = () => legacy.published.reload().catch(legacy.published.fail);

// ---- the form ----
/** layer: the layer to change, or null for a new one. */
export function openForm(layer) {
  if (!layerEvent('form', { id: legacy.lyState().open, mode: layer ? 'edit' : 'new' })) return;
  const model = legacy.formModel(layer);
  setDescriptions(model.descriptions);
  setFormError('');
  setUseColor(model.useColor);
  setColour(startColour(model.swatches, model.stored));
  setForm(model);
  changed();
  legacy.toTop();
  legacy.focusName();
}
export function closeForm() {
  if (layerTab.name !== 'form') return;
  layerEvent('discard');
  setForm(null);
  changed();
}
export function formError(message) {
  setFormError(message);
  flush();
}
export function useAColor(on) {
  if (on) setColour(ensureColour(colour(), form().swatches));
  setUseColor(on);
  flush();
}
/** A swatch or an own colour was chosen: the layer has a colour. */
function choose(next) {
  setColour(next);
  setUseColor(true);
  flush();
}
export const chooseSwatch = (swatch) => choose(pickSwatch(colour(), swatch));
export const chooseOwn = (hex) => choose(pickOwn(colour(), hex));
export function addDescription() {
  setDescriptions([...descriptions(), legacy.descriptionRow()]);
  flush();
}
export function removeDescription(row) {
  setDescriptions(descriptions().filter((r) => r !== row));
  flush();
}

// ---- the classic controls of a card, and the other tabs ----
export const drawNotes = (host, id) => legacy.drawNotes(host, legacy.get(id));
export const addNote = (id, button) => legacy.addNote(legacy.get(id), button);
export const editLayer = (id) => openForm(legacy.get(id));
export const showPlace = (id) => legacy.showPlace(id);
export const showShape = (id) => legacy.showShape(id);

export async function saveForm() {
  try {
    const layer = legacy.readForm({ ...form(), useColor: useColor(), colour: colour() }, descriptions());
    formError('');
    const j = await legacy.post(legacy.urls().layerSave, { layer });
    closeForm();
    await legacy.published.reload();
    open(j.id);
  } catch (e) {
    formError(e.message);
  }
}
