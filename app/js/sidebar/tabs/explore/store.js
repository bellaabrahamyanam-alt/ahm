// The state of the Explore tab. Written by commands.js.
import { createSignal } from 'solid-js';
import { start } from '../../logic/machine.mjs';
import { start as noPeriod } from './logic/period.mjs';

export const [state, setState] = createSignal(start); // the machine (docs/15)
export const [listed, setListed] = createSignal(null); // the last search: { found, query, lang, total } | null while loading
export const [version, setVersion] = createSignal(0); // data or filters changed: the views read the classic state again
export const [panelOpen, setPanelOpen] = createSignal(false); // the Filters panel
export const [sort, setSort] = createSignal('name');
export const [card, setCard] = createSignal(null); // the model of the open card; a new object draws a new card
export const [mode, setMode] = createSignal('inline'); // where the card is: 'inline' | 'dock' | 'full'
export const [closing, setClosing] = createSignal(false); // the card is folding
export const [fitted, setFitted] = createSignal({ longs: 0, folded: 0 }); // the long notes of the card
export const [noteEditing, setNoteEditing] = createSignal(false); // the note form is open in the card
export const [form, setForm] = createSignal(null); // the place form: { type: 'new' | 'edit', id, node } | null
export const [geo, setGeo] = createSignal(null); // other places: { state: 'busy' | 'none' | 'error' | 'rows', rows } | null
export const [mountain, setMountain] = createSignal(false); // the type of the form: a height instead of dates
export const [formError, setFormError] = createSignal('');
export const [period, setPeriod] = createSignal(noPeriod()); // the two ends of the Period filter and their format
