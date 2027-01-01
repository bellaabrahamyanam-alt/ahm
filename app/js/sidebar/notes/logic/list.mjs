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

export const NOTE_PAGE = 3; // notes per page
/** What the list shows (pure, tested in node): the notes of the chosen language, in the chosen order, and the ones of the chosen page. st is corrected when it points outside. */
export function noteView(items, st, size = NOTE_PAGE) {
  const langs = [...new Set(items.map((n) => n.lang))];
  if (st.lang && !langs.includes(st.lang)) st.lang = "";
  const list = items.filter((n) => !st.lang || n.lang === st.lang);
  if (st.desc) list.reverse();
  const pages = Math.max(1, Math.ceil(list.length / size)),
    from = (st.page = Math.max(0, Math.min(st.page, pages - 1))) * size;
  return { langs, list, pages, from, shown: list.slice(from, from + size) };
}
