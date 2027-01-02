// Choosing the places and borders of a layer: nothing is saved until the changes are sent. `state` as in filters.mjs.

const memberIds = (layer) => layer.members.map((m) => m.place || m.shape);

export function startPick(state, layer) {
  state.editing = layer.id;
  state.staged = new Set(memberIds(layer));
}

export function stopPick(state) {
  state.editing = null;
  state.staged = null;
}

export const toggleStaged = (state, id) => (state.staged.has(id) ? state.staged.delete(id) : state.staged.add(id));

/** What has to be sent: the ids added to and removed from the saved members. */
export function changes(layer, staged) {
  const saved = memberIds(layer);
  return { add: [...staged].filter((id) => !saved.includes(id)), remove: saved.filter((id) => !staged.has(id)) };
}

export function counts(layer, staged) {
  const { add, remove } = changes(layer, staged);
  return ['+' + add.length, '−' + remove.length];
}

/** The places or borders that can be ticked: found by any name, sorted by the shown name. d = { norm, name }. */
export function pickRows(items, query, d) {
  const q = d.norm(query);
  return items
    .filter((x) => !q || x.names.some((n) => d.norm(n.name).includes(q)))
    .sort((a, b) => d.name(a).localeCompare(d.name(b)))
    .map((x) => x.id);
}
