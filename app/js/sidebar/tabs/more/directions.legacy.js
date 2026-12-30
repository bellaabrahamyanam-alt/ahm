// The data of Directions stays in classic globals (layout.js: rt, rtInfo; actions.js: rtRes): the point card and the
// browser tests write them and then ask for a redraw.
export const data = {
  ends: () => rt,
  result: () => rtRes,
  message: () => rtInfo,
  set(change) {
    if ('ends' in change) rt = change.ends;
    if ('result' in change) rtRes = change.result;
    if ('message' in change) rtInfo = change.message;
  },
  route: (a, b) => route(a, b),
  openCard: () => tab('route'),
};
