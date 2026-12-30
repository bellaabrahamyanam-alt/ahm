// The state of the overlay list (logic/overlays.mjs).
import { createSignal, flush } from 'solid-js';

export const [overlays, setOverlays] = createSignal({ can: false, rows: [], line: 'Image overlays' });

export function showOverlays(model) {
  setOverlays(model);
  flush();
}
