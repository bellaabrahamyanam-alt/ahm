// View state of the Routes tab. Written only by commands.js.
import { createSignal } from 'solid-js';

// The drawing panel. view and add say which parts show.
export const [panel, setPanel] = createSignal({
  view: false,
  add: false,
  mode: 'new',
  info: '',
  short: true,
  need: false,
  noRoad: false,
  roads: false,
});

export const [rows, setRows] = createSignal([]); // the list; the open row carries its card

export const [shown, setShown] = createSignal(false); // routes.js says when the finder belongs in the list
export const [error, setError] = createSignal({ text: '', field: null }); // field: 'from' | 'to'
export const [found, setFound] = createSignal(null); // { sub, noPath, count, ways, pick }
