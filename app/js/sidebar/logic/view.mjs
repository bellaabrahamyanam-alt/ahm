// The state-to-view table of a list tab (docs/15). Pure: the Tab renders what this says.
import { can } from './rules.mjs';

const TABLE = {
  list: () => ({ main: 'list', footer: 'add' }),
  adding: () => ({ main: 'adding', footer: null }),
  card: () => ({ main: 'list', footer: 'card' }),
  drawing: () => ({ main: 'draw', footer: 'draw' }),
  form: (state, kind) => ({ main: state.mode === 'edit' && kind.formInRow ? 'list' : 'form', footer: 'form' }),
};

export function viewOf(state, kind, data) {
  const view = TABLE[state.name](state, kind);
  if (view.footer === 'add' && !can('add', state, { ...data, lookOnly: kind.lookOnly })) view.footer = null;
  return view;
}
