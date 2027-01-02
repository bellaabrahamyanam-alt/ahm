// What the pinned footer of the list shows. `deleting` and `selecting` only happen where the tab has them.
const LAST = 'Its saved parts, versions and notes are removed. Layers stay.';
const VERSION = 'This version is removed from the map. Other versions and note files stay on the server. Layers stay.';

export function footOf(tab, { canEdit, card = false, selecting = false, deleting = null }) {
  if (deleting) return { show: 'delete', body: deleting.more ? VERSION : LAST };
  if (selecting) return { show: 'selected' };
  if (!canEdit && (!tab.lookOnly || card)) return { show: null };
  return { show: 'add', label: tab.addLabel(canEdit), plus: canEdit };
}
