// The "Layers" line of the Explore filters: one removable chip per filter.
import { createMemo, For } from 'solid-js';
import { unfilter } from '../commands.js';
import { chips } from '../model.js';

export function FilterChips() {
  const list = createMemo(chips);
  return (
    <For each={list()}>
      {(c) => (
        <button
          type="button"
          class="chip on ly-fchip"
          data-lyact="unfilter"
          data-kind={c.kind}
          data-lid={c.id}
          title="Remove this filter"
          onClick={() => unfilter(c.kind, c.id)}
        >
          <span>{c.text}</span> ✕
        </button>
      )}
    </For>
  );
}
