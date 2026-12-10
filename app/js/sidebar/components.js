// Small shared pieces used by more than one file: colour swatches and line patterns, the histogram of the footer and
// the loading / error block of the list. Fields, dialogs and templates are in fields.js, dialogs.js and kit.js.

/**
 * Histogram of the Period / Moment footer (F5): how many dated objects exist in each of `n` equal steps of [lo, hi) seconds.
 * items = anything with date_from / date_to (places, borders, routes); an open end runs to the edge; undated objects are not counted.
 */
function uiHistogram(items, lo, hi, n) {
  const bins = new Array(n).fill(0),
    w = (hi - lo) / n;
  if (!(w > 0)) return bins;
  for (const it of items) {
    if (!it.date_from && !it.date_to) continue;
    const [a, b] = spanBounds(it.date_from, it.date_to),
      s = Math.max(a, lo),
      e = Math.min(b, hi);
    if (e <= s) continue;
    const i0 = Math.min(n - 1, Math.floor((s - lo) / w)),
      i1 = Math.min(n - 1, Math.floor((e - 1 - lo) / w));
    for (let i = i0; i <= i1; i++) bins[i]++;
  }
  return bins;
}

const UI_SWATCHES = ['#475b66', '#8d6e63', '#b3261e', '#c9a227', '#7b1fa2', '#2c6291', '#587535'];
const UI_PATTERNS = ['solid', 'dashed', 'dotted', 'dashdot'];

/** States every list and sheet needs (F2): loading, empty, error (with Retry) and read-only. Text goes through esc(). */
const uiState = {
  html: (kind, msg, retry) =>
    `<div class="state state-${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><p>${esc(msg)}</p>${retry ? '<button type="button" class="primary" data-retry>Retry</button>' : ''}</div>`,
};
if (typeof document !== 'undefined' && document.addEventListener)
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-retry]')) location.reload();
  });
