// The look controls of a card: which field a control changes.

/** The field that is saved when a control changes, or null. */
export function lookPatch(el) {
  if (el.id === 'shColor' || el.name === 'shSw') return { color: el.value };
  if (el.id === 'shOp') return { opacity: +el.value };
  if (el.id === 'shWidth') return { width: +el.value };
  if (el.id === 'shLabel') return { label: el.checked };
  return null;
}

/** What the map shows while a control still moves: colour and opacity only. */
export const livePatch = (el) => (el.id === 'shColor' || el.id === 'shOp' ? lookPatch(el) : null);
