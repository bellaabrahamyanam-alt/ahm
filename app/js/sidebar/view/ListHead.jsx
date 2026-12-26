// The type chips and the count above the rows. shapes.js still reads the clicks on the chips.
import { createSignal, flush } from 'solid-js';

const [chips, setChips] = createSignal([]); // chip nodes of the shared chip builder
const [count, setCount] = createSignal({ n: 0, rest: '' });

export function showHead(next) {
  setChips(next.chips);
  setCount({ n: next.n, rest: next.rest });
  flush();
}

export const Chips = () => <>{chips()}</>;
export const Count = () => (
  <>
    <b>{count().n}</b> <span>{count().rest}</span>
  </>
);
