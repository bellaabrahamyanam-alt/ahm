import { For } from 'solid-js';
import { add, show } from '../commands.js';
import { search } from '../store.js';

const Status = (props) => <div ref={(el) => kit.state(el, props.status.kind, props.status.text, props.status.retry)} />;

export function SearchResults() {
  return (
    <>
      <For each={search().status ? [search().status] : []}>{(status) => <Status status={status} />}</For>
      <For each={search().rows}>
        {(row) => (
          <div class="bd-geo" onClick={() => show(row.result)}>
            <span class="mr-tile">{shIconNode(row.type, 'area')}</span>
            <div class="bd-ht">
              <b class="bd-title">{row.title}</b>
              <span class="bd-sub">{row.sub}</span>
            </div>
            <button
              type="button"
              class="ex-ib"
              title="Add this border"
              aria-label="Add this border"
              data-shadd="geoadd"
              onClick={(e) => {
                e.stopPropagation();
                add(row.result);
              }}
            >
              <svg class="ex-i" aria-hidden="true">
                <use href="#mr-plus" />
              </svg>
            </button>
          </div>
        )}
      </For>
    </>
  );
}
