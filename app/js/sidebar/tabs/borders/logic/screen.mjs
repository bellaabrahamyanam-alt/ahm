// Which panel covers the list and what the pinned footer shows, from the state of the tab. Pure.

const only = (panel, foot = 'none') => ({ panel, foot });

/** `name` is the state of the tab, `part`: the drawing follows a river. Null: the form view is up, leave it. */
export function screenOf({ name, rivers, canEdit, part }) {
  if (name === 'form') return null;
  if (!canEdit && !rivers) return only('none');
  if (name === 'drawing') return only(part ? 'guide' : 'draw');
  if (rivers) return only('rivers'); // tabs/borders/river.screen.js
  return name === 'adding' ? only('add') : only('none', 'add');
}
