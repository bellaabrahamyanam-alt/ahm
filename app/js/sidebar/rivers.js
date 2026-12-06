// The Rivers tab (frames s078, s079, s101, s103-s108): what it draws differently from Borders. The list, the card, the form and the
// drawing tool are shared with sidebar/shapes.js; the markup is static in app/index.html (regions tab-rivers and tpl-rivers).
const rvs = {
  del: null, // id of the river whose delete bar is up
  allSel: false, // the whole selection is listed (not only the first RV_SEL_ROWS)
  adding: false, // the selected base-map rivers are being saved
};
const RV_SEL_ROWS = 3;
const RV_SEARCH_DOWN = 'down';
const rvOn = () => typeof kit !== 'undefined' && !!$('#rvCard');
const rvShort = (r) => r.name.split(',')[0].trim();
const rvCardOpen = () => rvOn() && !$('#rvCard').hidden;

/** shSetMode(): the Rivers tab is entered or left. */
function rvMode(m) {
  if (!rvOn()) return;
  $('#tab-shapes').classList.toggle('rv-on', m === 'rivers');
  rvs.del = null;
  rvs.adding = false;
  rvOpenSel(false);
  const tool = $('#rvTool');
  tool.hidden = m !== 'rivers';
}
/** Another card opens or closes: the selection card and the delete bar give way. */
function rvResetFoot() {
  rvs.del = null;
  if (sh.open) rvOpenSel(false);
  shRenderAdd();
}

// ---- the list: empty, loading, error, no result ----
function rvListState(rows, all) {
  if (!rvOn()) return;
  const failed = !sh.loaded && typeof rts !== 'undefined' && !!rts.loadError, // ui.js reports a failed start through rtFail()
    none = sh.loaded && !all,
    sel = rvCardOpen();
  kit.show($('#rvLoading'), !sh.loaded && !failed);
  kit.show($('#rvLoadErr'), failed);
  kit.show($('#rvEmpty'), none && !sel);
  kit.show($('#rvNone'), sh.loaded && !!all && !rows && !sel);
  $('#tab-shapes').classList.toggle('rv-none', none && !sel);
  $('#shTypes').hidden = RIVER_TYPE_LIST.length < 2; // one river type: nothing to filter by
}
$('#rvReset').addEventListener('click', () => {
  $('#shQ').value = '';
  sh.modes.rivers.q = '';
  sh.types.clear();
  searchFieldSync();
  shRefresh();
});
$('#rvRetry').addEventListener('click', () => location.reload()); // the first load failed: places and layers are missing too

// ---- select rivers (s101) ----
function rvOpenSel(on) {
  if (!rvOn()) return;
  const card = $('#rvCard');
  if (card.hidden === !on) return;
  card.hidden = !on;
  card.open = on;
  $('#rvTool').setAttribute('aria-pressed', String(on));
  $('#tab-shapes').classList.toggle('rv-selecting', on);
  if (!on && sh.boxOn) AHM.map.selectBox(false), (sh.boxOn = false);
}
function rvToggleSel(on) {
  if (on) {
    sh.adding = false;
    if (sh.open) shClose();
  }
  rvOpenSel(on);
  if (on) rvRenderMode(true); // Rectangle | Area name opens on the rectangle (s101)
  rvRenderSel();
  rvRenderAreas();
  shRenderList();
  shRenderAdd();
}
$('#rvTool').addEventListener('click', () => rvToggleSel($('#rvCard').hidden));
$('#rvEmptySel').addEventListener('click', () => rvToggleSel(true));
// the fold closed by its own header
$('#rvCard').addEventListener('toggle', () => !$('#rvCard').open && !$('#rvCard').hidden && rvToggleSel(false));
/** Rectangle | Area name. The rectangle tool itself is switched by shapes.js (#rvBox). */
function rvRenderMode(rect = sh.boxOn || $('#rvBox').getAttribute('aria-pressed') === 'true') {
  if (!rvOn()) return;
  $('#rvBox').setAttribute('aria-pressed', String(rect));
  $('#rvByArea').setAttribute('aria-pressed', String(!rect));
  kit.show($('#rvRectPane'), rect);
  kit.show($('#rvArea'), !rect);
  kit.show($('#rvAreaRes'), !rect);
  kit.show($('#rvInsideRow'), rect || $('#rvInside').checked); // a ticked box stays in sight: it applies to areas too
  $('#rvRectHint').textContent = sh.boxOn ? 'Drag on the map: every river that touches the rectangle is added. Esc cancels.' : 'Press Rectangle, then drag on the map: every river that touches it is added.';
}
$('#rvBox').addEventListener('click', () => rvRenderMode(true));
$('#rvByArea').addEventListener('click', () => {
  if (sh.boxOn) AHM.map.selectBox(false), (sh.boxOn = false);
  rvRenderMode(false);
  $('#rvArea').focus();
});
function rvRenderAreas() {
  if (!rvOn()) return;
  kit.list($('#rvAreaRes'), rvAreaMatches($('#rvArea').value), 't-rv-area', (b, a) => {
    kit.fill(b, { name: a.name, kind: a.kind.toLowerCase() });
    b.dataset.area = a.id;
    b.classList.toggle('btn-primary', sh.rpick === a.id);
    b.setAttribute('aria-pressed', String(sh.rpick === a.id));
  });
}
/** The selected rivers of the base map that are not saved under the same name yet. */
function rvToAdd() {
  const own = new Set(shapes.filter(isRiver).flatMap((s) => s.names.map((n) => norm(n.name))));
  return [...sh.rsel].filter((id) => rvIsBase(id) && !own.has(norm(sh.rbase.get(id).name))).map((id) => sh.rbase.get(id));
}
function rvRenderSel() {
  if (!rvOn()) return;
  const all = rvSelection();
  if (all.length <= RV_SEL_ROWS) rvs.allSel = false;
  kit.list($('#rvSelList'), rvs.allSel ? all : all.slice(0, RV_SEL_ROWS), 't-rv-selrow', (li, r) => {
    li.dataset.sid = r.id;
    kit.fill(li, { name: r.name });
    li.querySelector('b').title = r.name;
    kit.show(li.querySelector('[data-base]'), r.base);
    li.querySelector('[data-rvdel]').dataset.rvdel = r.id;
    li.classList.toggle('rv-click', !r.base);
  });
  const rest = all.length - RV_SEL_ROWS;
  kit.show($('#rvMore'), rest > 0);
  $('#rvMore').textContent = rvs.allSel ? 'Show fewer' : `+ ${rest} more`;
  $('#rvOnly').setAttribute('aria-pressed', String(sh.rOnly));
  $('#rvOnly').title = sh.rOnly ? 'Show all rivers' : 'Show only these';
  $('#rvOnly').setAttribute('aria-label', $('#rvOnly').title);
  [$('#rvOnly'), $('#rvZoom'), $('#rvClear')].forEach((b) => (b.disabled = !all.length));
  rvRenderMode();
  rvRenderSelFoot();
}
$('#rvMore').addEventListener('click', () => {
  rvs.allSel = !rvs.allSel;
  rvRenderSel();
});
$('#rvInside').addEventListener('change', () => rvRenderMode());
function rvRenderSelFoot() {
  const b = $('#shAdd [data-rvact="addsel"]');
  if (!b) return;
  const n = rvToAdd().length;
  kit.fill(b, { label: rvs.adding ? 'Adding…' : `Add ${n} river${n === 1 ? '' : 's'}` });
  b.disabled = !n || rvs.adding;
  b.hidden = !shCan();
}
/** Saves the selected base-map rivers as rivers of this map (one shape each, the course simplified like an imported file). */
async function rvAddSelected() {
  const list = rvToAdd(),
    lang = languages.some((l) => l.code === 'en') ? 'en' : languages[0].code;
  if (!list.length || rvs.adding) return;
  rvs.adding = true;
  rvRenderSelFoot();
  let n = 0;
  try {
    for (const r of list) {
      await shCreate({ names: [{ lang, name: r.name.slice(0, 200) }], type: RIVER_TYPE_LIST[0], date_from: null, date_to: null, source: '', geometry: simplifyGeometry(r.geometry) });
      sh.rsel.delete(r.id);
      n++;
    }
  } catch (e) {
    dialogs.toast(`Added ${n} of ${list.length} rivers. ${e.message}`, 'error');
  }
  rvs.adding = false;
  await shReload();
  rvSync();
  if (n === list.length) {
    dialogs.toast(`Added ${n} river${n === 1 ? '' : 's'}.`, 'ok');
    rvToggleSel(false);
  }
}

// ---- the footer and the add panel (s079, s103) ----
/** The Rivers tab's part of shRenderAdd(): the add panel, or the pinned footer under the list. */
function rvRenderAdd(box) {
  if (!rvOn()) return;
  if (sh.adding) {
    box.textContent = '';
    rvOpenSel(false);
    shView(kit.tpl('t-rv-add'));
    $('#shRvQ').value = sh.river.q;
    return rvRenderFind();
  }
  shView(null);
  const river = sh.open && shapeById(sh.open);
  if (rvs.del && river && river.id === rvs.del) {
    const bar = kit.tpl('t-rv-delbar'),
      more = shapeVersions(river).length || layerNotes.some((n) => n.layer === river.id);
    kit.fill(bar, { body: more ? 'This version is removed from the map. Other versions and note files stay on the server. Layers stay.' : 'Its saved parts, versions and notes are removed. Layers stay.' });
    return box.replaceChildren(bar);
  }
  if (rvCardOpen()) {
    box.replaceChildren(kit.tpl('t-rv-selfoot'));
    return rvRenderSelFoot();
  }
  if (!shCan() && river) return box.replaceChildren(); // s106: the card of a visitor has no footer
  const b = kit.tpl('t-rv-addbtn');
  kit.fill(b, { label: shCan() ? 'Add river' : 'Find a river' });
  kit.show(b.querySelector('svg'), shCan());
  box.replaceChildren(b);
}
/** The state of the search and what it found. */
function rvRenderFind() {
  if (!rvOn() || !$('#rvFindForm')) return;
  const rv = sh.river,
    done = rv.status === 'done',
    found = done ? rv.res.map((r, i) => ({ id: i, r })) : [],
    shown = found.filter((x) => rv.shown.has(x.id));
  kit.show($('#rvAddHint'), !rv.status || done);
  kit.show($('#rvBusy'), rv.status === 'busy');
  kit.show($('#rvNothing'), rv.status === 'none');
  kit.show($('#rvDown'), rv.status === RV_SEARCH_DOWN);
  kit.show($('#rvLarge'), done && rv.res.some((r) => geomCount(r.geometry) > IMPORT_POINTS));
  kit.show($('#rvFoundSec'), done);
  kit.show($('#rvOnSec'), shown.length > 0);
  kit.show($('#rvPartSec'), shCan() && shown.length > 0);
  kit.show($('#rvOr'), shCan() && rv.status !== 'busy');
  kit.show($('#rvViewOnly'), !shCan());
  $('#rvFoundN').textContent = `Found · ${found.length}`;
  $('#rvOnN').textContent = `On the map, not saved · ${shown.length}`;
  kit.list($('#shRvRes'), found, 't-rv-res', (li, { id, r }) => {
    li.dataset.i = id;
    const kind = r.kind && r.kind !== 'waterway' ? r.kind[0].toUpperCase() + r.kind.slice(1) : 'River',
      region = r.name.split(',').slice(1).map((x) => x.trim()).slice(-2).join(', '),
      km = geomLengthKm(r.geometry);
    kit.fill(li, { name: rvShort(r), sub: [kind, region, `${km < 10 ? km.toFixed(1) : Math.round(km)} km`].filter(Boolean).join(' · ') });
    li.title = r.name;
    li.querySelector('[data-rvact="show"]').setAttribute('aria-pressed', String(rv.shown.has(id)));
  });
  kit.list($('#rvShown'), shown, 't-rv-shown', (li, { id, r }) => {
    li.dataset.i = id;
    kit.fill(li, { name: rvShort(r) });
  });
}

// ---- drawing a river part (s104) ----
function rvRenderDraw() {
  const p = kit.tpl('t-rv-draw');
  p.querySelector('#shRiverOn').checked = sh.river.on;
  shView(p);
  rvDrawSync(sh.draw.ctl.getGeometry());
}
/** The point was moved after "not on the same river": if the river now joins the two points, the section replaces the straight line. */
function rvRepair() {
  const rv = sh.river,
    d = sh.draw,
    pts = d.ctl.points(),
    last = pts[pts.length - 1];
  if (!rv.bad || !rv.on || pts.length < 2 || last.join() === rv.bad.at) return false;
  const prev = pts[pts.length - 2],
    cut = shRiverCut(prev, last);
  if (!cut) return (rv.bad.at = last.join()), false;
  rv.bad = null;
  rv.from = cut.name.split(',')[0];
  rv.msg = `River section of ${cut.km.toFixed(1)} km (${cut.name}).`;
  rv.clicks.push(prev, last);
  rvRestartDraw([...pts.slice(0, -1), ...cut.coords, last]);
  return true;
}
/** The drawing tool again, with these points ([] = start again). */
function rvRestartDraw(coords) {
  sh.draw.ctl.remove();
  sh.draw.ctl = AHM.map.drawShape({ kind: 'line', coords, expand: shRiverLeg }, (g) => shDrawSync(g));
  shRiverPaint();
  rvDrawSync(sh.draw.ctl.getGeometry());
}
function rvDrawSync(g) {
  const d = sh.draw,
    err = $('#rvDrawErr');
  if (!d || !err) return;
  if (rvRepair()) return;
  const rv = sh.river,
    pts = d.ctl.points(),
    n = pts.length;
  if (n < 2) (rv.bad = null), (rv.msg = '');
  const bad = rv.on && !!rv.bad && n > 1,
    first = n ? shRiverCut(pts[0], pts[0]) : null,
    shown = rv.res.find((_, i) => rv.shown.has(i)),
    river = rv.from || (shown ? rvShort(shown) : ''),
    p = err.closest('.rv-view');
  kit.fill(p.querySelector('.rv-banner'), { sub: !rv.on ? 'Click the map to add the points of the line.' : `${river ? river + ' · the' : 'The'} line follows the river between your points.` });
  kit.fill(p.querySelector('.rv-steps'), {
    t1: n ? 'Start point set' : 'Click near the start',
    s1: !n ? 'Drag a point to move it. Right-click removes it. Esc cancels.' : !rv.on ? 'Free point.' : first ? `Snapped to the ${first.name.split(',')[0]}.` : 'The river is looked up at your next click.',
    t2: n > 1 && !bad ? 'End point set' : 'Click near the end',
    s2: n > 1 && !bad ? `${rv.msg ? rv.msg + ' ' : ''}Click again to continue, or Finish.` : n ? 'Drag a point to move it. Right-click removes it. Esc cancels.' : '',
  });
  p.querySelectorAll('[data-step]').forEach((li) => {
    const k = +li.dataset.step,
      done = n >= k && !(bad && k === 2); // a point off the river does not set the end
    li.classList.toggle('rv-done', done);
    li.classList.toggle('rv-cur', !done && (bad ? k === 2 : n === k - 1));
  });
  kit.fill(err, { err: 'The two points are not on the same river. Move the last point.' });
  err.hidden = !bad;
  p.querySelector('[data-shadd="undo"]').disabled = !n;
  p.querySelector('[data-rvact="restart"]').disabled = !n;
  $('#shFinish').disabled = !g || bad;
}
AHM.on('draw:cancel', () => (sh.river.bad = null));

// ---- the river card (s105, s106) ----
/** Changes the shared card of shCardBody() into the river card. */
function rvCard(c, s, { free, notes, osm }) {
  const l = $('#lang').value,
    can = shCan(),
    q = (x) => c.querySelector(x);
  c.classList.add('rv-in');
  const del = q('[data-shact="delete"]');
  delete del.dataset.shact;
  del.dataset.rvact = 'delete';
  del.title = 'Delete this river';
  del.setAttribute('aria-label', del.title);
  q('[data-shact="editshape"] use').setAttribute('href', '#rv-pen');
  // every name with its language, the shown one first
  const main = shapeName(s, l),
    names = [...s.names].sort((a, b) => (b.name === main) - (a.name === main));
  q('[data-names]').replaceChildren(
    ...names.map((n) => {
      const x = kit.tpl('t-rv-name');
      kit.fill(x, { name: n.name, lang: n.lang });
      return x;
    })
  );
  kit.show(q('[data-names]'), true);
  c.querySelectorAll('[data-vlist] button').forEach((b) => b.textContent === 'no dates' && (b.textContent = 'whole period'));
  if (!can) {
    q('.bd-look').hidden = true;
    q('[data-layers]').closest('div:not(.bd-lyrow)').hidden = true;
  }
  const add = q('[data-addlayer]');
  if (!add.hidden) {
    const menu = kit.tpl('t-rv-layers');
    free.forEach((ly) => {
      const o = kit.tpl('t-rv-lyopt');
      kit.fill(o, { label: lyName(ly, l) });
      o.querySelector('button').dataset.lid = ly.id;
      menu.querySelector('#rvLyMenu').append(o);
    });
    add.replaceWith(menu);
  }
  if (can)
    c.querySelectorAll('[data-notes] [data-actions]').forEach((a, i) => {
      const x = kit.tpl('t-rv-notedel');
      x.dataset.id = notes[i].id;
      a.append(x);
    });
  q('[data-osm]').hidden = true;
  if (osm) {
    const credit = kit.tpl('t-rv-credit');
    credit.querySelector('[data-osmlink]').href = `https://www.openstreetmap.org/${osm[1]}/${osm[2]}`;
    c.append(credit);
  }
  if (!can) c.append(kit.tpl('t-rv-lock'));
}
// invoker commands, for browsers without them: one delegated handler
if (typeof globalThis.HTMLButtonElement !== 'undefined' && !('commandForElement' in globalThis.HTMLButtonElement.prototype))
  $('#tab-shapes').addEventListener('click', (e) => {
    const b = e.target.closest('button[commandfor][command="toggle-popover"]');
    if (!b || b.popoverTargetElement) return; // popovertarget already does it
    const t = document.getElementById(b.getAttribute('commandfor'));
    if (t) t.togglePopover();
  });
async function rvDeleteRiver() {
  const s = shapeById(rvs.del);
  if (!s) return;
  try {
    await postJSON(shUrl().shapeDelete, { id: s.id });
    rvs.del = null;
    shClose();
    await shReload();
    await lyReload();
  } catch (e) {
    shErr(e.message);
  }
}
async function rvAddToLayer(lid) {
  const s = shCur(),
    ly = lyById(lid);
  if (!s || !ly) return;
  try {
    await postJSON(shUrl().layerSave, { layer_members: { id: ly.id, add: [{ shape: s.id }], remove: [] } });
    await lyReload();
    shRenderList();
    shRenderView();
  } catch (e) {
    shErr(e.message);
  }
}
async function rvDeleteNote(id) {
  const s = shCur(),
    note = layerNotes.find((n) => n.id === id);
  if (!s || !note) return;
  dialogs.texts['delete-river-note'] ||= { title: (v) => `Delete the note “${v.name}”?`, body: () => 'It is removed from this river. A copy is archived.', ok: 'Delete', danger: true };
  if (!(await dialogs.confirm('delete-river-note', { name: note.title }))) return;
  try {
    await postJSON(shUrl().layerSave, { layer_note_delete: { layer_id: s.id, id } });
    await lyReload();
    shRenderList();
    shRenderView();
  } catch (e) {
    shErr(e.message);
  }
}

// ---- events ----
$('#tab-shapes').addEventListener('submit', (e) => {
  if (e.target.id !== 'rvFindForm') return;
  e.preventDefault();
  shRiverFind($('#shRvQ').value);
});
$('#tab-shapes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rvact]');
  if (!b) return;
  const a = b.dataset.rvact,
    i = +(b.closest('li[data-i]') || { dataset: {} }).dataset.i;
  if (a === 'addsel') rvAddSelected();
  else if (a === 'selcancel') {
    $('#rvClear').click();
    rvToggleSel(false);
  } else if (a === 'close') {
    sh.adding = false;
    AHM.map.showPreview(null);
    shRenderAdd();
  } else if (a === 'retry') shRiverFind(sh.river.q);
  else if (a === 'show') {
    shRiverShow(i);
    AHM.map.fitTo(bboxCorners(geomBBox(sh.river.lines[i])));
  } else if (a === 'unshow') {
    sh.river.shown.delete(i);
    shRiverPaint();
    rvRenderFind();
  } else if (a === 'drawpart' || a === 'freehand') {
    sh.river.on = a === 'drawpart';
    sh.river.part = a === 'drawpart';
    sh.river.from = '';
    shStartDraw('line');
  } else if (a === 'restart') {
    sh.river.clicks = [];
    sh.river.bad = null;
    rvRestartDraw([]);
  } else if (a === 'delete') {
    rvs.del = sh.open;
    shRenderAdd();
  } else if (a === 'keep') {
    rvs.del = null;
    shRenderAdd();
  } else if (a === 'dodelete') rvDeleteRiver();
  else if (a === 'addlayer') rvAddToLayer(b.dataset.lid);
  else if (a === 'delnote') rvDeleteNote(b.dataset.id);
});
