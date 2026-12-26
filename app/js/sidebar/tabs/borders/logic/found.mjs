// What the Rivers tab shows for a search and for its list. Pure.
export const shortName = (result) => result.name.split(',')[0].trim();

/** One row for each river found. `km` holds the length of each, `shown` the numbers that are on the map. */
export function foundRows(results, shown, km) {
  return results.map((r, i) => {
    const kind = r.kind && r.kind !== 'waterway' ? r.kind[0].toUpperCase() + r.kind.slice(1) : 'River',
      region = r.name.split(',').slice(1).map((x) => x.trim()).slice(-2).join(', '),
      length = `${km[i] < 10 ? km[i].toFixed(1) : Math.round(km[i])} km`;
    return { id: i, name: shortName(r), title: r.name, sub: [kind, region, length].filter(Boolean).join(' · '), on: shown.has(i) };
  });
}

/** Which state the list is in; all false when it just shows its rows or the selection tool. */
export function listStates({ loaded, error, rows, all, selecting }) {
  const failed = !loaded && !!error;
  return {
    loading: !loaded && !failed,
    failed,
    empty: loaded && !all && !selecting,
    none: loaded && !!all && !rows && !selecting,
  };
}
