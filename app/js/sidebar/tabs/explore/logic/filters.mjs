// The filters of Explore: the removable chips, the badge count, the count line and the chips of the panel. Pure.

/** on = { types, certainty, sources, lang, period, layers }; names turns each value into its words. → [[key, label]] */
export function activeChips(on, names) {
  return [
    ...on.types.map((t) => ['type:' + t, names.type(t)]),
    ...on.certainty.map((k) => ['cert:' + k, names.cert(k)]),
    ...on.sources.map((id) => ['src:' + id, names.source(id)]),
    ...(on.lang ? [['lang', names.lang(on.lang)]] : []),
    ...(on.period ? [['period', 'Period ' + names.period()]] : []),
  ];
}

/** The number on the filter button. The moment is not a filter: the count line names it. */
export const filterCount = (on) =>
  on.types.length + on.certainty.length + on.sources.length + (on.lang ? 1 : 0) + (on.period ? 1 : 0) + (on.layers || 0);

/** "4 places", "1 of 4 places", "1 places at c. 85 BCE": the number is shown bold, the rest follows it. */
export const countLine = (shown, total, when) => ({
  n: String(shown),
  rest: (shown === total || when ? ' places' : ' of ' + total + ' places') + (when ? ' at ' + when : ''),
});

const tally = (list) => list.reduce((counts, key) => counts.set(key, (counts.get(key) || 0) + 1), new Map());

export function typeRows(items, typeName) {
  return [...tally(items.map((p) => p.type))]
    .map(([id, count]) => ({ id, count, label: typeName(id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function certRows(items, labels) {
  const counts = tally(items.map((p) => p.certainty).filter(Boolean));
  return Object.keys(labels).map((id) => ({ id, label: labels[id], count: counts.get(id) || 0 }));
}

/** Only the sources that a place uses are listed. */
export function sourceRows(items, sources) {
  const counts = tally(items.flatMap((p) => p.sources || []));
  return sources.filter((s) => counts.has(s.id)).map((s) => ({ id: s.id, label: s.title, count: counts.get(s.id), title: s.citation || '' }));
}

export const usedLangs = (items, notes) => [...new Set([...items.flatMap((p) => p.names.map((n) => n.lang)), ...notes.map((n) => n.lang)])].sort();

/** How many places have a name or a note in each language; byPlace = { placeId: notes }. */
export function langCounts(items, byPlace) {
  const each = items.flatMap((p) => [...new Set([...p.names, ...(byPlace[p.id] || [])].map((x) => x.lang))]);
  return Object.fromEntries(tally(each));
}

/**
 * A click on a removable chip. The type, certainty and source sets are changed here; for the rest the key comes back
 * ('lang', 'period', 'time', 'all') and the caller does it.
 */
export function removeFilter(sets, key) {
  const [kind, ...rest] = key.split(':');
  const set = { type: sets.types, cert: sets.certainty, src: sets.sources }[kind];
  if (!set) return key;
  set.delete(rest.join(':'));
  return null;
}

/** The languages of the filter, the most used first. */
export const rankLangs = (items) => items.slice().sort((a, b) => b.count - a.count);
/** One language at a time: choosing the chosen one clears the filter. */
export const pickedLang = (chosen, code) => (code === chosen ? '' : code);
