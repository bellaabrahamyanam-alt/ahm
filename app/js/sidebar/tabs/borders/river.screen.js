// The Rivers tab: what it draws differently from Borders (its states, footer, add panel and river part drawing).
// The list, card, form and drawing tool are shared with sidebar/shapes.js.
import { drawRiver, onDrawCancel } from '../../effects.borders.js';

const rvs = {
  del: null, // id of the river whose delete bar is up
  list: {}, // which state the list shows (RiverStates.jsx)
};
const isOn = () => typeof kit !== 'undefined' && !!$('#rvSel');
const selectionOpen = () => isOn() && !!window.rvSelect?.open(); // tabs/borders: the selection tool

/** shSetMode(): the Rivers tab is entered or left. */
export function mode(m) {
  if (!isOn()) return;
  $('#tab-shapes').classList.toggle('rv-on', m === 'rivers');
  rvs.del = null;
}
/** The delete bar of a river: its id, or null. */
export const deleting = () => rvs.del;
export const setDeleting = (id) => {
  rvs.del = id;
};
/** Another card opens or closes: the selection card and the delete bar give way. */
export function resetFoot() {
  rvs.del = null;
  if (sh.open) window.rvSelect?.close();
  shRenderAdd();
}

// ---- the list: empty, loading, error, no result ----
export function listState(rows, all) {
  if (!isOn() || !window.rvWords) return; // dist/ui.js has not run yet: its bridge renders the list again
  const sel = selectionOpen();
  // ui.js reports a failed start through rtFail()
  rvs.list = window.rvWords.states({ loaded: sh.loaded, error: typeof rts !== 'undefined' ? rts.loadError : '', rows, all, selecting: sel });
  window.rvStates?.(rvs.list);
  $('#tab-shapes').classList.toggle('rv-none', sh.loaded && !all && !sel);
}
// ---- the footer and the add panel (s079, s103) ----
/** The Rivers tab's part of shRenderAdd(): the add panel, or the pinned footer under the list. */
export function renderAdd() {
  if (!isOn()) return;
  if (sh.adding) {
    window.bdFoot?.clear();
    window.rvSelect?.close();
    if (!window.bdOver) return; // ui.js is not there yet
    shView(window.bdOver.show(sh.state, window.shTabs.rivers));
    $('#shRvQ').value = sh.river.q;
    return renderFind();
  }
  shView(null);
  const river = sh.open && shapeById(sh.open),
    deleting = !!river && rvs.del === river.id,
    selecting = !deleting && selectionOpen();
  window.bdFoot?.add(window.shTabs.rivers, {
    canEdit: shCan(),
    card: !!river,
    selecting,
    deleting: deleting ? { more: !!shapeVersions(river).length || layerNotes.some((n) => n.layer === river.id) } : null,
  });
  if (selecting) window.rvSelect?.render();
}
/** The state of the search and what it found. */
export function renderFind() {
  if (!isOn() || !window.rvWords) return;
  const rv = sh.river,
    done = rv.status === 'done',
    found = done ? window.rvWords.found(rv.res, rv.shown, rv.res.map((r) => geomLengthKm(r.geometry))) : [];
  window.rvPanel?.show({
    status: rv.status || '',
    found,
    shown: found.filter((x) => x.on),
    large: done && rv.res.some((r) => geomCount(r.geometry) > IMPORT_POINTS),
    can: shCan(),
  });
}

// ---- drawing a river part (s104) ----
export function renderDraw() {
  shView(window.bdOver.show(sh.state, window.shTabs.rivers, sh.draw));
  drawSync(sh.draw.ctl.getGeometry());
}
/** The point was moved after "not on the same river": if the river now joins the two points, the section replaces the straight line. */
function repair() {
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
  restartDraw([...pts.slice(0, -1), ...cut.coords, last]);
  return true;
}
/** The drawing tool again, with these points ([] = start again). */
export function restartDraw(coords) {
  sh.draw.ctl.remove();
  sh.draw.ctl = drawRiver(coords, shRiverLeg, (g) => shDrawSync(g));
  shRiverPaint();
  drawSync(sh.draw.ctl.getGeometry());
}
export function drawSync(g) {
  const d = sh.draw,
    err = $('#rvDrawErr');
  if (!d || !err) return;
  if (repair()) return;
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
    river: rv.from || (shown ? window.rvWords.short(shown) : ''),
    msg: rv.msg,
    complete: !!g,
  });
}

/** The events that reach the classic script's part of the tab; called once by the bridge. */
export function listen() {
  onDrawCancel(() => (sh.river.bad = null));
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
  // invoker commands, for browsers without them: one delegated handler
  if (!('commandForElement' in HTMLButtonElement.prototype))
    $('#tab-shapes').addEventListener('click', (e) => {
      const b = e.target.closest('button[commandfor][command="toggle-popover"]');
      if (!b || b.popoverTargetElement) return; // popovertarget already does it
      document.getElementById(b.getAttribute('commandfor'))?.togglePopover();
    });
}
