// The Borders tab (sidebar domain): the list of shapes, one card per shape (look, layers, details), and the three ways to add one:
// search OpenStreetMap, draw on the map, import a GeoJSON file. The data rules live in core/shapes.js, the drawing on the map in map/shapes.js.
// Look changes (colour, opacity, name on the map) are saved at once from the card; names, type and dates have a form.
const SH_LIST = { name: 'list', id: null };
const sh = {
  state: SH_LIST, // what the tab is doing: one value of the machine (docs/15), moved only by shSend()
  record: null, // the fields of the open form: { id | null, kind, geometry, source }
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
  modes: { borders: { q: '', types: new Set() }, rivers: { q: '', types: new Set() } }, // the search text and the type filter of each tab
  get types() {
    return this.modes[this.mode].types;
  },
  hidden: new Set(), // shapes the person switched off in the list (this session only)
  geoQ: '',
  loaded: false, // the data has arrived (until then the list shows a loading skeleton)
  river: { on: false, seen: false, q: '', lines: [], clicks: [], res: [], status: '', shown: new Set(), part: false, bad: null, msg: '', from: '' }, // rivers: the river lines found by name (only used for drawing and looking, never saved) and the clicks they were used for
};
const shCan = () => AHM_CONFIG.canEdit;
/** One transition; false when the state has no such event or the rules refuse it (window.shMachine is in dist/ui.js). */
function shSend(event, data) {
  const was = sh.state;
  sh.state = window.shMachine?.step(was, event, { canEdit: shCan(), lookOnly: window.shTabs?.[sh.mode].lookOnly, ...data }) ?? was;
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
  sh.modes[sh.mode].open = sh.open; // each tab keeps its own open card
  window.rvSelect?.leave(); // the rectangle belongs to the Rivers tab
  // an open form belongs to its tab: it waits there and comes back when the tab is entered again
  sh.park = sh.park || {};
  if (sh.form) {
    const full = !sh.formNode && !$('#bdPanel').hidden ? $('#bdPanel').firstElementChild : null;
    sh.park[sh.mode] = { state: sh.state, record: sh.record, formNode: sh.formNode, formRefs: sh.formRefs, full };
    (sh.formNode = null), (sh.formRefs = null);
    if (full) window.shView?.(null);
  }
  const back = sh.park[m];
  delete sh.park[m];
  sh.mode = m;
  $('#rvSel').hidden = m !== 'rivers';
  if (typeof rvMode === 'function') rvMode(m); // tabs/borders/river.screen.js
  const open = sh.modes[m].open;
  sh.state = back ? back.state : SH_LIST; // a parked form brings its state back; otherwise each tab keeps its own open card
  if (!back && open && shapeById(open)) shSend('open', { id: open });
  if (back) (sh.record = back.record), (sh.formNode = back.formNode), (sh.formRefs = back.formRefs), back.full && window.shView?.(back.full);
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
  shapes = await loadShapes();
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
document.addEventListener('input', (e) => e.target.id === 'shQ' && shRefresh());
$('#shFit').onclick = () => AHM.map.fitTo(shVisible().flatMap((s) => bboxCorners(shBox(s))));
function shFit(id) {
  const s = shapeById(id);
  if (s) AHM.map.fitTo(bboxCorners(shBox(s)));
}

// ---- the card ----
function shOpen(id, fit) {
  if (!shapeById(id)) return;
  if (isRoute(shapeById(id))) return rtOpen(id, fit); // a route has its own tab and card (tabs/routes)
  window.shCancelForm?.();
  if (sh.adding) (shLeaveAdding(), AHM.map.showPreview(null), window.shRenderAdd?.());
  shSend('open', { id }); // refused while a line is drawn
  tab(isRiver(shapeById(id)) ? 'rivers' : 'shapes');
  if (sh.mode === 'rivers' && typeof rvResetFoot === 'function') rvResetFoot();
  window.shRenderList?.();
  shRenderView();
  history.replaceState(null, '', '#border-' + id);
  if (fit) shFit(id);
}
function shClose() {
  window.shCancelForm?.();
  shSend('close');
  if (sh.mode === 'rivers' && typeof rvResetFoot === 'function') rvResetFoot();
  window.shRenderList?.();
  shRenderView();
  history.replaceState(null, '', location.pathname + location.search);
}
/** Keeps the map and the open row in step with sh.open. */
function shRenderView() {
  const s = sh.open && shapeById(sh.open);
  if (!(window.rts?.open && curTab === 'routes')) AHM.map.highlightShape(s && shOnTab() ? s.id : null); // a route card owns the highlight (tabs/routes)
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
const shPreview = (id, look) => AHM.map.previewShape(id, look);
$('#tab-shapes').addEventListener('submit', (e) => e.preventDefault());

// A new UUID (v4) for a series. crypto.randomUUID exists only in a secure context (https or localhost): on a plain-http forum it is undefined,
// which broke "Add version for another time". crypto.getRandomValues works everywhere.
function shNewUuid() {
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}


AHM.on('draw:finish', () => sh.draw && window.shFinishDraw?.());
AHM.on('draw:cancel', () => sh.draw && window.shCancelDraw?.());
AHM.on('shape:click', ({ id }) => (lyState.editing ? lyToggleMember(id) : shOpen(id)));

// ---- adding: OpenStreetMap search, drawing, a file ----
async function shCreate(body) {
  const d = shapeDefaults(body.type, shapeKind(body.geometry));
  return (await postJSON(shUrl().shapeSave, { ...d, ...body })).id;
}
/** Called once the data is loaded. */
function shSet(list) {
  shapes = list;
  sh.loaded = true; // the list leaves its loading skeleton at the next update()
  window.shRenderAdd?.();
}
