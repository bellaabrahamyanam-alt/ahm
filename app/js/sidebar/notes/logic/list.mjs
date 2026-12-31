// The tools and the pager of a notes list.
/** One chip per language of the list and "All", the fullest first; none while there is one language only. */
export function chips(items, langs, chosen) {
  if (langs.length < 2) return [];
  return [
    ['', 'All', items.length],
    ...langs.map((c) => [c, c, items.filter((n) => n.lang === c).length]).sort((a, b) => b[2] - a[2]),
  ].map(([code, label, count]) => ({ code, label, count, on: chosen === code }));
}
export const range = (from, total, size) => `${from + 1}–${Math.min(from + size, total)} of ${total}`;
export const pageButtons = (pages, current) =>
  Array.from({ length: pages }, (_, i) => ({ page: i, n: i + 1, on: i === current }));
