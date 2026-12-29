// The actions of the Period | Moment footer.
import { legacy } from './legacy.js';
import { show } from './store.js';

let ftDragging = false; // true while the footer itself writes the Period: no redraw under the hand that drags

/** `force`: the hand let go, draw now. */
export function redraw(force) {
  if (ftDragging && force !== true) return;
  legacy.shell();
  show(legacy.model());
}

export function dragEnd(which, position) {
  const span = legacy.span();
  if (!span) return;
  ftDragging = true;
  try {
    legacy.setEnd(which, span, position);
  } finally {
    setTimeout(() => (ftDragging = false), 0); // after the observer of the Period fields has seen the new field
  }
}

export function dragMoment(position) {
  const span = legacy.span();
  if (span) legacy.moveTo(span, position);
}

export function resetPeriod() {
  legacy.resetPeriod();
  redraw();
}

export const { moment, play, setSpeed, setUndated } = legacy;
