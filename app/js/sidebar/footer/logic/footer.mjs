// The numbers of the Period | Moment footer. A position is 0..1000 on the span [first, last + 1) of the data.
export const toSec = (span, position) => span[0] + ((span[1] - 1 - span[0]) * position) / 1000;
export const toPos = (span, sec) =>
  Math.max(0, Math.min(1000, Math.round((1000 * (sec - span[0])) / (span[1] - 1 - span[0]))));

/** Height (percent, at least 6) and "inside" of each bar. `before`: everything that starts before `hi` (the Moment). */
export function barsOf(bins, span, lo, hi, before) {
  const max = Math.max(1, ...bins),
    width = (span[1] - span[0]) / bins.length;
  return bins.map((n, i) => {
    const from = span[0] + i * width;
    return { height: Math.max(6, Math.round((100 * n) / max)), on: before ? from < hi : from + width > lo && from < hi };
  });
}
