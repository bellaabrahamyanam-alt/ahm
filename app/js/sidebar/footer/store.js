// What the footer shows: one value, made by legacy.model() from the Period fields, the Moment and the data.
import { createSignal, flush } from 'solid-js';

export const [footer, setFooter] = createSignal(null);

export function show(model) {
  setFooter(model);
  flush();
}
