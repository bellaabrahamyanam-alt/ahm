// The view models of the Explore tab, computed from the classic data. Read store.version first: that data is not reactive.
import { legacy } from './legacy.js';
import { certLine, lockLine, safeUrl, scopeLine } from './logic/card.mjs';
import { CERT_LABELS } from './logic/evidence.mjs';
import { activeChips, certRows, countLine, filterCount, langCounts, sourceRows, typeRows, usedLangs } from './logic/filters.mjs';
import { snippet, sortTitle } from './logic/list.mjs';

/** The filters as data. */
function activeFilters() {
  const sets = legacy.filters();
  return {
    types: [...sets.types],
    certainty: [...sets.certainty],
    sources: [...sets.sources],
    lang: legacy.lang(),
    period: legacy.periodActive(),
    layers: legacy.layerFilters(),
  };
}

/** The line under the search: the filter badge, the removable chips and the count. */
export function headView(listed, sort) {
  const on = activeFilters(),
    chips = activeChips(on, {
      type: legacy.typeName,
      cert: (k) => CERT_LABELS[k],
      source: (id) => legacy.source(id)?.title ?? id,
      lang: legacy.langName,
      period: legacy.periodText,
    });
  return {
    badge: filterCount(on),
    chips,
    bar: chips.length > 0 || on.layers > 0,
    count: listed ? countLine(listed.found.length, listed.total, legacy.momentText()) : null,
    sortTitle: sortTitle(sort),
  };
}

/** The chips of the Filters panel. Nothing before the data is there. */
export function panelView(listed) {
  if (!listed) return { types: [], certainty: [], sources: [], langs: [], languages: [], lang: '' };
  const all = legacy.places(),
    sets = legacy.filters(),
    lang = legacy.lang(),
    mark = (rows, set) => rows.map((r) => ({ ...r, on: set.has(r.id) })),
    codes = usedLangs(all, legacy.notes()),
    counts = langCounts(all, legacy.byPlace());
  return {
    types: mark(typeRows(all, legacy.typeName), sets.types).map((r) => ({ ...r, icon: legacy.iconUrl(r.id) })),
    certainty: mark(certRows(all, CERT_LABELS), sets.certainty),
    sources: mark(sourceRows(all, legacy.sources()), sets.sources),
    lang,
    languages: codes.map((code) => ({ code, name: `${legacy.langName(code)} (${code})` })),
    langs: codes.map((code) => ({ code, name: code, count: counts[code] || 0 })),
  };
}

/** One row of the list; an old name or a note found by the search is shown under it. */
function exRowView(place, hits, query) {
  const also = query ? legacy.oldName(place, query) : '';
  return {
    name: legacy.label(place),
    when: legacy.when(place),
    count: legacy.notesOf(place.id).length,
    typeName: legacy.typeName(place.type),
    icon: legacy.iconUrl(place.type),
    also: also ? 'also called ' + also : '',
    hit: hits[0] ? snippet(hits[0].text, query) : null,
  };
}

/** The list: the ids in order and what each row shows. The open place has a row even when a filter hides it. */
export function listView(listed, openId) {
  if (!listed) return { ids: [], rows: new Map(), none: false };
  const rows = new Map(listed.found.map(({ p, hits }) => [p.id, exRowView(p, hits, listed.query)]));
  const ids = [...rows.keys()];
  const open = openId && !rows.has(openId) ? legacy.place(openId) : null;
  if (open) {
    rows.set(open.id, exRowView(open, [], ''));
    ids.unshift(open.id);
  }
  return { ids, rows, none: !listed.found.length };
}

/** Everything the card of one place shows. data = { notes (of the scope), all (of the language), scope }. */
export function cardView(place, data, mode, fresh) {
  const lang = legacy.lang(),
    can = legacy.canEdit(),
    lock = lockLine(can, legacy.loggedIn());
  return {
    id: place.id,
    mode,
    fresh,
    can,
    name: legacy.label(place),
    when: legacy.when(place),
    count: data.all.length,
    typeName: legacy.typeName(place.type),
    icon: legacy.iconUrl(place.type),
    names: place.names.filter((n) => !lang || n.lang === lang),
    cert: certLine(place, CERT_LABELS),
    sources: (place.sources || [])
      .map((id) => legacy.source(id))
      .filter(Boolean)
      .map((s) => ({ title: s.title, url: safeUrl(s.url), citation: s.citation || '' })),
    layers: legacy.layersOf(place.id),
    routes: legacy.routesThrough(place.id),
    scope: scopeLine(data.scope && data.scope.map(legacy.layerName), data.notes.length, data.all.length),
    notes: data.notes.map((n) => ({ id: n.id, title: n.title, lang: n.lang, when: legacy.dateText(n.date), text: legacy.noteText(n) })),
    lock,
    loginUrl: lock?.login ? legacy.loginUrl() : '',
  };
}
