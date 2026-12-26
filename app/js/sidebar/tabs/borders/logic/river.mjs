// What is taken from a search for a river, and which part of it two clicks mean.
const WATER = ['river', 'stream', 'canal', 'drain', 'ditch', 'brook', 'waterway'];

/** Only waterways, not villages or boundaries of the same name. */
export const waterways = (results) =>
  results.filter((r) => /LineString$/.test(r.geometry.type) && (!r.kind || WATER.includes(r.kind)));

/** The section of the river whose line passes nearest to both clicks, or undefined. `section(geometry, a, b)`. */
export const nearestSection = (results, a, b, section) =>
  results
    .map((r) => ({ ...section(r.geometry, a, b), name: r.name.split(',').slice(0, 2).join(',') }))
    .filter((r) => r.coords)
    .sort((x, y) => x.offKm - y.offKm)[0];
