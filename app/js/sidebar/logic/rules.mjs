// The one table of what may be done. The views and the machine both ask it; nothing else repeats a condition.
// `data` is what the caller knows now: canEdit, path (the outline can be drawn), count (points of the line).

const editor = (state, data) => !!data.canEdit;
const onPath = (state, data) => !!data.canEdit && !!data.path;

const RULES = {
  open: (state) => state.name !== 'drawing',
  add: (state, data) => !!data.canEdit || !!data.lookOnly, // lookOnly: the add panel of the kind also searches
  draw: editor,
  redraw: onPath,
  newVersion: editor, // without a path there is no drawing: the version is the form alone
  edit: editor,
  form: editor,
  remove: editor,
  reverse: editor,
  note: editor,
  finish: (state, data) => !!data.outline || data.count >= 2, // outline: what the drawing tool built from the points
  back: (state) => !!state.pending,
  ask: (state) => !state.asking,
};

export const can = (action, state, data = {}) => RULES[action]?.(state, data) ?? true;

/** Is a question due before this throws work away? Only a drawn line can be lost. */
export function asks(action, state, data = {}) {
  if (action === 'discard') return !!state.pending;
  return action === 'cancel' && state.mode === 'new' && data.count >= (data.askFrom ?? 2);
}
