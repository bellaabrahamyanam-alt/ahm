// The "only" and "hide" filters of the layers. `state` is the layer state that the core rules read (core/layer-rules.js).

export const triValue = (state, id) => (state.hide.has(id) ? 'hide' : state.only.has(id) ? 'only' : 'show');

/** A layer is in one of the two sets at most; the same filter again removes it. */
export function toggleFilter(state, kind, id) {
  state[kind === 'only' ? 'hide' : 'only'].delete(id);
  state[kind].has(id) ? state[kind].delete(id) : state[kind].add(id);
  state.noteAll = false;
}

/** The three-state control: 'show' (no filter), 'only' or 'hide'. */
export function setMode(state, id, mode) {
  state.only.delete(id);
  state.hide.delete(id);
  if (mode === 'only' || mode === 'hide') state[mode].add(id);
  state.noteAll = false;
}
