// Which panel covers the list of Borders and Rivers, and what the drawing panel says.
import { viewOf } from '../../../logic/view.mjs';

/** The name of the panel, or null for the list. `part`: the drawing follows a river. The form is not one of them yet. */
export function panelOf(state, tab, part = false) {
  const { main } = viewOf(state, tab, { canEdit: true });
  if (main === 'adding') return tab.group === 'river' ? 'addRiver' : 'addBorder';
  if (main === 'draw') return part ? 'guide' : 'draw';
  return null;
}

export function drawStatus({ count, complete, kind }) {
  return {
    points: count ? `${count} point${count === 1 ? '' : 's'} so far.` : 'No points yet.',
    error: !count || complete ? '' : kind === 'area' ? 'An area needs at least 3 points.' : 'A line needs at least 2 points.',
    done: !!complete,
  };
}
