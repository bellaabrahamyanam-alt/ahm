// What the buttons of the river panels, footer and card do.
import { fitOutline, previewOutline } from '../../effects.borders.js';
import { river } from './legacy.js';

export const { find, retry, unshow, draw, restart, remove } = river;
export const show = (i) => fitOutline(river.show(i));
export function leave() {
  river.leave();
  previewOutline(null);
}
export const askDelete = () => river.askDelete(true);
export const keep = () => river.askDelete(false);
