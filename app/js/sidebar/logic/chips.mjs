/** The type chips: every type of the tab that an object has, or that is switched on. `used` is the type of each object. */
export function typeChips(types, used, on) {
  const counts = Map.groupBy(used, (type) => type);
  return types.map((type) => ({ type, count: counts.get(type)?.length ?? 0, on: on.has(type) })).filter((c) => c.count || c.on);
}
