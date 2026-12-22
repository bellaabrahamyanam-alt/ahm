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
/** The three-state control of a card: mode = show (no filter) | only | hide. */
function lySetMode(id, mode) {
  lyState.only.delete(id);
  lyState.hide.delete(id);
  if (mode === 'only' || mode === 'hide') lyState[mode].add(id);
  AHM.state.patch('layers', {});
  lyChanged();
}
function lyToggleFilter(kind, id) {
  lySetMode(id, lyState[kind].has(id) ? 'show' : kind);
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
  kit.show($('#lyCountLine'), true);
  kit.show($('#ly-add'), !!AHM_CONFIG.canEdit);
  lyRenderState();
  if (pick) lyRenderPick();
}
/** The cards. A layer that is open is the only card shown (s086); its row stays in the list, so closing it brings the list back. */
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
  kit.list($('#lyList'), rows.map((ly) => ({ id: ly.id, ly })), 't-ly-card', (li, { ly }) => lyFillCard(li, ly, l, !!open && ly.id === open.id));
  kit.show($('#lyEmpty'), !rows.length);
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
  li.querySelector('[data-tri]').replaceChildren(fields.tri({ name: 'lyst-' + ly.id, value: state, only: true, label: 'Show this layer on the map', titles: { show: 'Show: the layer does not change the map', only: 'Only: show on the map only the places of this layer', hide: 'Hide: hide the places of this layer' } }));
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
  const count = lyNotes(q('[data-notes]'), ly, { can, l });
  kit.fill(d, { notesCap: 'Notes about this layer · ' + count });
  kit.show(q('[data-nonotes]'), !count);
  kit.show(q('[data-lyact="addnote"]'), can);
  kit.show(q('[data-login]'), !can);
  q('[data-err]').textContent = '';
}
/** An option of the category selects. */
function lyOpt(value, text) {
  return Object.assign(kit.tpl('t-mr-opt'), { value, textContent: text });
}
function lyFillCats() {
  if (!lyHasKit()) return;
  const sel = $('#lyCat'),
    v = sel.value,
    l = $('#lang').value;
  sel.replaceChildren(
    lyOpt('', 'All categories'),
    ...categories
      .slice()
      .sort((a, b) => catName(a, l).localeCompare(catName(b, l)))
      .map((c) => lyOpt(c.id, catName(c, l)))
  );
  sel.value = categories.some((c) => c.id === v) ? v : '';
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
function lyFit() {
  const ly = lyById(lyState.open),
    ps = ly ? places.filter((p) => lyMembers[ly.id].has(p.id)) : [],
    ss = ly ? shapes.filter((s) => lyMembers[ly.id].has(s.id)) : [];
  AHM.map.fitTo([...ps.map((p) => [p.lon, p.lat]), ...ss.flatMap((s) => bboxCorners(geomBBox(s.geometry)))]);
}

/** The "In layers" section of the card of a border, route or river `s`: joining or leaving a layer is saved at once, then `redraw()` runs (or `fail(message)`). */
function lyShapeSection(s, l, can, redraw, fail) {
  const item = (ly) => ({ id: ly.id, name: lyName(ly, l), color: ly.color }),
    mine = layers.filter((ly) => lyMembers[ly.id] && lyMembers[ly.id].has(s.id)),
    change = async (lid, op) => {
      try {
        await postJSON(AHM_CONFIG.url.layerSave, { layer_members: { id: lid, [op]: [s.id] } });
        await lyReload();
        redraw();
      } catch (err) {
        fail(err.message);
      }
    };
  return fields.layerSection(mine.map(item), layers.filter((ly) => !mine.includes(ly)).map(item), {
    can,
    label: 'In layers',
    onOpen: lyOpen,
    onLeave: (lid) => change(lid, 'remove'),
    onAdd: (lid) => change(lid, 'add'),
  });
}

// ---- the layer form (new / change; s088): the Foundation form frame, name editor, language pills and date field ----
let lyForm = null; // the layer being changed, or null for a new one

function lyOpenForm(ly) {
  lyForm = ly || null;
  lyFormOpen = true;
  const l = $('#lang').value || 'en',
    f = fields.form(ly ? 'Edit layer' : 'Add layer'),
    host = $('#ly-form-view');
  f.id = 'lyFormBox';
  f.addEventListener('submit', (e) => e.preventDefault());
  if (ly) {
    const card = kit.tpl('t-editcard');
    kit.fill(card, { title: lyName(ly, l), sub: ly.category ? catName(catById(ly.category), l) : '' });
    card.querySelector('[data-icon]').style.setProperty('--c', ly.color || '#cfc9a6');
    card.querySelector('[data-icon]').classList.add('ahm-dot-tile');
    card.querySelector('[data-slot]').append(f);
    host.replaceChildren(card);
  } else host.replaceChildren(f); // in the page first: the language pills measure their row
  lyRenderView();
  const body = f.querySelector('[data-body]'),
    names = kit.tpl('t-mr-names'),
    rest = kit.tpl('t-ly-form'),
    q = (s) => rest.querySelector(s);
  kit.fill(names, { codeNote: 'Language missing? Ask an administrator (More › Languages).' });
  body.append(names, rest);
  fields.nameList(names.querySelector('[data-names]'), languages, ly ? ly.names : [{ lang: l, name: '' }], { period: false });
  const addDesc = (d) => {
    const r = kit.tpl('t-ly-descrow');
    r._pills = fields.pills(languages, d.lang);
    r.querySelector('[data-lang]').append(r._pills);
    kit.fill(r, { text: d.text });
    q('[data-descs]').append(r);
  };
  (ly ? ly.descriptions : []).forEach(addDesc);
  const cat = q('#lyFCat');
  cat.replaceChildren(lyOpt('', '— none —'), ...categories.map((c) => lyOpt(c.id, catName(c, l))));
  cat.value = ly && ly.category ? ly.category : '';
  // dates: Unknown | Exact as in the frame; a stored approximate or range date keeps all four modes so nothing is lost
  const dopts = (d) => (d && (d.mode === 'approx' || d.mode === 'range') ? {} : { modes: ['none', 'exact'] });
  f._from = fields.date(ly && ly.date_from, dopts(ly && ly.date_from));
  f._to = fields.date(ly && ly.date_to, dopts(ly && ly.date_to));
  q('[data-from]').append(f._from);
  q('[data-to]').append(f._to);
  // colour: the seven swatches of the style editor; a stored colour that is not one of them is added
  const use = q('#lyUseColor'),
    box = q('[data-swatches]'),
    stored = ly && ly.color ? ly.color : '',
    all = UI_SWATCHES.slice();
  if (stored && !all.some((c) => c.toLowerCase() === stored.toLowerCase())) all.push(stored);
  fields.swatches(box, { color: stored, colors: all, name: 'lycol', custom: 'lyCustom' });
  const pick = box.querySelector('input[type="color"]');
  use.checked = !!stored;
  box.addEventListener('change', () => (use.checked = true));
  pick.addEventListener('input', () => {
    box.querySelectorAll('input[type="radio"]').forEach((r) => (r.checked = false));
    pick.parentElement.classList.add('ahm-on');
    use.checked = true;
  });
  box.addEventListener('input', (e) => e.target.type === 'radio' && pick.parentElement.classList.remove('ahm-on'));
  use.addEventListener('change', () => {
    if (use.checked && !box.querySelector('input:checked') && !pick.parentElement.classList.contains('ahm-on')) box.querySelector('input').checked = true;
  });
  f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'addname') fields.nameAdd(names.querySelector('[data-names]'));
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
    sw = f.querySelector('[data-swatches] input[type="radio"]:checked'),
    cp = f.querySelector('[data-swatches] .ahm-pick.ahm-on input');
  dateOrderCheck(from, to);
  return {
    id: lyForm ? lyForm.id : undefined,
    names,
    descriptions,
    category: f.querySelector('#lyFCat').value || null,
    date_from: from,
    date_to: to,
    color: f.querySelector('#lyUseColor').checked ? (cp ? cp.value : sw ? sw.value : UI_SWATCHES[0]) : null,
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
  if (li && r.type === 'radio' && !r.closest('.ex-nf')) lySetMode(li.dataset.lid, r.value); // the date and language radios of an open note form are not the layer's mode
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
  else if (act === 'addnote') lyNoteForm(ly, null, lyNoteHost(a));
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
/** Saves a change of the layers of the open place, then shows the place again. */
async function lyPlaceChange(members) {
  try {
    await postJSON(AHM_CONFIG.url.layerSave, { layer_members: members });
    await lyReload();
    show(cur.id);
  } catch (x) {
    alert(x.message);
  }
}
$('#detail').addEventListener('click', (e) => {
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
  } else if (act === 'leave') lyPlaceChange({ id: a.dataset.lid, remove: [cur.id] });
});
$('#detail').addEventListener('change', (e) => {
  if (e.target.id === 'lyJoin' && e.target.value && cur) lyPlaceChange({ id: e.target.value, add: [cur.id] });
});
lyRenderState();
lyRenderView();

// ahm:legacy-start
// ---- notes of a layer, a border, a route or a river: one list, one form (actions.js has noteList and noteForm), shared by the four tabs ----
/** What kind of owner this is, for the texts. */
const lyNoteWhat = (o) => (typeof isRiver === 'function' && isRiver(o) ? 'river' : typeof isRoute === 'function' && isRoute(o) ? 'route' : o.geometry ? 'border' : 'layer');
/** Draws the notes of one owner into `host`; the caller says whether the reader can edit. Returns how many notes there are for the language. */
function lyNotes(host, owner, { can, l }) {
  const ns = layerNotes
    .filter((n) => n.layer === owner.id && (!l || n.lang === l))
    .sort((a, b) => dateKey(a.date) - dateKey(b.date) || a.title.localeCompare(b.title));
  noteList(host, {
    key: owner.id,
    items: ns.map((n) => ({ id: n.id, title: n.title, lang: n.lang, when: n.date ? dateText(n.date) : '', text: n.text })),
    can,
    edit: (id) => lyNoteForm(owner, layerNotes.find((n) => n.id === id), host),
    del: (id, row) => lyDeleteNote(owner, layerNotes.find((n) => n.id === id), row),
  });
  return ns.length;
}
/** Draws every view that shows notes of a layer, border, route or river again. */
function lyNotesRedraw() {
  lyRender();
  update();
  if (typeof shRenderView === 'function') shRenderView(); // the card of a border or a river shows its notes
  if (typeof rtRenderView === 'function') rtRenderView();
}
/** Opens the note form (s046) in the notes list `host` of the open card: in place of the note, or at the end for a new one. */
function lyNoteForm(owner, note, host) {
  if (host.querySelector('form')) return noteFocus(host.querySelector('form')); // one form at a time
  noteOpenIn(host, {
    title: (note ? 'Edit note' : 'New note') + ' · ' + lyName(owner, $('#lang').value),
    note,
    save: async (n) => {
      await postJSON(AHM_CONFIG.url.layerSave, { layer_note: { layer_id: owner.id, note: n } });
      await lyReload();
      lyNotesRedraw();
    },
    cancel: lyNotesRedraw,
  });
}
/** The notes list of the card that holds the button `b` (the "Add note" button sits next to it). */
const lyNoteHost = (b) => b.closest('[data-detail], .bd-card, .rt-card, .ex-card, li').querySelector('[data-notes]');
/** Delete one note of a layer, border, route or river, after the confirm modal (the text is added here, like overlays.js does for delete-overlay). */
async function lyDeleteNote(owner, note, row) {
  if (!note || !row) return;
  const what = lyNoteWhat(owner);
  if (!(await noteAsk(row, `Delete the note “${note.title}”? It is removed from this ${what}. A copy is archived.`))) return;
  try {
    await postJSON(AHM_CONFIG.url.layerSave, { layer_note_delete: { layer_id: owner.id, id: note.id } });
    await lyReload();
    lyNotesRedraw();
    dialogs.toast('Note deleted.');
  } catch (e) {
    dialogs.toast(e.message, 'error');
  }
}
/** The "add the new place to layers" boxes of the new-place dialog (the layers of the open view start ticked). */
function lyDlgLayers() {
  const l = $('#lang').value,
    ctx = [...(lyState.open ? [lyState.open] : []), ...lyState.only],
    box = $('#dLayersPlace'),
    items = layers.map((x) => ({ id: x.id, name: lyName(x, l) })).sort((a, b) => a.name.localeCompare(b.name));
  box.hidden = !items.length;
  box.querySelector('[data-lylist]').replaceChildren(...pfLayerRows(items, ctx));
}
const lyDlgChecked = () => [...document.querySelectorAll('#dLayersPlace input:checked')].map((i) => i.value);
// ahm:legacy-end
