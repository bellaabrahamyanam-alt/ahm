// What a click saves: the look, the layers, the form, a finished drawing, a delete. Uses the classic scripts.
// bridge.js puts the names on window for shapes.js and the other modules of this tab.
import { previewLook, previewOutline } from '../../effects.borders.js';
import { riverLine, versionOf } from './logic/save.mjs';

/** Saves a look change at once (the map is already showing it). */
/** The card shows the saved colour at once: the ring goes on the swatch, or on the custom circle when no swatch has it. */
export function shMarkColour(s) {
  const col = String(s.color).toLowerCase(),
    radios = [...document.querySelectorAll('#shList [name="shSw"]')];
  radios.forEach((r) => (r.checked = r.value.toLowerCase() === col));
  const c = $('#shColor');
  if (c) ((c.value = s.color), c.parentElement.classList.toggle('ahm-on', !radios.some((r) => r.checked)));
}
export async function shStyle(s, patch) {
  const old = Object.fromEntries(Object.keys(patch).map((k) => [k, s[k]]));
  Object.assign(s, patch);
  shPush();
  setTimeout(() => previewLook(s.id, null), 500);
  try {
    await postJSON(shUrl().shapeSave, shBody(s));
    shErr('');
    if ('color' in patch) shMarkColour(s);
  } catch (e) {
    Object.assign(s, old);
    shPush();
    shRenderView();
    shErr(e.message);
  }
}
/** Puts the shown border into a layer, or takes it out (op = add | remove). */
export async function shLayerChange(s, lid, op) {
  try {
    await postJSON(shUrl().layerSave, { layer_members: { id: lid, [op]: [s.id] } });
    await lyReload();
    shRenderList();
    shRenderView();
  } catch (err) {
    shErr(err.message);
  }
}
/** A border asks in a dialog; a river in its footer (tabs/borders/river.commands.js). */
export async function shAskDelete(s) {
  if (!(await dialogs.confirm('delete', { name: shapeName(s, $('#lang').value) }))) return;
  try {
    await postJSON(shUrl().shapeDelete, { id: s.id });
    shSend('remove');
    history.replaceState(null, '', location.pathname + location.search);
    await shReload();
    await lyReload();
  } catch (err) {
    shErr(err.message);
  }
}
/**
 * A new version of a shape for another time (T-041), in one go: the outline opens in the drawing tool, you move the points, press Next, give
 * the dates (names and type are taken over) and save. The version we start from is not changed (except that it ends the day before, if asked).
 * An outline the tool cannot edit (several parts) is taken over as it is and only the details are asked.
 */
export function shStartVersion(s) {
  const kind = shapeKind(s.geometry),
    v = versionOf(s, kind, shNewUuid());
  if (!geomToDraw(s.geometry)) return shOpenForm({ ...v, geometry: s.geometry });
  shStartDraw(kind, s, v);
}
export async function shSaveForm() {
  const f = sh.form;
  try {
    const v = window.bdForm.read($('#shForm'), sh.formRefs);
    let id = f.id;
    if (id) {
      const s = shapeById(id);
      await postJSON(shUrl().shapeSave, shBody(s, v));
    } else {
      const d = shapeDefaults(v.type, f.kind),
        prev = f.prevId && shapeById(f.prevId);
      if (prev && !prev.series) await postJSON(shUrl().shapeSave, shBody(prev, { series: f.series })); // the shape the copy was made from joins the series first (T-041)
      id = (await postJSON(shUrl().shapeSave, { ...v, ...d, ...(f.look || {}), ...(f.series ? { series: f.series } : {}), source: f.source || '', geometry: f.geometry })).id;
      const end = prev && $('#shClosePrev') && $('#shClosePrev').checked ? versionEndBefore(prev, v.date_from) : null;
      if (end) await postJSON(shUrl().shapeSave, shBody(prev, { date_to: end }));
    }
    shSend('save', { id });
    sh.formNode = null;
    shRenderAdd();
    previewOutline(null);
    await shReload();
    shOpen(id, !f.id);
  } catch (e) {
    shErr(e.message);
  }
}
export async function shDiscard() {
  const d = sh.draw;
  if (d && window.shMachine.asks('cancel', sh.state, { count: d.ctl.points().length, askFrom: 1 })) {
    if (!shSend('ask')) return; // one question at a time
    dialogs.texts['discard-drawing'] = dialogs.texts['discard-drawing'] || { title: () => 'Discard this drawing?', body: () => 'The points you clicked are lost.', ok: 'Discard', danger: true };
    const ok = await dialogs.confirm('discard-drawing');
    shSend('answered');
    if (!ok) return;
  }
  shCancelDraw();
}
export async function shFinishDraw() {
  const d = sh.draw;
  let g = d.ctl.getGeometry();
  if (!g) return shDrawSync(g);
  const rv = sh.river;
  if (d.mode === 'new' && d.kind === 'line' && rv.on && rv.clicks.length) g = riverLine(g, d.ctl.points(), rv.clicks);
  if (!shSend('finish', { outline: g })) return;
  d.ctl.remove();
  if (d.mode === 'version') {
    shRenderAdd();
    previewOutline(g);
    return shOpenForm({ ...d.version, geometry: g });
  }
  if (d.mode === 'new') {
    shRenderAdd();
    previewOutline(g);
    return shOpenForm({ id: null, kind: d.kind, geometry: g, ...(sh.mode === 'rivers' ? { type: RIVER_TYPE_LIST[0] } : {}) });
  }
  try {
    await postJSON(shUrl().shapeSave, shBody(shapeById(d.id), { geometry: g }));
  } catch (e) {
    alert(e.message);
  }
  await shReload();
  shRenderAdd();
  shOpen(d.id);
}
