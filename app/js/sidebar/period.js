// The period filter fields of the Explore filters (sidebar domain): two date fields, "from" and "to". The footer (footer/) reads and writes them.
const PERIOD_OPTS = { modes: ['exact'], blank: true }; // the period filter is exact only; an empty field means no limit
const periodNode = (which) => $(which === 'from' ? '#fFrom .ahm-date' : '#fTo .ahm-date');
/** Puts a date (or null = no limit) into one of the two fields. which = 'from' | 'to'. */
function periodSetField(which, date) {
  const other = periodNode(which === 'from' ? 'to' : 'from'); // one format for both fields
  $(which === 'from' ? '#fFrom' : '#fTo').replaceChildren(fields.date(date, { ...PERIOD_OPTS, fmt: other?.dataset.fmt }));
}
function initPeriod() {
  periodSetField('from', null);
  periodSetField('to', null);
}
/** [start, end) of the chosen period, each null when not set. "to 5th century" covers the whole 5th century. */
function periodBounds() {
  // the two fields are drawn by dist/ui.js: before that there is no period
  const [a, b] = ['from', 'to'].map((which) => {
    const node = periodNode(which);
    return node && fields.dateSafe(node);
  });
  return [a ? dateBounds(a)[0] : null, b ? dateBounds(b)[1] : null];
}
const periodActive = () => periodBounds().some((v) => v !== null);
