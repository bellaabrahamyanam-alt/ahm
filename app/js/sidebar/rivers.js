// The Rivers tab (frames s078, s079, s101, s103-s108): what it draws differently from Borders. The list, the card, the form and the
// drawing tool are shared with sidebar/shapes.js; the markup is static in app/index.html (regions tab-rivers and tpl-rivers).
const rvs = {
  del: null, // id of the river whose delete bar is up
  list: {}, // which state the list shows (RiverStates.jsx)
};
const RV_SEARCH_DOWN = 'down';
const rvOn = () => typeof kit !== 'undefined' && !!$('#rvSel');
const rvShort = (r) => r.name.split(',')[0].trim();
const rvCardOpen = () => rvOn() && !!window.rvSelect?.open(); // tabs/borders: the selection tool

/** shSetMode(): the Rivers tab is entered or left. */
function rvMode(m) {
  if (!rvOn()) return;
  $('#tab-shapes').classList.toggle('rv-on', m === 'rivers');
  rvs.del = null;
}
/** Another card opens or closes: the selection card and the delete bar give way. */
function rvResetFoot() {
  rvs.del = null;
  if (sh.open) window.rvSelect?.close();
  shRenderAdd();
}

// ---- the list: empty, loading, error, no result ----
function rvListState(rows, all) {
  if (!rvOn()) return;
  const failed = !sh.loaded && typeof rts !== 'undefined' && !!rts.loadError, // ui.js reports a failed start through rtFail()
    none = sh.loaded && !all,
    sel = rvCardOpen();
  rvs.list = { loading: !sh.loaded && !failed, failed, empty: none && !sel, none: sh.loaded && !!all && !rows && !sel };
  window.rvStates?.(rvs.list);
  $('#tab-shapes').classList.toggle('rv-none', none && !sel);
}
// the buttons of the states (tabs/borders/view/RiverStates.jsx): they come later than this script
$('#rvSel').addEventListener('click', (e) => {
  const id = e.target.closest('button')?.id;
  if (id === 'rvRetry') location.reload(); // the first load failed: places and layers are missing too
  else if (id === 'rvEmptySel') window.rvSelect?.show(true);
  else if (id === 'rvReset') {
    $('#shQ').value = '';
    sh.modes.rivers.q = '';
    sh.types.clear();
    searchFieldSync();
    shRefresh();
  }
});

// ---- the footer and the add panel (s079, s103) ----
/** The Rivers tab's part of shRenderAdd(): the add panel, or the pinned footer under the list. */
function rvRenderAdd() {
  if (!rvOn()) return;
  if (sh.adding) {
    window.bdFoot?.clear();
    window.rvSelect?.close();
    if (!window.bdPanel) return; // ui.js is not there yet
    shView(window.bdPanel.show(sh.state, window.shTabs.rivers));
    $('#shRvQ').value = sh.river.q;
    return rvRenderFind();
  }
  shView(null);
  const river = sh.open && shapeById(sh.open),
    deleting = !!river && rvs.del === river.id,
    selecting = !deleting && rvCardOpen();
  window.bdFoot?.add(window.shTabs.rivers, {
    canEdit: shCan(),
    card: !!river,
    selecting,
    deleting: deleting ? { more: !!shapeVersions(river).length || layerNotes.some((n) => n.layer === river.id) } : null,
  });
  if (selecting) window.rvSelect?.render();
}
/** The state of the search and what it found. */
function rvRenderFind() {
  if (!rvOn()) return;
  const rv = sh.river,
    done = rv.status === 'done',
    found = done
      ? rv.res.map((r, i) => {
          const kind = r.kind && r.kind !== 'waterway' ? r.kind[0].toUpperCase() + r.kind.slice(1) : 'River',
            region = r.name.split(',').slice(1).map((x) => x.trim()).slice(-2).join(', '),
            km = geomLengthKm(r.geometry);
          return { id: i, name: rvShort(r), title: r.name, sub: [kind, region, `${km < 10 ? km.toFixed(1) : Math.round(km)} km`].filter(Boolean).join(' · '), on: rv.shown.has(i) };
        })
      : [];
  window.rvPanel?.show({
    status: rv.status || '',
    found,
    shown: found.filter((x) => x.on),
    large: done && rv.res.some((r) => geomCount(r.geometry) > IMPORT_POINTS),
    can: shCan(),
  });
}

// ---- drawing a river part (s104) ----
function rvRenderDraw() {
  shView(window.bdPanel.show(sh.state, window.shTabs.rivers, sh.draw));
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
  const first = n ? shRiverCut(pts[0], pts[0]) : null,
    shown = rv.res.find((_, i) => rv.shown.has(i));
  window.bdGuide.show({
    count: n,
    follow: rv.on,
    bad: rv.on && !!rv.bad && n > 1,
    snapped: first ? first.name.split(',')[0] : '',
    river: rv.from || (shown ? rvShort(shown) : ''),
    msg: rv.msg,
    complete: !!g,
  });
}
AHM.on('draw:cancel', () => (sh.river.bad = null));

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
  if (a === 'close') {
    shLeaveAdding();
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
});
