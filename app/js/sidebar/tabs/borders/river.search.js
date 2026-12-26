// Finding a river by name and following it between two clicks. The state is `sh.river` of the classic scripts.
import { previewOutline, riverNameAt } from '../../effects.borders.js';
import { legacy } from './legacy.js';
import { nearestSection, waterways } from './logic/river.mjs';

const state = () => legacy.search.state();
const say = (text) => legacy.search.message(text);
const view = () => legacy.search.view();

/** Finds rivers by name on OpenStreetMap: several can come back. They are only shown and used by the drawing tool, never saved. */
export async function find(text) {
  const rv = state(),
    q = (text || '').trim();
  if (!q) return;
  rv.q = q;
  rv.status = 'busy';
  say('Searching…');
  view();
  try {
    rv.res = waterways(await legacy.search.geocode(q));
    rv.lines = rv.res.map((r) => r.geometry);
    rv.status = rv.res.length ? 'done' : 'none';
    show(null);
    say(rv.lines.length ? '' : 'No river line found. Try another spelling.');
  } catch (e) {
    rv.status = 'down';
    say(e.message);
  }
  view();
}

/** The found rivers that are switched on, on the map as a blue draft. */
export function paint() {
  const rv = state();
  previewOutline(legacy.search.draft(rv.lines.filter((_, i) => rv.shown.has(i))));
}

/** Shows one found river (index) or all of them (null). */
export function show(index) {
  const rv = state();
  rv.shown = new Set(index == null ? rv.lines.map((_, k) => k) : [index]);
  paint();
  view();
}

export const cut = (a, b) => nearestSection(state().res, a, b, legacy.search.section);

/** The points of the river between two clicks; the drawing tool asks for every click after the first. */
export async function leg(a, b) {
  const rv = state();
  if (!rv.on || !legacy.search.drawingLine()) return null;
  let best = cut(a, b);
  if (!best) {
    // no river loaded near these clicks: find the one the base map has under them; its name is told, so a wrong river is seen
    const name = riverNameAt(a) || riverNameAt(b);
    if (name) {
      say(`Looking for ${name}…`);
      await find(name);
      best = cut(a, b);
    }
  }
  if (!best) {
    rv.bad = { at: b.join() };
    say('No river found at these two points: a straight line was used. Click right on the river, or type its name above.');
    return null;
  }
  rv.bad = null;
  rv.from = best.name.split(',')[0];
  rv.clicks.push(a, b); // only a click that got a section is dropped from the line at the end
  rv.msg = `River section of ${best.km.toFixed(1)} km (${best.name}).`;
  say(`${rv.msg} Click again to continue along it, or Finish.`);
  return best.coords;
}
