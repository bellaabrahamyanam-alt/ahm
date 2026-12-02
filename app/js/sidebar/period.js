// The period filter fields of the Explore filters (sidebar domain): two date fields, "from" and "to". The footer that reads and writes them is footer.js.
const PERIOD_OPTS = { modes: ['exact'] }; // the period filter takes an exact date; an empty field is "no limit" (the mode switch is hidden in explore.css)
/** Puts a date (or null = Any) into one of the two fields. which = 'from' | 'to'. */
function periodSetField(which, date) {
  if (typeof fields === 'undefined') return;
  $(which === 'from' ? '#fFrom' : '#fTo').replaceChildren(fields.date(date || { fmt: 'y', mode: 'exact', ts: null, ts_to: null }, PERIOD_OPTS));
}
/** The two dates of the fields ([from, to]), null where a field is empty or unreadable. */
const periodDates = () =>
  ['#fFrom', '#fTo'].map((s) => {
    const n = typeof fields !== 'undefined' && $(s + ' .ahm-date');
    return n ? fields.dateSafe(n) : null;
  });
function initPeriod() {
  periodSetField('from', null);
  periodSetField('to', null);
}
/** [start, end) of the chosen period, each null when not set. "to 5th century" covers the whole 5th century. */
function periodBounds() {
  const [a, b] = periodDates();
  return [a ? dateBounds(a)[0] : null, b ? dateBounds(b)[1] : null];
}
const periodActive = () => periodBounds().some((v) => v !== null);
