// The commands of the Explore tab: the search and the filters, the open place and its card, the place form, other places.
import { flush } from 'solid-js';
import * as fx from '../../effects.explore.js';
import { start, step } from '../../logic/machine.mjs';
import { legacy } from './legacy.js';
import { nextSize, toggleAll } from './logic/card.mjs';
import { removeFilter } from './logic/filters.mjs';
import { features, nextSort } from './logic/list.mjs';
import { pointActions, pointHint } from './logic/menu.mjs';
import { withDate } from './logic/period.mjs';
import { cardView } from './model.js';
import { form, setCard, setClosing, setFitted, setForm, setFormError, setGeo, setListed, setMode, setMountain, setNoteEditing, setPanelOpen, setPeriod, setSort, setState, setVersion, sort } from './store.js';

let current = start; // the signal `state` follows it
let request = 0; // the last card asked for: an older one that arrives late is dropped
let opened = null; // { place, data }: what the card is drawn from
let wanted = 'inline'; // the size of the next card drawn
let drawn = 'inline'; // the size of the card on screen
let shownId = null; // the place whose notes are folded or open
let openNotes = new Set();
let cardNode = null;
let formNode = null;
let formType = null; // 'new' | 'edit' while the place form is up
let folding = false;
let pickBusy = false; // the new place keeps its grey pin until its form closes
let others = []; // the last places found elsewhere

function send(event, data = {}) {
  const next = step(current, event, { canEdit: legacy.canEdit(), ...data });
  if (next === current) return false;
  current = next;
  setState(next);
  return true;
}
const redrawViews = () => {
  setVersion((v) => v + 1);
  flush();
};

// ---- the list ----
/** The data, a filter or the query changed: search again, then the map and the borders follow. */
export function update() {
  if (!legacy.places()) return;
  const found = legacy.run();
  setListed({ found, query: legacy.query().trim(), total: legacy.places().length });
  redrawViews();
  chrome();
  fx.draw(
    features(
      found.map((x) => x.p),
      { name: legacy.label, typeName: (p) => legacy.typeName(p.type), dates: legacy.when, halo: (p) => legacy.halo(p.id), look: legacy.look }
    )
  );
  legacy.bordersFollow();
}
export function setData(found, notes) {
  legacy.setData(found, notes);
  legacy.typeList();
  redrawViews();
}
/** The types or the languages were changed in More. */
export function typesChanged() {
  legacy.typeList();
  redrawViews();
}
export const changed = redrawViews;

/** Where the card is, and what that does to the panel around it; the open row stays in view. */
function chrome() {
  const full = !!formType || (current.name === 'card' && drawn === 'full');
  legacy.chrome({ docked: full || (current.name === 'card' && drawn === 'dock'), full, editing: !!formType });
  const place = legacy.current();
  if (!place || current.name === 'list') return;
  fit();
  legacy.reveal(place.id);
}

// ---- the filters ----
export function toggleIn(which, id) {
  const set = legacy.filters()[which];
  set.has(id) ? set.delete(id) : set.add(id);
  update();
}
export function reset() {
  legacy.clearSearch();
  clearPeriod();
  const sets = legacy.filters();
  [sets.types, sets.certainty, sets.sources].forEach((set) => set.clear());
  legacy.clearLayerFilters();
  setGeo(null);
  update();
}
export function clearChip(key) {
  if (!key) return;
  const rest = removeFilter(legacy.filters(), key);
  if (rest === 'all') return reset();
  if (rest === 'time') return legacy.stopMoment();
  if (rest === 'lang') legacy.setLang('');
  if (rest === 'period') clearPeriod();
  update();
}
/** The language chips are a classic control: it is made again when the languages or the chosen one change. */
export function drawLangFilter(host, items, lang) {
  const open = !!host.querySelector('.ahm-more')?.open,
    node = legacy.langFilter(items, lang, legacy.setLang);
  host.replaceChildren(node);
  node.querySelector('.ahm-more').open = open;
}
/** A date (null = no limit) into one end of the Period: the footer and Reset. */
export function setPeriodEnd(which, date) {
  setPeriod((p) => withDate(p, which, date));
  flush();
}
export function clearPeriod() {
  setPeriodEnd('from', null);
  setPeriodEnd('to', null);
}
export function setPeriodFormat(fmt) {
  setPeriod((p) => ({ ...p, fmt }));
  flush();
}
export function cycleSort() {
  setSort(nextSort(sort()));
  flush();
  update();
}
export function togglePanel() {
  setPanelOpen((open) => !open);
  flush();
}
export const fitResults = () => fx.fit(legacy.run().map(({ p }) => [p.lon, p.lat]));

// ---- the search field ----
export function queryInput() {
  const query = legacy.query();
  if (!query) setGeo(null);
  update();
  // searching is navigation too: go back to the results (and to the Explore tab)
  if (legacy.current() && formType !== 'edit') closeDetail();
  if (legacy.tabName() !== 'explore' && query) legacy.showTab('explore');
}
/** Enter looks for other places (OpenStreetMap; typing never does: public-server policy), Escape clears. */
export function queryKey(key) {
  if (key === 'Enter') searchElsewhere();
  if (key !== 'Escape') return;
  legacy.clearQuery();
  setGeo(null);
  update();
}
function searchElsewhere() {
  const query = legacy.query().trim();
  if (query.length < 3) return;
  const show = (geo) => {
    setGeo(geo);
    flush();
  };
  show({ state: 'busy' });
  legacy
    .geocode(query)
    .then((found) => {
      others = found;
      if (!found.length) return show({ state: 'none' });
      const rows = found.map((r, index) => {
        const [name, ...rest] = r.name.split(',');
        return { index, name: name.trim(), sub: rest.join(',').trim() };
      });
      show({ state: 'rows', rows });
    })
    .catch(() => show({ state: 'error' }));
}
export function pickOther(index) {
  const found = others[index];
  fx.flyTo(found);
  pickPoint({ lon: found.lon, lat: found.lat, name: found.name.split(',')[0] });
}

// ---- a clicked point of the map ----
export function pickPoint(point) {
  const can = legacy.canEdit(),
    border = point.shapes?.length ? legacy.borderName(point.shapes[0].id) : '';
  // first the menu: it closes the previous one, which clears the old pin
  fx.showMenu(point, pointActions(can, border), point.name || 'Selected point', pointHint(can, legacy.loggedIn()));
  legacy.setPick(point);
  fx.pin(point);
}
export function menuAction(action) {
  const point = legacy.picked();
  if (!point) return;
  if (action === 'border') {
    fx.hideMenu();
    return legacy.openBorder(point.shapes[0].id);
  }
  if (action === 'add') newPlace(point);
  else legacy.directions(action, point);
}
function dropPick() {
  pickBusy = false;
  legacy.setPick(null);
  fx.pin(null);
}
export function menuClosed() {
  if (!pickBusy) dropPick();
}
export const dialogClosed = dropPick;

// ---- the open place and its card ----
/** Opens place `id` as the inline card (or in the given size); the notes are loaded first, so the card appears whole. */
export async function show(id, size) {
  const place = legacy.place(id);
  if (!place) return;
  if (legacy.choosing()) return legacy.chooseMember(id); // choosing places for a layer
  if (legacy.tabName() !== 'explore') legacy.showTab('explore'); // the list lives in the Explore tab
  leaveForm();
  fx.hideMenu(); // a chosen place replaces the point menu and its pin
  const lang = legacy.lang(),
    scope = legacy.scope(id),
    all = legacy.notesOf(id).filter((n) => !lang || n.lang === lang),
    notes = legacy.sortNotes(all.filter((n) => legacy.noteVisible(n, scope))),
    mine = ++request;
  if (legacy.current()?.id !== id) wanted = 'inline'; // another place starts as the inline card
  if (size) wanted = size;
  legacy.setCurrent(place);
  fx.select(place.id);
  const bodies = await Promise.all(notes.map(legacy.noteBody));
  if (mine !== request) return; // another place was chosen while the notes were loading
  legacy.setNoteTexts(Object.fromEntries(notes.map((n, i) => [n.id, bodies[i]])));
  const fresh = shownId !== id;
  if (fresh) openNotes.clear(); // another place: its notes start folded
  shownId = id;
  opened = { place, data: { notes, all, scope } };
  send('open', { id });
  redraw(fresh);
  legacy.setHash('#place-' + id);
}
/** Draws the card again from the loaded notes (a change of size needs no new load). */
function redraw(fresh = false) {
  if (!opened) return;
  const top = legacy.cardScroll();
  drawn = wanted;
  folding = false;
  cardNode = null;
  setMode(drawn);
  setClosing(false);
  setNoteEditing(false);
  setFitted({ longs: 0, folded: 0 });
  setCard(cardView(opened.place, opened.data, drawn, fresh && drawn === 'inline' && legacy.animates()));
  update(); // the list draws the row of the open place as the card, or as a plain row
  legacy.setCardScroll(top);
}
export function closeDetail() {
  request++;
  leaveForm();
  legacy.setCurrent(null);
  wanted = drawn = 'inline';
  opened = cardNode = null;
  folding = false;
  send('close');
  setCard(null);
  setMode(drawn);
  fx.select(null);
  update(); // folds the details and removes the highlight of the row
  legacy.setHash('');
}
export function rowClick(id) {
  if (legacy.current()?.id === id && formType !== 'edit') closeDetail(); // a second click on the open place folds it
  else show(id);
}
/** A double click on a place (map or list): open it if it is not open yet, then move the map to it. */
export function rowDblclick(id) {
  if (legacy.choosing() || !legacy.place(id)) return;
  if (legacy.current()?.id !== id) show(id);
  fx.focus(id);
}
/** A second click on the header of the open place folds the card (height animation), then closes it. */
function fold() {
  if (!cardNode || !legacy.animates()) return closeDetail();
  if (folding) return;
  folding = true;
  setClosing(true);
  flush();
  const mine = request;
  setTimeout(() => mine === request && foldEnded(), 320);
}
export function foldEnded() {
  if (folding) closeDetail();
}
function resize(size) {
  leaveForm();
  wanted = size;
  redraw();
  legacy.keepMax(size === 'full');
}
export function mountCard(node) {
  cardNode = node;
}
/** Only a long note is clamped and offers "Show more"; the card asks again when its notes or its width change. */
export function fit() {
  if (!cardNode?.isConnected) return;
  setFitted(legacy.fitNotes(cardNode, openNotes));
  flush();
}
// the list is also drawn while Solid renders the card, where a flush does nothing: fit just after, before the paint
export const drawNotes = (host, items) => legacy.drawNotes(host, items, () => queueMicrotask(fit));

const note = (id) => legacy.notes().find((n) => n.id === id);
/** The note form opens in place of the notes list inside the card: nothing else on the panel moves. */
export function openNoteForm(edited = null) {
  if (!opened || !cardNode) return;
  const { place } = opened;
  setNoteEditing(true);
  flush();
  legacy.openNoteForm(
    cardNode,
    edited,
    place,
    async (body, layerIds) => {
      body.layers = layerIds;
      await saveAndShow({ place_id: place.id, note: body });
    },
    () => show(place.id)
  );
}
/** The server has no place-note delete yet, so a "yes" only says so. */
async function deleteNote(gone, row) {
  if (!gone || !row || !legacy.hasDialogs()) return;
  if (await legacy.askDeleteNote(row, gone)) legacy.toast('Deleting a place note is not supported by the server yet.');
}
export async function changeLayer(layerId, op) {
  const { id } = opened.place;
  try {
    await legacy.changeLayer(layerId, op, id);
    show(id);
  } catch (e) {
    legacy.toast(e.message);
  }
}
export function openLayer(id) {
  closeDetail();
  legacy.openLayer(id);
}

const point = () => {
  const { place } = opened;
  return { lon: place.lon, lat: place.lat, name: legacy.label(place) };
};
const ACTS = {
  noteall: (button, event) => {
    event.preventDefault();
    legacy.showAllNotes();
    show(opened.place.id);
  },
  head: () => drawn === 'inline' && formType !== 'edit' && fold(),
  size: () => resize(nextSize(drawn)),
  close: () => closeDetail(),
  edit: () => {
    const { place } = opened;
    resize('dock');
    editPlace(place);
  },
  from: () => legacy.directions('from', point()),
  to: () => legacy.directions('to', point()),
  locate: () => fx.focus(opened.place.id),
  addnote: () => openNoteForm(),
  editnote: (button) => openNoteForm(note(button.dataset.id)),
  delnote: (button) => deleteNote(note(button.dataset.id), button.closest('[data-note]')),
  openroute: (button) => legacy.openRoute(button.dataset.rid),
  startroute: () => legacy.startRoute(opened.place.id),
  findpath: () => legacy.findRoute(opened.place.id),
  more: (button) => {
    const id = button.closest('.ex-note').dataset.nid;
    openNotes.has(id) ? openNotes.delete(id) : openNotes.add(id);
    fit();
  },
  expandall: () => {
    openNotes = toggleAll(openNotes, legacy.noteIds(cardNode));
    fit();
  },
};
/** A button of the card, named by its data-ex. */
export function cardAct(button, event) {
  if (opened) ACTS[button.dataset.ex]?.(button, event);
}

// ---- the place form ----
function openForm(type, id, values, options) {
  if (!send('form', { id, mode: type })) return false;
  formType = type;
  setMountain(values.type === 'mountain');
  setFormError('');
  const model = legacy.formModel(values, options);
  setForm({ type, id, model });
  return true;
}
/** The type of the form decides: a height instead of dates. */
export function typePicked(code) {
  setMountain(code === 'mountain');
  flush();
}
/** Takes the form away, with its pins. */
function leaveForm() {
  if (!formType) return;
  fx.dropPin();
  if (formType === 'new') dropPick();
  formType = formNode = null;
  send('discard');
  setForm(null);
  flush();
}
export function mountForm(node) {
  formNode = node;
}
/** Edits a place in the sidebar: drag the pin (or type the coordinates). The form replaces the body of the open card. */
export function editPlace(place) {
  leaveForm();
  legacy.setCurrent(place);
  fx.select(place.id);
  wanted = 'full'; // the form takes the whole panel, whatever size the card was
  if (!openForm('edit', place.id, place, {})) return;
  if (opened?.place.id === place.id) redraw();
  else {
    opened = cardNode = null;
    setCard(null);
    redrawViews();
    chrome();
  }
  fx.editPin(place, (at) => legacy.setPosition(formNode, at));
}
/** Typing coordinates moves the pin. */
export function positionTyped() {
  if (formType !== 'edit') return;
  const [lon, lat] = legacy.position(formNode);
  if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) fx.movePin(lon, lat);
}
const blank = (at) => ({
  lat: at.lat.toFixed(6),
  lon: at.lon.toFixed(6),
  type: 'settlement',
  date_from: null,
  date_to: null,
  height_m: null,
  names: [{ lang: legacy.lang() || 'en', name: at.name || '' }],
});
/** A new place: the form fills the panel; the grey pin stays on the map until it closes. */
export function newPlace(at) {
  closeDetail();
  wanted = 'full';
  if (!openForm('new', null, blank(at), { pin: true, layers: true })) return;
  pickBusy = true;
  legacy.setPick(at);
  fx.pin(at);
  redrawViews();
  chrome();
}
export const focusNewName = () => legacy.focusLastName(formNode);
export const addSource = () => legacy.addSource(formNode);
export function cancelForm() {
  if (formType === 'new') return closeDetail();
  wanted = 'inline';
  show(legacy.current().id);
}

/** Sends one change to the server, reloads the data and shows the place. */
async function saveAndShow(body) {
  const r = await fetch(legacy.url().save, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const saved = await r.json().catch(() => ({}));
  if (!r.ok) throw Error('Save failed: ' + (saved.error || 'HTTP ' + r.status));
  setData(...(await legacy.reload()));
  await legacy.reloadLayers(); // layers changed too (a new place may have joined some)
  show(saved.id);
}
function showError(message) {
  setFormError(message);
  flush();
}
export async function saveForm() {
  const type = formType,
    root = formNode;
  showError('');
  try {
    const value = legacy.readForm(root);
    const layerIds = type === 'new' ? legacy.ticked(root, '[data-lylist]') : [];
    showError('Saving…');
    if (type === 'edit') await saveAndShow({ place_update: { id: form().id, ...value } });
    else await saveAndShow({ place: value, ...(layerIds.length ? { layer_ids: layerIds } : {}) });
  } catch (e) {
    showError(e.invalid ? '' : e.message); // field problems are shown under their fields
  }
}

// ---- the old new-place dialog: tests open it ----
export function openDialog(at, mount) {
  legacy.openDialog(at, (host) => {
    formNode = host;
    setMountain(false);
    mount(host, legacy.formModel(blank(at), { pin: true }));
  });
}
export const saveDialog = () =>
  legacy.saveDialog(async (body) => {
    await saveAndShow(body);
    dropPick();
  });
