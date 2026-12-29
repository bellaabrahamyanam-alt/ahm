// The actions of the Languages and Categories cards.
import { legacy } from './legacy.js';
import { typesLegacy } from './types.legacy.js';
import {
  categoryForm,
  languageForm,
  set,
  setCategoryForm,
  setCategoryList,
  setLanguageForm,
  setLanguageList,
  setTypeList,
} from './store.js';

export function renderLanguages() {
  set(setLanguageList, legacy.languages());
}

export function renderCategories() {
  const list = legacy.categories();
  if (!list.can) set(setCategoryForm, null);
  set(setCategoryList, list);
}

export function openLanguage(row) {
  set(setLanguageForm, {
    editing: row ? row.code : null,
    code: row ? row.code : '',
    name: row ? row.name : '',
    native: row ? row.native : '',
    message: '',
  });
}
export const typeLanguage = (part) => set(setLanguageForm, { ...languageForm(), ...part });
export const closeLanguage = () => set(setLanguageForm, null);

export async function saveLanguage() {
  const form = languageForm();
  typeLanguage({ message: 'Saving…' });
  try {
    await legacy.saveLanguage({
      code: form.code,
      name: form.name,
      native: form.native,
      ...(form.editing ? { edit: true } : {}),
    });
    closeLanguage();
    renderLanguages();
  } catch (e) {
    typeLanguage({ message: e.message });
  }
}

export function openCategory(id) {
  set(setCategoryForm, null); // a fresh name list for every opening
  set(setCategoryForm, { open: id ?? 'new', ...legacy.categoryDraft(id), message: '', valid: !!id });
}
export function closeCategory() {
  set(setCategoryForm, null);
}
const changeCategory = (part) => categoryForm() && set(setCategoryForm, { ...categoryForm(), ...part });
/** Save is on while there is at least one name. */
export const checkNames = (host) => changeCategory({ valid: !!legacy.readNames(host).length });
export const addName = (host) => legacy.nameAdd(host);
export const fillNames = (host, names) => legacy.nameList(host, names);

export async function saveCategory(host) {
  const form = categoryForm();
  try {
    const names = legacy.readNames(host);
    if (!names.length) throw Error('Give the category at least one name.');
    changeCategory({ message: 'Saving…' });
    await legacy.saveCategory(form.open === 'new' ? undefined : form.open, names);
    closeCategory();
    renderCategories();
  } catch (e) {
    changeCategory({ message: e.message });
  }
}

const openGroups = new Set();
export function renderTypes() {
  set(setTypeList, typesLegacy.model(openGroups));
}
export function toggleGroup(geometry) {
  openGroups.has(geometry) ? openGroups.delete(geometry) : openGroups.add(geometry);
  renderTypes();
}
export const addType = (geometry) => typesLegacy.add(geometry);
export const editType = (code) => typesLegacy.edit(code);
export const typeIcon = (row) => typesLegacy.icon(row);
