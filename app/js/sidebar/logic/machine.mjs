// The state machine of a list tab (docs/15). Pure: no DOM, map or server.
// state = { name, id, mode, pending, asking }. `id` is the object of the card, and the card that cancel returns to.
import { can } from './rules.mjs';

export const start = {
  name: 'list',
  id: null,
  mode: null,
  pending: null,
  asking: false,
};

const card = (id) => (id ? { ...start, name: 'card', id } : start);
const drawing = (id, mode, pending = null) => ({
  ...start,
  name: 'drawing',
  id,
  mode,
  pending,
});
const form = (id, mode, pending = null) => ({
  ...start,
  name: 'form',
  id,
  mode,
  pending,
});

/** Events that every state takes: the map and the other tabs can ask for them at any time. */
const ANY = {
  open: (s, data) => card(data.id),
  draw: () => drawing(null, 'new'),
  redraw: (s, data) => drawing(data.id, 'edit'),
  newVersion: (s, data) => (data.path ? drawing(data.id, 'version') : form(data.id, 'version')),
  form: (s, data) => form(data.id ?? null, data.mode),
  ask: (s) => ({ ...s, asking: true }),
  answered: (s) => ({ ...s, asking: false }),
};

const NEXT = {
  list: { add: () => ({ ...start, name: 'adding' }) },
  adding: { added: (s, data) => card(data.id), close: (s) => card(s.id) },
  card: {
    add: (s) => ({ ...start, name: 'adding', id: s.id }),
    close: () => start,
    remove: () => start,
    edit: (s) => form(s.id, 'edit'),
  },
  drawing: {
    finish: (s, data) => (s.mode === 'edit' ? card(s.id) : form(s.id, s.mode, data.pending)),
    cancel: (s) => card(s.id),
  },
  form: {
    save: (s, data) => card(data.id),
    back: (s) => drawing(s.id, s.mode, s.pending),
    discard: (s) => card(s.id),
  },
};

/** The state after `event`; the same state when the state has no such event or the rules refuse it. */
export function step(state, event, data = {}) {
  const move = NEXT[state.name][event] ?? ANY[event];
  return move && can(event, state, data) ? move(state, data) : state;
}
