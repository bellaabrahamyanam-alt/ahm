// The drawing tool and the form of a border or river: start, follow, cancel. Uses the classic scripts.
// bridge.js puts the names on window for shapes.js, the other tab and the map events.
import { drawOutline, fitOutline, previewOutline } from '../../effects.borders.js';

export function shOpenForm(f) {
  if (!shSend('form', { id: f.id || f.prevId, mode: f.prevId ? 'version' : f.id ? 'edit' : 'new' })) return;
  sh.record = f;
  const { node, refs, inline } = window.bdForm.build(f); // tabs/borders
  sh.formRefs = refs;
  sh.full = inline ? null : node;
  if (inline) {
    // s007: editing happens inside the open card; Save / Cancel take the pinned slot of Add border
    sh.formNode = node;
    shView(null);
    shRenderList();
    const row = $(`#shList li[data-sid="${f.id}"]`);
    if (row) row.scrollIntoView({ block: 'start' });
  } else shView(node);
  tab(sh.mode === 'rivers' ? 'rivers' : 'shapes');
  const n = $('#shForm [data-value="name"]');
  if (n) n.focus({ preventScroll: true });
}
export function shCancelForm() {
  if (!sh.form) return;
  const back = sh.form.prevId;
  shSend('discard');
  sh.formNode = null;
  shRenderAdd();
  previewOutline(null);
  shRenderView();
  if (back && shapeById(back)) shOpen(back);
}
export function shStartDraw(kind, existing, version = null) {
  sh.river.clicks = [];
  sh.river.bad = null;
  sh.river.msg = '';
  const part = sh.mode === 'rivers' && sh.river.part && kind === 'line' && !existing;
  sh.river.part = false;
  shCancelForm();
  if (window.rts?.draw) rtCancelDraw();
  if (sh.draw) sh.draw.ctl.remove();
  sh.tool = null;
  if (!shSend(version ? 'newVersion' : existing ? 'redraw' : 'draw', { id: version ? version.prevId : existing?.id, path: true })) return;
  shRenderList();
  shRenderView();
  previewOutline(null);
  const coords = existing ? geomToDraw(existing.geometry) : [],
    ctl = drawOutline({ kind, coords, expand: shRiverLeg }, (g) => shDrawSync(g));
  sh.tool = { mode: sh.state.mode, kind, id: sh.state.mode === 'edit' ? existing.id : null, version, part, ctl };
  shPush();
  shRenderAdd();
  if (part) shRiverPaint(); // the found rivers stay on the map while a part of them is drawn
  if (existing) fitOutline(bboxCorners(shBox(existing)));
}
/** The point count, the error and the Finish button of the drawing panel follow the outline. */
export function shDrawSync(g) {
  const d = sh.draw;
  if (d && d.part) return rvDrawSync(g); // tabs/borders/river.screen.js
  if (d) window.bdOver?.status({ count: d.ctl.points().length, complete: !!g, kind: d.kind });
}
export function shCancelDraw() {
  const d = sh.draw;
  if (!d) return;
  d.ctl.remove();
  shSend('cancel'); // to the card the line came from, if any
  const back = sh.state.id;
  shPush();
  shRenderAdd();
  if (back && shapeById(back)) shOpen(back);
}
