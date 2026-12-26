// What the buttons and fields of the add and drawing panels do.
import { previewOutline } from '../../effects.borders.js';
import { panel } from './legacy.js';

export const { open, search, searchRiver, follow, drawArea, drawLine, pickFile, takeFile, undo, finish, discard } = panel;
export function close() {
  panel.close();
  previewOutline(null);
}

/** Enter in a search field searches; it must not also finish the drawing. */
export const onEnter = (run) => (e) => {
  if (e.key !== 'Enter') return;
  e.stopPropagation();
  run();
};
