// The one model of the Borders and Rivers list: the chips, the count, the rows and what stands in their place.
import { createSignal, flush } from 'solid-js';

export const [list, setList] = createSignal({ rows: [], status: null, chips: [], n: 0, rest: '' });

export function showList(next) {
  setList(next);
  flush();
}
