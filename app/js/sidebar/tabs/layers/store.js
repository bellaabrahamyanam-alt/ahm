// View state of the Layers tab. Written only by commands.js.
import { createSignal } from 'solid-js';
import { start } from '../../logic/machine.mjs';

export const [state, setState] = createSignal(start); // the machine value the shared Tab reads
export const [version, setVersion] = createSignal(0); // bumped when the classic data or the filters change
export const [query, setQuery] = createSignal('');
export const [category, setCategory] = createSignal('');
export const [pickQuery, setPickQuery] = createSignal('');
export const [expanded, setExpanded] = createSignal([]); // ids of the layers whose places are all listed
export const [problem, setProblem] = createSignal(''); // the error line of the open card or of the pick view
export const [form, setForm] = createSignal(null); // the model of the open form
export const [descriptions, setDescriptions] = createSignal([]); // the description rows of the open form
export const [formError, setFormError] = createSignal('');
export const [useColor, setUseColor] = createSignal(false); // the "Use a colour" box
export const [colour, setColour] = createSignal(null); // the swatch or own colour of the open form, see logic/colour.mjs
