// The result list of Explore: the snippet of a note hit, the features of the map, the sort button. Pure.

/** The part of a note around the searched text: { before, mark, after }. Without a hit, the start of the note. */
export function snippet(text, query) {
  const i = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (i < 0) return { before: text.slice(0, 100) + '…', mark: '', after: '' };
  const from = Math.max(0, i - 30),
    end = i + query.length;
  return { before: (from ? '…' : '') + text.slice(from, i), mark: text.slice(i, end), after: text.slice(end, end + 70) + '…' };
}

/** The places as the map draws them; d answers for the name, type, dates, layer ring and look at the moment. */
export const features = (items, d) => ({
  type: 'FeatureCollection',
  features: items.map((p) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
    properties: {
      id: p.id,
      name: d.name(p),
      type: d.typeName(p),
      type_code: p.type,
      dates: d.dates(p),
      halo: d.halo(p),
      certainty: p.certainty || '', // the map draws a circle for approximate and disputed places
      radius_m: p.radius_m || 0,
      faded: d.look(p) === 'faded', // only possible at the moment of the time bar
    },
  })),
});

const SORTS = { name: 'A–Z', date: 'By date' };
export const nextSort = (sort) => (sort === 'name' ? 'date' : 'name');
export const sortTitle = (sort) => `Sort: ${SORTS[sort]} (click for ${SORTS[nextSort(sort)]})`;
