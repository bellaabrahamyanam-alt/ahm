// View state of the Routes tab. Written only by commands.js.
import { createSignal } from 'solid-js';
import { start } from '../../logic/machine.mjs';
import { screen } from './logic/screen.mjs';

// The drawing panel.
export const [panel, setPanel] = createSignal({
  mode: 'new',
  info: '',
  short: true,
  need: false,
  noRoad: false,
  roads: false,
});

export const [rows, setRows] = createSignal([]); // the list; the open row carries its card

export const [error, setError] = createSignal({ text: '', field: null }); // field: 'from' | 'to'
export const [ends, setEnds] = createSignal({ from: '', to: '' }); // the texts of the finder inputs
export const [finderOpen, setFinderOpen] = createSignal(true); // the fold of the path finder
export const [placeNames, setPlaceNames] = createSignal([]); // offered in every place input
export const [busy, setBusy] = createSignal(false); // the form is being saved
export const [problem, setProblem] = createSignal(''); // the error line of the open card or form
export const [found, setFound] = createSignal(null); // { sub, noPath, count, ways, pick }

export const [form, setForm] = createSignal(null); // the model of the open form
// What the classic scripts know now, and the state the screen shows: written together on each refresh.
export const [facts, setFacts] = createSignal({
  state: start, // the machine value the shared Tab reads
  canEdit: false,
  loaded: false,
  loadError: '',
  card: false, // the route of the open card exists
  total: 0,
  count: 0, // routes the filters leave
  chips: [],
});

/** Which parts show: derived, never stored. */
export const parts = () => screen(facts().state, { ...facts(), result: !!found() && finderOpen() });
/** The path finder belongs in the list: there are routes to chain and no card is open. */
export const finderShown = () => {
  const { loaded, loadError, total, card } = facts();
  return loaded && !loadError && total > 0 && !card;
};
