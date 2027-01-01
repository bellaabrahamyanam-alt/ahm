// The state of the Borders and Rivers tab (one code, two tabs): the machine's value per tab, open and close, the tab switch and the
// server helpers. Uses the classic scripts; bridge.js publishes it and classic code calls it as window.name?.().
import { fitOutline, highlightShape, onMap, previewLook, previewOutline } from '../../effects.borders.js';
import { notifySet } from '../../logic/notifySet.mjs';
import { newUuid } from '../../logic/uuid.mjs';
import { mapClick, setData } from './legacy.js';

const SH_LIST = { name: 'list', id: null };
// What one tab holds for itself, so that it finds it again after the other tab was shown.
const shTabState = () => ({
  state: SH_LIST, // what the tab is doing: one value of the machine (docs/15), moved only by shSend()
  record: null, // the fields of the open form: { id | null, kind, geometry, source }
  formNode: null, // a form inside its row
  full: null, // a form as a full view
  q: '',
  types: notifySet(() => window.shStateChanged?.()), // the type filter
});
const sh = {
  tool: null, // the drawing tool while it is on: { mode, kind, id, version, part, ctl }
  get open() { // the shape whose card is open (the add panel and an edit form keep it)
    const { name, mode, id } = this.state;
    return name === 'card' || name === 'adding' || (name === 'form' && mode === 'edit') ? id : null;
  },
  get form() {
    return this.state.name === 'form' ? this.record : null;
  },
  get draw() {
    return this.state.name === 'drawing' ? this.tool : null;
  },
  set draw(tool) { // only the browser tests set it, to ask shRiverLeg for a section without the map
    this.tool = tool;
    this.state = tool ? { name: 'drawing', id: null, mode: tool.mode } : SH_LIST;
  },
  get adding() {
    return this.state.name === 'adding';
  },
  mode: 'borders', // the tab the list and the card serve: 'borders' (areas and lines) or 'rivers' (rivers), same code, two tabs
  modes: { borders: shTabState(), rivers: shTabState() },
  get types() {
    return this.modes[this.mode].types;
  },
  hidden: new Set(), // shapes the person switched off in the list (this session only)
  geoQ: '',
  get loaded() { // the data has arrived (until then the list shows a loading skeleton); ui.js says so, maybe before this bundle runs
    return shapesLoaded;
  },
  set loaded(value) {
    shapesLoaded = value;
  },
  river: { on: false, seen: false, q: '', lines: [], clicks: [], res: [], status: '', shown: new Set(), part: false, bad: null, msg: '', from: '' }, // rivers: the river lines found by name (only used for drawing and looking, never saved) and the clicks they were used for
};
// sh.state and the form fields are those of the tab that is shown
for (const key of ['state', 'record', 'formNode', 'full'])
  Object.defineProperty(sh, key, { get: () => sh.modes[sh.mode][key], set: (value) => (sh.modes[sh.mode][key] = value) });
const shCan = () => AHM_CONFIG.canEdit;
/** One transition; false when the state has no such event or the rules refuse it (window.shMachine is in dist/ui.js). */
function shSend(event, data) {
  const was = sh.state;
  sh.state = window.shMachine?.step(was, event, { canEdit: shCan(), lookOnly: window.shTabs?.[sh.mode].lookOnly, ...data }) ?? was;
  // a question that opens or closes over the tab (`asking`) does not redraw it: an open note editor or field stays
  if (['name', 'id', 'mode'].some((key) => sh.state[key] !== was[key])) window.shStateChanged?.();
  return sh.state !== was;
}
const shLeaveAdding = () => sh.adding && shSend('close');
const shBox = (s) => s._box || (s._box = geomBBox(s.geometry));
const shUrl = () => AHM_CONFIG.url;

// ---- the two tabs of this module: Borders and Rivers (the card, the form, the notes and the drawing tool are shared) ----
/** Called by tab(): the Borders and the Rivers tab show the same panel with their own list, filters, types and add panel. */
function shSetMode(m) {
  if (m === sh.mode) return;
  if (sh.draw) window.shCancelDraw?.(); // a drawing belongs to its tab: leaving the tab cancels it
  sh.modes[sh.mode].q = $('#shQ').value;
  window.rvSelect?.leave(); // the rectangle belongs to the Rivers tab
  if (sh.form && sh.full) window.shView?.(null); // the other tab does not show this tab's form
  sh.mode = m;
  $('#rvSel').hidden = m !== 'rivers';
  window.rvMode?.(m); // river.screen.js
  if (sh.form) sh.full && window.shView?.(sh.full);
  else {
    const open = sh.open; // the open card stays; adding and a closed card do not
    sh.state = SH_LIST;
    if (open && shapeById(open)) shSend('open', { id: open });
  }
  if (m === 'rivers' && !sh.river.seen) (sh.river.on = true), (sh.river.seen = true); // the first time, the Rivers tab follows a river by default; after that the choice is kept
  $('#shQ').value = sh.modes[m].q;
  window.shTexts?.();
  searchFieldSync();
  window.shRenderList?.();
  window.shRenderAdd?.();
}
// ---- data ----
const SH_GROUP = { borders: 'border', rivers: 'river' };
/** The shapes of one tab (borders or rivers) that pass its search, type filter and the period. */
const shVisibleOf = (m) =>
  shapesRun({ q: m === sh.mode && $('#shQ') ? $('#shQ').value : sh.modes[m].q, lang: $('#lang').value, types: sh.modes[m].types, period: periodBounds(), group: SH_GROUP[m] });
const shVisible = () => shVisibleOf(sh.mode);
const shTypeList = () => (sh.mode === 'rivers' ? RIVER_TYPE_LIST : BORDER_TYPES);
const shOnTab = () => curTab === (sh.mode === 'rivers' ? 'rivers' : 'shapes');
const shWord = () => (sh.mode === 'rivers' ? 'rivers' : 'borders');
async function shReload() {
  setData(await loadShapes());
  sh.loaded = true;
  shRefresh();
  shRenderView();
}
/** Called by update(): the filters, the language or the layers changed. */
function shRefresh() {
  window.shRenderList?.();
  window.rtRenderList?.(); // the routes follow the same filters (tabs/routes)
  shPush();
}
/** The map follows the list; dist/ui.js draws (tabs/borders/map.screen.js), and draws again when it has run. */
function shPush() {
  window.shMapPush?.();
}

// ---- the list ----
function shFit(id) {
  const s = shapeById(id);
  if (s) fitOutline(bboxCorners(shBox(s)));
}

// ---- the card ----
function shOpen(id, fit) {
  if (!shapeById(id)) return;
  if (isRoute(shapeById(id))) return rtOpen(id, fit); // a route has its own tab and card (tabs/routes)
  window.shCancelForm?.();
  if (sh.adding) (shLeaveAdding(), previewOutline(null), window.shRenderAdd?.());
  tab(isRiver(shapeById(id)) ? 'rivers' : 'shapes'); // first: each tab holds its own state
  window.shCancelForm?.(); // a form that waited in that tab
  shSend('open', { id }); // refused while a line is drawn
  if (sh.mode === 'rivers' && typeof rvResetFoot === 'function') rvResetFoot();
  shRenderView();
  history.replaceState(null, '', '#border-' + id);
  if (fit) shFit(id);
}
function shClose() {
  window.shCancelForm?.();
  shSend('close');
  if (sh.mode === 'rivers' && typeof rvResetFoot === 'function') rvResetFoot();
  shRenderView();
  history.replaceState(null, '', location.pathname + location.search);
}
/** Keeps the map and the open row in step with sh.open. */
function shRenderView() {
  const s = sh.open && shapeById(sh.open);
  if (!(window.rts?.open && curTab === 'routes')) highlightShape(s && shOnTab() ? s.id : null); // a route card owns the highlight (tabs/routes)
  if (sh.form) return; // the form (in its row or full view) owns the row
  window.shRenderList?.(); // the open row carries the card
  const li = s && shOnTab() ? $(`#shList li[data-sid="${s.id}"]`) : null;
  if (li) revealRow(li);
}
const shErr = (m) => {
  const el = document.querySelector('#bdPanel #shErr') || document.querySelector('#shErr');
  if (el) el.textContent = m || '';
  else if (m) alert(m);
};
const shBody = (s, o = {}) => ({ id: s.id, names: s.names, type: s.type, color: s.color, opacity: s.opacity, ...(s.width ? { width: s.width } : {}), label: s.label, date_from: s.date_from, date_to: s.date_to, source: s.source || '', ...o });
const shCur = () => sh.open && shapeById(sh.open);
const shPreview = (id, look) => previewLook(id, look);

// ---- adding: OpenStreetMap search, drawing, a file ----
async function shCreate(body) {
  const d = shapeDefaults(body.type, shapeKind(body.geometry));
  return (await postJSON(shUrl().shapeSave, { ...d, ...body })).id;
}

/** The listeners and the map events of the tab; bridge.js starts them. */
export function listen() {
  document.addEventListener('input', (e) => e.target.id === 'shQ' && shRefresh());
  $('#shFit').onclick = () => fitOutline(shVisible().flatMap((x) => bboxCorners(shBox(x))));
  $('#tab-shapes').addEventListener('submit', (e) => e.preventDefault());
  onMap('draw:finish', () => sh.draw && window.shFinishDraw?.());
  onMap('draw:cancel', () => sh.draw && window.shCancelDraw?.());
  onMap('shape:click', ({ id }) => mapClick(id));
}

// The other modules of this tab, the Routes tab and the classic scripts use these by name.
Object.assign(window, { shSend, shSetMode, shReload, shRefresh, shPush, shFit, shOpen, shClose, shRenderView, shCreate, SH_LIST, shTabState, sh, shCan, shLeaveAdding, shBox, shUrl, SH_GROUP, shVisibleOf, shVisible, shTypeList, shOnTab, shWord, shErr, shBody, shCur, shPreview, shNewUuid: newUuid });
