// Layers tab: list, layer card, choosing places and borders, the layer form (sidebar domain; frames s085-s088).
// Markup is static in app/index.html (regions tab-layers and tpl-layers); this file clones templates (kit.tpl), fills them (kit.fill, kit.list, kit.show)
// and handles events. It never builds markup from strings, except the block marked `ahm:legacy` at the end, which other tabs still call.
// The filter state and the pure rules are in core/layer-rules.js. Prefix `ly` = layers, `cat` = categories.

async function postJSON(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error('Save failed: ' + (j.error || r.status));
  return j;
}

let lyLoaded = false; // lySet has run once; until then the list shows a loading block
let lyError = ''; // a load error, shown with Retry instead of the list
let lyFormOpen = false; // the layer form (s088) is shown instead of the list
const lyMore = new Set(); // ids of the layers whose place list is shown in full ("+ N more")
const lyHasKit = () => typeof kit !== 'undefined'; // a node test page has no template kit: nothing to draw there

// ---- data ----
function lySet(ls, ln, cs) {
  layers = ls;
  layerNotes = ln;
  categories = cs;
  lyLoaded = true;
  lyError = '';
  lyMembers = {};
  layers.forEach((l) => (lyMembers[l.id] = new Set(l.members.map((m) => m.place || m.shape))));
  ['only', 'hide'].forEach((k) => [...lyState[k]].forEach((id) => lyById(id) || lyState[k].delete(id))); // deleted by someone
  if (lyState.open && !lyById(lyState.open)) lyState.open = null;
  if (lyState.editing && !lyById(lyState.editing)) lyStopEdit();
  AHM.state.patch('layers', {});
  lyFillCats();
  lyRender();
}
async function lyReload() {
  const [a, b, c] = await Promise.all([loadLayers(), loadLayerNotes(), loadCategories()]);
  lySet(a, b, c);
  update();
}
/** A load error (ui.js may call it): the list shows the message and a Retry button. */
function lyFail(e) {
  lyError = 'Could not load the layers (' + ((e && e.message) || e) + ').';
  lyRenderState();
}

function lyChanged() {
  lyState.noteAll = false;
  lyRender();
  update();
}
function lyToggleFilter(kind, id) {
  const other = kind === 'only' ? 'hide' : 'only';
  lyState[other].delete(id);
  lyState[kind].has(id) ? lyState[kind].delete(id) : lyState[kind].add(id);
  AHM.state.patch('layers', {});
  lyChanged();
}
/** The three-state control of a card: mode = show (no filter) | only | hide. */
function lySetMode(id, mode) {
  lyState.only.delete(id);
  lyState.hide.delete(id);
  if (mode === 'only' || mode === 'hide') lyState[mode].add(id);
  AHM.state.patch('layers', {});
  lyChanged();
}
function lyClearFilters() {
  lyState.only.clear();
  lyState.hide.clear();
  lyState.noteAll = false;
  AHM.state.patch('layers', {});
  lyRender();
}

// ---- rendering ----
function lyRender() {
  lyRenderActive();
  lyRenderList();
  lyRenderView();
  if (typeof renderCats === 'function') renderCats(); // the Categories card (admin.js); a page without it has no card to draw
}
/** The loading block or the load error above the list. */
function lyRenderState() {
  if (!lyHasKit()) return;
  const slot = $('#ly-list-view [data-state]');
  if (lyError) kit.state(slot, 'error', lyError, () => lyReload().catch(lyFail));
  else if (!lyLoaded) kit.state(slot, 'loading', 'Loading layers…');
  else slot.replaceChildren();
}
/** The "Layers" line of the Explore filters: one removable chip per filter. */
function lyRenderActive() {
  if (!lyHasKit()) return;
  const l = $('#lang').value,
    chip = (kind, id) => {
      const b = kit.tpl('t-ly-chip');
      kit.fill(b, { text: (kind === 'only' ? 'only' : 'not in') + ' · ' + lyName(lyById(id), l) });
      b.dataset.kind = kind;
      b.dataset.lid = id;
      return b;
    };
  $('#lyActive').replaceChildren(...[...lyState.only].map((id) => chip('only', id)), ...[...lyState.hide].map((id) => chip('hide', id)));
}
function lyHay(ly) {
  return norm(
    [
      ...ly.names.map((n) => n.name),
      ...ly.descriptions.map((d) => d.text),
      catName(catById(ly.category), 'en'),
      ...((catById(ly.category) || { names: [] }).names.map((n) => n.name)),
      ...layerNotes.filter((n) => n.layer === ly.id).map((n) => n.title + ' ' + n.text),
    ].join(' ')
  );
}
/** Which of the three views is on: the list with the open card (s085, s086), choosing places (s087) or the form (s088). */
function lyRenderView() {
  if (!lyHasKit()) return;
  const pick = !!lyState.editing,
    form = lyFormOpen && !pick,
    open = !!(lyState.open && lyById(lyState.open));
  kit.show($('#ly-list-view'), !pick && !form);
  kit.show($('#ly-pick-view'), pick);
  kit.show($('#ly-form-view'), form);
  kit.show($('#lyInfo'), !open);
  kit.show($('#lyCountLine'), !open);
  kit.show($('#ly-add'), !!AHM_CONFIG.canEdit && !open);
  lyRenderState();
  if (pick) lyRenderPick();
}
/** The cards. The open layer is expanded in its row; the other layers stay in the list. */
function lyRenderList() {
  if (!lyHasKit() || !lyLoaded) return;
  const q = norm($('#lyQ').value),
    cat = $('#lyCat').value,
    l = $('#lang').value,
    open = lyState.open && lyById(lyState.open),
    rows = layers
      .filter((ly) => (!cat || ly.category === cat) && (!q || lyHay(ly).includes(q)))
      .sort((a, b) => lyName(a, l).localeCompare(lyName(b, l)));
  $('#lyCountN').textContent = rows.length;
  $('#lyCountT').textContent = rows.length === layers.length ? (rows.length === 1 ? 'layer' : 'layers') : 'of ' + layers.length + ' layers';
  const shown = open && !rows.includes(open) ? [open, ...rows] : rows; // the open layer stays in its place in the list, like a border
  kit.list($('#lyList'), shown.map((ly) => ({ id: ly.id, ly })), 't-ly-card', (li, { ly }) => lyFillCard(li, ly, l, !!open && open.id === ly.id));
  kit.show($('#lyEmpty'), !shown.length);
  $('#lyEmptyT').textContent = layers.length ? 'No layers match.' : 'No layers yet.';
}
function lyFillCard(li, ly, l, open) {
  const c = catById(ly.category),
    np = ly.members.filter((m) => m.place).length,
    ns = ly.members.length - np,
    state = lyState.hide.has(ly.id) ? 'hide' : lyState.only.has(ly.id) ? 'only' : 'show';
  kit.fill(li.querySelector('.ly-head'), {
    name: lyName(ly, l),
    cat: catName(c, l),
    meta: [lyWhen(ly), np + (np === 1 ? ' place' : ' places'), ns ? ns + (ns === 1 ? ' border' : ' borders') : ''].filter(Boolean).join(' · '),
  });
  li.dataset.lid = ly.id;
  li.dataset.state = state;
  li.toggleAttribute('data-open', open); // not the class "on": sidebar.css draws its own accent bar on li.on
  ly.color ? li.style.setProperty('--ly-c', ly.color) : li.style.removeProperty('--ly-c');
  li.querySelectorAll('.ly-tri input').forEach((r) => {
    r.name = 'lyst-' + ly.id;
    r.checked = r.value === state;
  });
  li.querySelector('.ly-title').setAttribute('aria-expanded', String(open));
  kit.show(li.querySelector('[data-detail]'), open);
  if (open) lyFillDetail(li, ly, l);
}
/** The body of the open card: tools, description, places, borders and routes, notes. */
function lyFillDetail(li, ly, l) {
  const d = li.querySelector('[data-detail]'),
    can = AHM_CONFIG.canEdit,
    q = (s) => d.querySelector(s),
    byId = new Map(places.map((p) => [p.id, p]));
  kit.show(q('[data-lyact="editlayer"]'), can);
  kit.show(q('[data-lyact="editplaces"]'), can);
  kit.show(q('[data-lyact="delete"]'), !!AHM_CONFIG.canLayerAdmin);
  kit.fill(d, { names: ly.names.map((n) => n.name + ' [' + n.lang + ']').join(' · ') });
  kit.show(q('[data-bind="names"]'), ly.names.length > 1);
  const ds = ly.descriptions.filter((x) => !l || x.lang === l || !ly.descriptions.some((y) => y.lang === l));
  q('[data-descs]').replaceChildren(
    ...ds.map((x) => {
      const n = kit.tpl('t-ly-desc');
      kit.fill(n, { lang: langName(x.lang), text: x.text });
      kit.show(n.querySelector('[data-bind="lang"]'), ds.length > 1);
      return n;
    })
  );
  // places: the first three, then "+ N more"
  const ps = ly.members.map((m) => m.place && byId.get(m.place)).filter(Boolean),
    full = lyMore.has(ly.id);
  kit.fill(d, { placesCap: 'Places · ' + ps.length, moreText: full ? 'Show fewer' : '+ ' + Math.max(0, ps.length - 3) + ' more' });
  kit.list(q('[data-places]'), (full ? ps : ps.slice(0, 3)).map((p) => ({ id: p.id, p })), 't-ly-prow', (row, { p }) => {
    kit.fill(row, { name: label(p, l) });
    row.dataset.pid = p.id;
    row.querySelector('[data-icon]').replaceChildren(mrCanvas(p.type, 20));
    kit.show(row.querySelector('[data-lyact="leave"]'), can);
  });
  kit.show(q('[data-lyact="more"]'), ps.length > 3);
  kit.show(q('[data-noplaces]'), !ps.length);
  // borders and routes
  const ss = ly.members.map((m) => m.shape && shapeById(m.shape)).filter(Boolean);
  kit.show(q('[data-shapebox]'), ss.length > 0);
  kit.fill(d, { shapesCap: 'Borders and routes · ' + ss.length });
  kit.list(q('[data-shapes]'), ss.map((s) => ({ id: s.id, s })), 't-ly-prow', (row, { s }) => {
    kit.fill(row, { name: shapeName(s, l) });
    row.dataset.sid = s.id;
    row.querySelector('[data-icon]').replaceChildren(mrShapeImg(s.type));
    kit.show(row.querySelector('[data-lyact="leave"]'), false);
  });
  // notes about this layer (the Foundation note), then Add note or the visitor line
  const ns = layerNotes
    .filter((n) => n.layer === ly.id && (!l || n.lang === l))
    .sort((a, b) => dateKey(a.date) - dateKey(b.date) || a.title.localeCompare(b.title));
  q('[data-notes]').replaceChildren(
    ...ns.map((n) => {
      const a = fields.note({ title: n.title, lang: n.lang, when: n.date ? dateText(n.date) : '', text: n.text });
      if (can) {
        const b = kit.tpl('t-ly-noteact');
        b.querySelectorAll('button').forEach((x) => (x.dataset.id = n.id));
        a.querySelector('[data-actions]').append(b);
      }
      return a;
    })
  );
  kit.fill(d, { notesCap: 'Notes about this layer · ' + ns.length });
  kit.show(q('[data-nonotes]'), !ns.length);
  kit.show(q('[data-lyact="addnote"]'), can);
  kit.show(q('[data-login]'), !can);
  q('[data-err]').textContent = '';
}
function lyFillCats() {
  if (!lyHasKit()) return;
  const sel = $('#lyCat'),
    v = sel.value,
    l = $('#lang').value,
    opt = (value, text) => {
      const o = kit.tpl('t-mr-opt');
      o.value = value;
      o.textContent = text;
      return o;
    };
  sel.replaceChildren(
    opt('', 'All categories'),
    ...categories
      .slice()
      .sort((a, b) => catName(a, l).localeCompare(catName(b, l)))
      .map((c) => opt(c.id, catName(c, l)))
  );
  sel.value = categories.some((c) => c.id === v) ? v : '';
  fields.selectMenu(sel); // the shared gray menu instead of the native list
}
/** An error line: in the pick view under the list, otherwise in the open card. */
function lyShowErr(msg) {
  const n = lyState.editing ? $('#lyErr') : document.querySelector('#lyList [data-detail]:not([hidden]) [data-err]');
  if (n) n.textContent = msg;
}

// ---- choosing places and borders (s087): click them on the map or tick them here; nothing is saved until "Save places" ----
/** How many were added and removed compared with the saved members. */
function lyCounts() {
  const ly = lyById(lyState.editing),
    orig = new Set(ly.members.map((m) => m.place || m.shape));
  return { add: [...lyState.staged].filter((p) => !orig.has(p)).length, rem: [...orig].filter((p) => !lyState.staged.has(p)).length };
}
function lyDelta() {
  if (!lyById(lyState.editing)) return;
  const { add, rem } = lyCounts();
  $('#lyAdd').textContent = '+' + add;
  $('#lyRem').textContent = '−' + rem;
}
function lyRenderPick() {
  if (!lyHasKit() || !lyById(lyState.editing)) return;
  const l = $('#lang').value,
    q = norm($('#lyPickQ').value),
    ps = places.filter((p) => !q || p.names.some((n) => norm(n.name).includes(q))).sort((a, b) => label(a, l).localeCompare(label(b, l))),
    ss = shapes.filter((s) => !q || s.names.some((n) => norm(n.name).includes(q))).sort((a, b) => shapeName(a, l).localeCompare(shapeName(b, l))),
    row = (li, id, name, tag) => {
      kit.fill(li, { name, tag });
      li.dataset.pid = id;
      li.querySelector('input').checked = lyState.staged.has(id);
    };
  kit.list($('#lyPick'), ps.map((p) => ({ id: p.id, p })), 't-ly-pick', (li, { p }) => row(li, p.id, label(p, l), typeLabel(p.type, l)));
  kit.list($('#lyPickShapes'), ss.map((s) => ({ id: s.id, s })), 't-ly-pick', (li, { s }) => row(li, s.id, shapeName(s, l), shapeType(s.type).label));
  kit.show($('#lyPickShCap'), ss.length > 0);
  kit.show($('#lyPickEmpty'), !ps.length && !ss.length);
  lyDelta();
}

// ---- opening, closing, choosing places ----
function lyOpen(id) {
  if (!lyById(id)) return;
  lyStopEdit();
  lyFormOpen = false;
  lyState.open = id;
  lyState.noteAll = false;
  tab('layers');
  lyRenderDetail();
  const top = $('#ly-list-view');
  if (top && top.scrollIntoView) top.scrollIntoView({ block: 'start' });
  history.replaceState(null, '', '#layer-' + id);
}
function lyClose() {
  lyStopEdit();
  lyState.open = null;
  lyState.noteAll = false;
  lyRenderDetail();
  history.replaceState(null, '', location.pathname + location.search);
}
/** The list and the view switch after the open layer or the editing state changed. */
function lyRenderDetail() {
  lyRenderList();
  lyRenderView();
}
function lyStartEdit() {
  const ly = lyById(lyState.open);
  if (!ly) return;
  lyState.editing = ly.id;
  lyState.staged = new Set(ly.members.map((m) => m.place || m.shape));
  $('#lyPickQ').value = '';
  $('#lyErr').textContent = '';
  AHM.state.patch('layers', {});
  lyRenderDetail();
  update(); // every place is shown now, the members get a ring
}
function lyStopEdit() {
  if (!lyState.editing) return;
  lyState.editing = null;
  lyState.staged = null;
  AHM.state.patch('layers', {});
  lyRenderDetail();
  update();
}
/** A place or border was clicked on the map or ticked in the list while members are being chosen. */
function lyToggleMember(pid) {
  lyState.staged.has(pid) ? lyState.staged.delete(pid) : lyState.staged.add(pid);
  AHM.state.patch('layers', {});
  const cb = document.querySelector(`#ly-pick-view li[data-pid="${pid}"] input`);
  if (cb) cb.checked = lyState.staged.has(pid);
  lyDelta();
  update();
}
async function lySavePlaces() {
  const ly = lyById(lyState.editing),
    orig = ly.members.map((m) => m.place || m.shape),
    add = [...lyState.staged].filter((p) => !orig.includes(p)),
    remove = orig.filter((p) => !lyState.staged.has(p));
  try {
    if (add.length || remove.length) await postJSON(AHM_CONFIG.url.layerSave, { layer_members: { id: ly.id, add, remove } });
    lyState.editing = null;
    lyState.staged = null;
    await lyReload();
  } catch (e) {
    lyShowErr(e.message);
  }
}
/** Delete one note of the open layer, after the confirm modal (the text is added here, like overlays.js does for delete-overlay). */
async function lyDeleteNote(ly, note) {
  if (!note) return;
  dialogs.texts['delete-layer-note'] ||= { title: (v) => `Delete the note “${v.name}”?`, body: () => 'It is removed from this layer. A copy is archived.', ok: 'Delete', danger: true };
  if (!(await dialogs.confirm('delete-layer-note', { name: note.title }))) return;
  try {
    await postJSON(AHM_CONFIG.url.layerSave, { layer_note_delete: { layer_id: ly.id, id: note.id } });
    await lyReload();
  } catch (e) {
    lyShowErr(e.message);
  }
}
function lyFit() {
  const ly = lyById(lyState.open),
    ps = ly ? places.filter((p) => lyMembers[ly.id].has(p.id)) : [],
    ss = ly ? shapes.filter((s) => lyMembers[ly.id].has(s.id)) : [];
  AHM.map.fitTo([...ps.map((p) => [p.lon, p.lat]), ...ss.flatMap((s) => bboxCorners(geomBBox(s.geometry)))]);
}

// ---- the layer form (new / change; s088): the Foundation form frame, name editor, language pills and date field ----
let lyForm = null; // the layer being changed, or null for a new one
/** fields.nameRow fills every [data-bind=name] in a row, which blanks the language names of the +N menu: put them back as code + name. */
function lyPillNames(root) {
  root.querySelectorAll('[data-menu] li').forEach((li) => {
    const code = li.querySelector('input').value,
      lang = languages.find((x) => x.code === code),
      txt = li.querySelector('[data-bind="name"]');
    if (!lang || li.querySelector('.ly-code')) return;
    const c = document.createElement('span');
    c.className = 'ly-code';
    c.textContent = code;
    txt.before(c);
    txt.textContent = lang.name;
  });
}

/** fields.date treats every click inside the field as "a format was chosen" (its root carries data-fmt), which rebuilds the body (CE/BCE
 *  jumps back) and re-opens the format menu. Only a click on a menu item may reach it. A request for the Foundation is in the report. */
function lyGuardDate(node) {
  node.addEventListener('click', (e) => { if (!e.target.closest('.ahm-menu [data-fmt]')) e.stopPropagation(); }, true);
}
/** One listener for all pop-ups of the form: an outside click or Escape closes them. */
function lyWireMenus() {
  if (lyWireMenus.done) return;
  lyWireMenus.done = true;
  const shut = (except) => document.querySelectorAll('#ly-form-view details.dropdown[open]').forEach((d) => d !== except && (d.open = false));
  document.addEventListener('click', (e) => shut(e.target.closest ? e.target.closest('#ly-form-view details.dropdown') : null));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && shut(null));
}

function lyOpenForm(ly) {
  lyForm = ly || null;
  lyFormOpen = true;
  const l = $('#lang').value || 'en',
    f = fields.form(ly ? 'Edit layer' : 'Add layer'),
    host = $('#ly-form-view');
  f.id = 'lyFormBox';
  f.addEventListener('submit', (e) => e.preventDefault());
  host.replaceChildren(f); // in the page first: the language pills measure their row
  lyRenderView();
  const body = f.querySelector('[data-body]'),
    names = kit.tpl('t-mr-names'),
    rest = kit.tpl('t-ly-form'),
    q = (s) => rest.querySelector(s);
  kit.fill(names, { codeNote: 'Language missing? Ask an administrator (More › Languages).' });
  body.append(names, rest);
  fields.nameList(names.querySelector('[data-names]'), languages, ly ? ly.names : [{ lang: l, name: '' }]);
  lyPillNames(names);
  const addDesc = (d) => {
    const r = kit.tpl('t-ly-descrow');
    r._pills = fields.pills(languages, d.lang);
    r.querySelector('[data-lang]').append(r._pills);
    lyPillNames(r);
    kit.fill(r, { text: d.text });
    q('[data-descs]').append(r);
  };
  (ly ? ly.descriptions : []).forEach(addDesc);
  const cat = q('#lyFCat'),
    opt = (value, text) => {
      const o = kit.tpl('t-mr-opt');
      o.value = value;
      o.textContent = text;
      return o;
    };
  cat.replaceChildren(opt('', '— none —'), ...categories.map((c) => opt(c.id, catName(c, l))));
  cat.value = ly && ly.category ? ly.category : '';
  fields.selectMenu(cat);
  // dates: Unknown | Exact as in the frame; a stored approximate or range date keeps all four modes so nothing is lost
  const dopts = (d) => (d && (d.mode === 'approx' || d.mode === 'range') ? {} : { modes: ['none', 'exact'] });
  f._from = fields.date(ly && ly.date_from, dopts(ly && ly.date_from));
  f._to = fields.date(ly && ly.date_to, dopts(ly && ly.date_to));
  lyGuardDate(f._from);
  lyGuardDate(f._to);
  lyWireMenus();
  q('[data-from]').append(f._from);
  q('[data-to]').append(f._to);
  // colour: the seven swatches of the style editor; a stored colour that is not one of them is added
  const use = q('#lyUseColor'),
    box = q('[data-swatches]'),
    stored = ly && ly.color ? ly.color : '',
    all = UI_SWATCHES.slice();
  if (stored && !all.some((c) => c.toLowerCase() === stored.toLowerCase())) all.push(stored);
  for (const c of all) {
    const s = kit.tpl('t-ly-sw'),
      r = s.querySelector('input');
    s.style.setProperty('--c', c);
    r.value = c;
    r.setAttribute('aria-label', 'Colour ' + c);
    r.checked = !!stored && c.toLowerCase() === stored.toLowerCase();
    box.append(s);
  }
  use.checked = !!stored;
  box.addEventListener('change', () => (use.checked = true));
  use.addEventListener('change', () => {
    if (use.checked && !box.querySelector('input:checked')) box.querySelector('input').checked = true;
  });
  f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'addname') lyPillNames(fields.nameAdd(names.querySelector('[data-names]')));
    else if (act === 'adddesc') addDesc({ lang: l, text: '' });
    else if (act === 'deldesc') b.closest('.ly-descrow').remove();
    else if (act === 'cancel') lyCloseForm();
    else if (act === 'save') lySaveForm();
  });
  f.addEventListener('input', () => lyFormErr(''));
  $('#tab-layers').scrollTop = 0;
  const first = f.querySelector('[data-value="name"]');
  if (first) first.focus();
}
function lyCloseForm() {
  lyFormOpen = false;
  lyForm = null;
  $('#ly-form-view').replaceChildren();
  lyRenderView();
}
function lyFormErr(msg) {
  const p = document.querySelector('#lyFormBox [data-ferr]');
  if (!p) return;
  kit.fill(p, { msg });
  kit.show(p, !!msg);
}
function lyReadForm() {
  const f = $('#lyFormBox'),
    names = fields.readNames(f.querySelector('[data-names]'));
  if (!names.length) throw Error('Give the layer at least one name.');
  const descriptions = [...f.querySelectorAll('.ly-descrow')]
    .map((r) => ({ lang: r._pills.dataset.value, text: r.querySelector('textarea').value.trim() }))
    .filter((d) => d.text);
  const from = fields.dateRead(f._from, 'From'),
    to = fields.dateRead(f._to, 'To'),
    sw = f.querySelector('.ly-swatches input:checked');
  dateOrderCheck(from, to);
  return {
    id: lyForm ? lyForm.id : undefined,
    names,
    descriptions,
    category: f.querySelector('#lyFCat').value || null,
    date_from: from,
    date_to: to,
    color: f.querySelector('#lyUseColor').checked ? (sw ? sw.value : UI_SWATCHES[0]) : null,
  };
}
async function lySaveForm() {
  try {
    const layer = lyReadForm();
    lyFormErr('');
    const j = await postJSON(AHM_CONFIG.url.layerSave, { layer });
    lyCloseForm();
    await lyReload();
    lyOpen(j.id);
  } catch (e) {
    lyFormErr(e.message);
  }
}

// ---- events ----
$('#lyQ').addEventListener('input', lyRenderList);
$('#lyCat').addEventListener('change', lyRenderList);
$('#lyPickQ').addEventListener('input', lyRenderPick);
$('#lang').addEventListener('input', () => {
  lyFillCats();
  lyRender();
});
$('#lyNew').onclick = () => lyOpenForm(null);
$('#lyList').addEventListener('change', (e) => {
  const r = e.target,
    li = r.closest && r.closest('li[data-lid]');
  if (li && r.type === 'radio') lySetMode(li.dataset.lid, r.value);
});
$('#lyList').addEventListener('click', async (e) => {
  const a = e.target.closest('[data-lyact]'),
    li = e.target.closest('li[data-lid]'),
    row = e.target.closest('.ly-row'),
    ly = li && lyById(li.dataset.lid);
  if (!ly) return;
  if (!a) {
    if (row && row.dataset.pid) show(row.dataset.pid);
    else if (row && row.dataset.sid) shOpen(row.dataset.sid);
    return;
  }
  const act = a.dataset.lyact,
    l = $('#lang').value;
  if (act === 'toggle') lyState.open === ly.id ? lyClose() : lyOpen(ly.id);
  else if (act === 'fit') lyFit();
  else if (act === 'editlayer') lyOpenForm(ly);
  else if (act === 'editplaces') lyStartEdit();
  else if (act === 'more') (lyMore.has(ly.id) ? lyMore.delete(ly.id) : lyMore.add(ly.id), lyRenderList());
  else if (act === 'addnote') lyOpenNoteDlg(ly, null);
  else if (act === 'editnote') lyOpenNoteDlg(ly, layerNotes.find((n) => n.id === a.dataset.id));
  else if (act === 'deletenote') lyDeleteNote(ly, layerNotes.find((n) => n.id === a.dataset.id));
  else if (act === 'leave') {
    try {
      await postJSON(AHM_CONFIG.url.layerSave, { layer_members: { id: ly.id, remove: [row.dataset.pid] } });
      await lyReload();
    } catch (x) {
      lyShowErr(x.message);
    }
  } else if (act === 'delete' && (await dialogs.confirm('delete-layer', { name: lyName(ly, l) }))) {
    try {
      await postJSON(AHM_CONFIG.url.layerDelete, { id: ly.id });
      lyClose();
      await lyReload();
    } catch (x) {
      lyShowErr(x.message);
    }
  }
});
$('#ly-pick-view').addEventListener('change', (e) => {
  const li = e.target.closest && e.target.closest('li[data-pid]');
  if (li && e.target.type === 'checkbox') lyToggleMember(li.dataset.pid);
});
$('#ly-pick-view').addEventListener('click', (e) => {
  const a = e.target.closest('[data-lyact]');
  if (!a) return;
  if (a.dataset.lyact === 'saveplaces') lySavePlaces();
  else if (a.dataset.lyact === 'cancelplaces') lyStopEdit();
});
$('#lyActive').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lyact="unfilter"]');
  if (b) lyToggleFilter(b.dataset.kind, b.dataset.lid);
});
// place details: layers of the place
$('#detail').addEventListener('click', async (e) => {
  const a = e.target.closest('[data-lyact]');
  if (!a || !cur) return;
  const act = a.dataset.lyact;
  if (act === 'noteall') {
    e.preventDefault();
    lyState.noteAll = true;
    show(cur.id);
  } else if (act === 'goto') {
    e.preventDefault();
    const id = a.dataset.lid;
    closeDetail();
    lyOpen(id);
  } else if (act === 'leave') {
    try {
      await postJSON(AHM_CONFIG.url.layerSave, { layer_members: { id: a.dataset.lid, remove: [cur.id] } });
      await lyReload();
      show(cur.id);
    } catch (x) {
      alert(x.message);
    }
  }
});
$('#detail').addEventListener('change', async (e) => {
  if (e.target.id !== 'lyJoin' || !e.target.value || !cur) return;
  try {
    await postJSON(AHM_CONFIG.url.layerSave, { layer_members: { id: e.target.value, add: [cur.id] } });
    await lyReload();
    show(cur.id);
  } catch (x) {
    alert(x.message);
  }
});
lyRenderState();
lyRenderView();

// ahm:legacy-start
// Helpers that the Explore, Borders and Routes tabs still call, and that still return or write markup strings (their owners rewrite the callers;
// then this block is deleted). tests/js/ui-layers.test.js checks that nothing outside this block builds markup.
const lySwatch = (c) => `<span class="swatch"${c ? ` style="background:${esc(c)}"` : ' data-none'}></span>`;
const lyPara = (t) =>
  t
    .split(/\n\s*\n/)
    .map((x) => '<p>' + esc(x) + '</p>')
    .join('');
/** The notes of a border or a route, as a block of its card. `attr` = the data attribute of its buttons (`shact` or `rtact`). */
function lyOwnerNotesHTML(id, l, attr) {
  const can = AHM_CONFIG.canEdit,
    ns = layerNotes
      .filter((n) => n.layer === id && (!l || n.lang === l))
      .sort((a, b) => dateKey(a.date) - dateKey(b.date) || a.title.localeCompare(b.title));
  return (
    '<div class="label">Notes</div>' +
    (ns
      .map(
        (n) =>
          `<div class="ly-note"><div class="note-head"><div class="note-meta"><b>${esc(n.title)}</b> <span class="sn">${n.date ? esc(dateText(n.date)) + ' · ' : ''}${esc(langName(n.lang))}</span></div>${can ? `<button type="button" class="icon-btn sm" data-${attr}="editnote" data-id="${n.id}" title="Edit note" aria-label="Edit note">${AHM.icons.svg('pencil', 16)}</button>` : ''}</div>${lyPara(n.text)}</div>`
      )
      .join('') || '<p class="sn">No notes yet.</p>') +
    (can ? `<button type="button" data-${attr}="addnote">Add note</button>` : '')
  );
}
/** Opens the note dialog for a layer, or for a border or route (`what` = 'layer' | 'border' | 'route'; the owner is any object with `id` and `names`). */
function lyOpenNoteDlg(ly, note, what = 'layer') {
  dlg = { mode: 'lnote', p: null, note, layer: ly };
  $('#dErr').textContent = '';
  $('#dPlace').style.display = 'none';
  $('#dLayersPlace').innerHTML = '';
  $('#dLayersNote').innerHTML = '';
  $('#dTitle').textContent = (note ? 'Edit note' : 'New note') + ' · ' + lyName(ly, $('#lang').value);
  $('#dNoteHead').textContent = 'Note about the ' + what;
  $('#nLang').innerHTML = langOptions(note ? note.lang : $('#lang').value || 'en');
  $('#nDate').innerHTML = dfHTML('n-date', note ? note.date : null);
  $('#nTitle').value = note ? note.title : '';
  $('#nText').value = note ? note.text : '';
  $('#dlg').showModal();
}
/** Called by the Save button of the note dialog when the note belongs to a layer. */
async function lyDlgSave() {
  try {
    const title = $('#nTitle').value.trim(),
      text = $('#nText').value.trim();
    if (!title) throw Error('A note needs a title.');
    if (!text) throw Error('Write the note text.');
    await postJSON(AHM_CONFIG.url.layerSave, {
      layer_note: {
        layer_id: dlg.layer.id,
        note: { id: dlg.note && dlg.note.id, lang: $('#nLang').value, title, date: dfRead($('#nDate .df'), 'Note date'), text },
      },
    });
    await lyReload();
    if (typeof shRenderView === 'function') shRenderView(); // the card of a border or a route shows its notes
    if (typeof rtRenderView === 'function') rtRenderView();
    $('#dlg').close();
  } catch (e) {
    $('#dErr').textContent = e.message;
  }
}
/** Fills the "layers" tick boxes of the dialog: all layers for a new place, the layers of the place for a note. */
function lyDlgLayers(mode, p, note) {
  const l = $('#lang').value,
    ctx = [...(lyState.open ? [lyState.open] : []), ...lyState.only],
    box = (ids, on, head) =>
      ids.length
        ? `<div class="label">${head}</div>` +
          ids
            .map((id) => `<label class="ly-check"><input type="checkbox" value="${id}"${on.includes(id) ? ' checked' : ''}> ${esc(lyName(lyById(id), l))}</label>`)
            .join('')
        : '';
  $('#dNoteHead').textContent = mode === 'place' ? 'Note (optional for a new place)' : 'Note';
  const sorted = (ids) => ids.slice().sort((a, b) => lyName(lyById(a), l).localeCompare(lyName(lyById(b), l)));
  $('#dLayersPlace').innerHTML =
    mode === 'place' && layers.length
      ? box(sorted(layers.map((x) => x.id)), ctx, 'Add the new place to layers (it stays on the main map as well; a note below is tied to the same layers)')
      : '';
  const mine = mode === 'note' ? sorted(layers.filter((x) => lyMembers[x.id].has(p.id)).map((x) => x.id)) : [];
  $('#dLayersNote').innerHTML = box(
    mine,
    note ? note.layers || [] : ctx.filter((id) => mine.includes(id)),
    'This note belongs to layers (it is always visible in the general layer too)'
  );
}
const lyDlgChecked = () => [...document.querySelectorAll('#dLayersPlace input:checked, #dLayersNote input:checked')].map((i) => i.value);
/** The layers of one place (place details). */
function lyPlaceHTML(p) {
  const l = $('#lang').value,
    mine = layers.filter((x) => lyMembers[x.id].has(p.id)),
    others = layers.filter((x) => !lyMembers[x.id].has(p.id)),
    can = AHM_CONFIG.canEdit;
  return (
    '<div class="label">Layers</div><div class="chips">' +
    (mine
      .map(
        (x) =>
          `<span class="chip ly-chip"><a href="#layer-${x.id}" data-lyact="goto" data-lid="${x.id}">${lySwatch(x.color)}${esc(lyName(x, l))}</a>` +
          (can ? `<button data-lyact="leave" data-lid="${x.id}" title="Take this place out of the layer (it stays on the main map)">✕</button>` : '') +
          '</span>'
      )
      .join('') || '<span class="sn">Not in any layer.</span>') +
    '</div>' +
    (can && others.length
      ? '<select id="lyJoin" aria-label="Add to a layer"><option value="">Add to a layer…</option>' +
        others.map((x) => `<option value="${x.id}">${esc(lyName(x, l))}</option>`).join('') +
        '</select>'
      : '')
  );
}
/** The line above the notes of a place when only some notes are shown. */
function lyScopeHTML(scope, shown, total) {
  if (!scope) return '';
  const l = $('#lang').value;
  return (
    `<div class="sn ly-scope">Notes of the layer${scope.length > 1 ? 's' : ''} ${scope.map((id) => esc(lyName(lyById(id), l))).join(', ')} (${shown} of ${total}). ` +
    '<a href="#" data-lyact="noteall">Show all notes</a></div>'
  );
}
// ahm:legacy-end
