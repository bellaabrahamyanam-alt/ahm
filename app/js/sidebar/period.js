// Reading the Period filter: the two date fields of the Explore filters, drawn by tabs/explore (view/Head.jsx). The lists and
// the footer (footer/) read them; periodActive is an interface name (I-3).
const periodNode = (which) => $(which === 'from' ? '#fFrom .ahm-date' : '#fTo .ahm-date');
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
