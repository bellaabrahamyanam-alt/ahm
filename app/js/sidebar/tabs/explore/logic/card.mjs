// The place card: its sizes and the words on it. Pure.
import { radiusText } from './evidence.mjs';

const SIZES = { inline: 'dock', dock: 'full', full: 'dock' };
export const nextSize = (mode) => SIZES[mode];

export function certLine(place, labels) {
  const parts = [place.certainty ? labels[place.certainty] : '', place.radius_m ? 'about ' + radiusText(place.radius_m) : ''].filter(Boolean);
  return parts.length ? 'Certainty: ' + parts.join(', ') : '';
}

/** A link from the data is a link only when it is http(s). */
export const safeUrl = (url) => (/^https?:\/\//i.test(url || '') ? url : '');

/** Expand all / Collapse all: open the folded ones, or fold them all. */
export const toggleAll = (open, ids) => new Set(ids.every((id) => open.has(id)) ? [] : ids);
export const allLabel = (folded) => (folded ? 'Expand all' : 'Collapse all');

const LOCKED = 'Adding places and notes is limited to administrators.';
export const lockLine = (canEdit, loggedIn) => (canEdit ? null : { text: loggedIn ? LOCKED : LOCKED + ' ', login: !loggedIn });

/** layerNames = the open layers that limit the notes, or null. */
export const scopeLine = (layerNames, shown, total) =>
  layerNames ? `Notes of the layer${layerNames.length > 1 ? 's' : ''} ${layerNames.join(', ')} (${shown} of ${total}) ·` : '';
