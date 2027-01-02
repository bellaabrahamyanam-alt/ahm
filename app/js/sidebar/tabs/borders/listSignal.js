// The list redraws itself after the tab's state changed: the state is written to a plain value, this signal says that it was.
import { createEffect, createRoot, createSignal } from 'solid-js';

const [revision, setRevision] = createSignal(0);
let changes = 0,
  drawn = 0; // the changes that the list on screen already shows

export const stateChanged = () => setRevision(++changes);
/** The list was just drawn: nothing older is left to draw (drawing it again would drop the focus set on a row). */
export const listDrawn = () => (drawn = changes);

/** Runs `draw` after changes that nobody drew, a microtask later, so that the code that made them has finished. */
export const followState = (draw) =>
  createRoot(() =>
    createEffect(
      () => revision(),
      (n) => void (n && queueMicrotask(() => drawn < changes && draw()))
    )
  );
