// What an open card and a row of the list do.
import { river, row, shape } from './legacy.js';
import { takeSecondClick } from '../../view/dom/secondClick.js';
import { livePatch, lookPatch } from './logic/look.mjs';

const remove = (id) => (shape.isRiver(id) ? river.askDelete(true) : shape.delete(id)); // a river asks in its footer

export const cardCommands = {
  act: (id, name, target) => (name === 'delete' ? remove(id) : shape[name](id, target)),
  version: (id) => row.open(id),
  preview(id, el) {
    if (shape.editing()) return;
    const patch = livePatch(el);
    if (patch) shape.preview(id, patch);
    if (el.id === 'shOp') shape.show('shOpVal', Math.round(el.value * 100) + '%');
    if (el.id === 'shWidth') shape.show('shWidthVal', el.value + ' px');
  },
  style(id, el) {
    const patch = !shape.editing() && lookPatch(el);
    if (patch) shape.style(id, patch);
  },
};

export const rowCommands = {
  click(e, id) {
    if (row.notForIt(e) || e.detail > 1) return; // detail 2: the second click of a double click
    const closed = !row.isOpen(id);
    row.toggle(id);
    if (closed && e.detail === 1) takeSecondClick(() => row.open(id));
  },
  key(e, id) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !row.isHeading(e)) return;
    e.preventDefault();
    row.toggle(id);
    row.focus(id);
  },
  open(e, id) {
    if (!row.notForIt(e)) row.open(id);
  },
  visible(e) {
    const id = e.target.dataset.vis;
    if (id) row.setVisible(id, e.target.value === 'show');
  },
  card: cardCommands,
};
