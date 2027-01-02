// What the Layers list and a layer card show. Pure.

/** The text a layer is searched in. d = { categories, notes, norm }. */
function hay(layer, d) {
  const category = d.categories.find((c) => c.id === layer.category);
  return d.norm(
    [
      ...layer.names.map((n) => n.name),
      ...layer.descriptions.map((x) => x.text),
      ...(category ? category.names.map((n) => n.name) : []),
      ...d.notes.filter((n) => n.layer === layer.id).map((n) => n.title + ' ' + n.text),
    ].join(' ')
  );
}

/** The ids of the layers that the search and the category leave, sorted by the shown name. */
export function listRows(all, { query, category }, d) {
  const q = d.norm(query);
  return all
    .filter((ly) => (!category || ly.category === category) && (!q || hay(ly, d).includes(q)))
    .sort((a, b) => d.name(a).localeCompare(d.name(b)))
    .map((ly) => ly.id);
}

export const countText = (shown, total) =>
  shown === total ? (shown === 1 ? 'layer' : 'layers') : 'of ' + total + ' layers';

export function metaText(layer, when) {
  const placed = layer.members.filter((m) => m.place).length,
    borders = layer.members.length - placed;
  return [
    when,
    placed + (placed === 1 ? ' place' : ' places'),
    borders ? borders + (borders === 1 ? ' border' : ' borders') : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export const moreText = (full, count) => (full ? 'Show fewer' : '+ ' + Math.max(0, count - 3) + ' more');

/** The descriptions of the language, or all of them when there is none in it. */
export function descriptionsFor(layer, lang) {
  const own = layer.descriptions.filter((x) => x.lang === lang);
  return lang && own.length ? own : layer.descriptions;
}

export const noteCount = (notes, id, lang) => notes.filter((n) => n.layer === id && (!lang || n.lang === lang)).length;
