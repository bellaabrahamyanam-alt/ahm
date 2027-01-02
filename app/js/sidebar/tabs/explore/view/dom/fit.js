// Measuring which chips fit in one row (pillFit, fields.js).
export function watchSize(element, again) {
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(again).observe(element);
}

/** The indexes of the chips that fit beside the "+N" button; the first `top` while the row has no width yet. */
export function fitting(row, more, chips, top) {
  const width = row.clientWidth;
  if (!width) return chips.map((_, i) => i).slice(0, top);
  return pillFit(chips.map((b) => b.offsetWidth), width - 1, more.offsetWidth, -1).shown;
}
