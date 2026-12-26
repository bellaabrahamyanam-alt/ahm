// "Select rivers" (T-057): the words and the rows of the tool.
const SHOWN = 3;

/** The rows listed: the first three unless all are asked for. `all` falls back when there are few. */
export function selectionList(rows, all) {
  const rest = rows.length - SHOWN,
    full = all && rest > 0;
  return {
    rows: full ? rows : rows.slice(0, SHOWN),
    all: full,
    more: rest > 0 ? (full ? 'Show fewer' : `+ ${rest} more`) : '',
  };
}

export const foundMessage = (added, { ids, base }, what) =>
  `${added} new of ${ids.length} rivers found${what ? ' for ' + what : ''}.` +
  (base ? ' Base-map rivers: only named ones loaded in the view; zoom to the area first.' : '');

export const addLabel = (n, adding) => (adding ? 'Adding…' : `Add ${n} river${n === 1 ? '' : 's'}`);

export const rectHint = (on) =>
  on
    ? 'Drag on the map: every river that touches the rectangle is added. Esc cancels.'
    : 'Press Rectangle, then drag on the map: every river that touches it is added.';

/** A river of the base map has no record of its own: its id is "b:<name>". */
export const isBase = (id) => id.startsWith('b:');
