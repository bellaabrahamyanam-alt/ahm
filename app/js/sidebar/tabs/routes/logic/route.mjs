// The pure part of the Routes tab: stops, length text, saved body, place names for the inputs. Same rules as routes.js, which T-124 replaces.

/** The id of the place each point of a line sits on (null for a free point), in the order of the points. */
export function vertexIds(coords, list) {
  const near = (v, p) => Math.abs(v[0] - p.lon) < 1e-5 && Math.abs(v[1] - p.lat) < 1e-5;
  return coords.map((v) => list.find((p) => near(v, p))?.id ?? null);
}

/** The stops of a drawn line, in order, without a place twice in a row. */
export const stopsOf = (ids) => ids.filter(Boolean).filter((id, i, all) => id !== all[i - 1]);

export const kmText = (km) => (km < 1 ? '' : Math.round(km).toLocaleString('en') + ' km');

/** `base` is the body common to all shapes. */
export const routeBody = (route, base, patch = {}) => ({
  ...base,
  stops: route.stops || [],
  twoway: route.twoway,
  ...(route.width ? { width: route.width } : {}),
  ...patch,
});

/** Name → place id. Places with one name also get the type and the position. */
export function placeKeys(list, nameOf, typeOf) {
  const count = Object.groupBy(list, nameOf);
  return new Map(
    list.map((p) => {
      const name = nameOf(p);
      const key = count[name].length > 1 ? `${name} (${typeOf(p)}, ${p.lat.toFixed(2)}, ${p.lon.toFixed(2)})` : name;
      return [key, p.id];
    })
  );
}

/** The id for a typed name: '' when empty, null when no place has it. `norm` makes names comparable. */
export function placeFor(text, keys, norm) {
  const value = text.trim();
  if (!value) return '';
  return keys.get(value) ?? [...keys].find(([name]) => norm(name) === norm(value))?.[1] ?? null;
}
