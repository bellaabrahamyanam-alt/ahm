// The state of the two dictionary cards of More. `null` lists: the data is not there yet.
import { createSignal, flush } from 'solid-js';

export const [languageList, setLanguageList] = createSignal(null); // { can, rows }
export const [languageForm, setLanguageForm] = createSignal(null); // { editing, code, name, native, message }
export const [categoryList, setCategoryList] = createSignal(null); // { can, rows }
export const [categoryForm, setCategoryForm] = createSignal(null); // { open: 'new' | id, caption, names, message, valid }

export function set(setter, value) {
  setter(value);
  flush();
}
export const [typeList, setTypeList] = createSignal(null); // { can, line, empty, groups }
export const [way, setWay] = createSignal(null); // the Directions card (logic/directions.mjs)
