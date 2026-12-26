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

export const [shown, setShown] = createSignal(false); // the list says when the finder belongs in it
export const [error, setError] = createSignal({ text: '', field: null }); // field: 'from' | 'to'
export const [ends, setEnds] = createSignal({ from: '', to: '' }); // the finder inputs, as the last command saw or set them
export const [placeNames, setPlaceNames] = createSignal([]); // offered in every place input
export const [busy, setBusy] = createSignal(false); // the form is being saved
export const [problem, setProblem] = createSignal(''); // the error line of the open card or form
export const [found, setFound] = createSignal(null); // { sub, noPath, count, ways, pick }

export const [form, setForm] = createSignal(null); // the model of the open form
export const [view, setView] = createSignal({
  view: 'list', // 'list' | 'draw' | 'form'
  intro: true,
  search: true,
  types: false,
  chips: [],
  count: 0,
  rest: '',
  loading: true,
  error: '',
  list: false,
  none: false,
  nomatch: false,
});
