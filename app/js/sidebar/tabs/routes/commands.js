// The actions of the path finder.
import { flush } from 'solid-js';
import { fitWay, showWay } from '../../effects.routes.js';
import { legacy } from './legacy.js';
import { findView } from './logic/finder.mjs';
import { placeFor } from './logic/route.mjs';
import { found, setError, setFound, setPanel, setRows, setShown } from './store.js';

let ends = null; // [from id, to id] of the search on screen

const publish = (view) => {
  setFound(view);
  flush();
  showWay(view?.ways[view.pick]);
};
const search = (pick) => publish(findView(...ends, legacy.paths(...ends), pick, { ...legacy, dated: legacy.dated() }));
const fail = (text, field = null) => {
  setError({ text, field });
  flush();
};

export const show = (on) => {
  setShown(on);
  flush();
};
export const active = () => !!ends;
/** The period, the routes or the language changed: the way may be another one. */
export const run = () => ends && search(found()?.pick ?? 0);

/** Drops the search result (the inputs stay). */
export function forget() {
  ends = null;
  fail('');
  publish(null);
  legacy.render();
}

function placeIn(text, field, word) {
  const id = placeFor(text, legacy.keys(), legacy.norm);
  if (id === null)
    throw Object.assign(Error(`“${text.trim()}” is not a place of the map. Choose the ${word} from the list.`), { field });
  return id;
}

export function find(fromText, toText, fit = true) {
  fail('');
  try {
    const a = placeIn(fromText, 'from', 'start'),
      b = placeIn(toText, 'to', 'end');
    if (!a || !b) throw Object.assign(Error('Choose both places.'), { field: a ? 'to' : 'from' });
    if (a === b) throw Error('The start and the end are the same place.');
    ends = [a, b];
    search(0);
    legacy.render();
    if (fit && found()?.ways.length) fitWay(found().ways[found().pick]);
  } catch (e) {
    forget();
    fail(e.message, e.field);
  }
}

export function pickWay(pick) {
  if (!ends) return;
  search(pick);
  fitWay(found().ways[found().pick]);
}

export const openRoute = (id) => legacy.open(id);
export const toggled = () => legacy.render();

export function list(routes, openId) {
  setRows(routes.map((r) => legacy.row(r, r.id === openId)));
  flush();
}

/** Changes some fields of the drawing panel. */
export function draw(patch) {
  setPanel((now) => ({ ...now, ...patch }));
  flush();
}
