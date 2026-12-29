// What the dictionary cards of More take from the classic scripts.
import { byName } from './logic/dictionary.mjs';

const mrLang = () => document.getElementById('lang').value;

export const legacy = {
  languages: () => ({
    can: !!AHM_CONFIG.canLanguage,
    rows: byName(languages, (l) => l.name).map((l) => ({ code: l.code, name: l.name, native: l.native || '' })),
  }),
  async saveLanguage(body) {
    await postJSON(AHM_CONFIG.url.languageSave, body);
    languages = await loadLanguages();
    fillLangs();
  },
  categories() {
    const l = mrLang();
    return {
      can: !!AHM_CONFIG.canLayerAdmin,
      rows: byName(categories, (c) => catName(c, l)).map((c) => ({
        id: c.id,
        name: catName(c, l),
        all: c.names.map((n) => n.lang + ' ' + n.name).join(' · '),
      })),
    };
  },
  categoryDraft(id) {
    const c = categories.find((x) => x.id === id);
    return {
      caption: c ? 'Rename · ' + catName(c, mrLang()) : 'New category',
      names: c ? c.names : [{ lang: mrLang() || 'en', name: '' }],
    };
  },
  /** The shared name rows, with the cursor in the first name. */
  nameList(host, names) {
    fields.nameList(host, languages, names, { period: false });
    host.querySelector('[data-value=name]')?.focus();
  },
  nameAdd: (host) => fields.nameAdd(host),
  readNames: (host) => fields.readNames(host),
  async saveCategory(id, names) {
    await postJSON(AHM_CONFIG.url.categorySave, { id, names });
    await window.lyReload();
  },
};
