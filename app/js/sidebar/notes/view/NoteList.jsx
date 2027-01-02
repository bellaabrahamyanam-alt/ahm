// The notes of one owner (s045): language chips, sort, fold all, the notes of one page, the pager. The open note form
// stands in place of the note it edits, or after the list for a new one.
import { For, Show } from 'solid-js';
import { Icon } from '../../view/Icon.jsx';

function Tools(props) {
  const sort = () => (props.list.desc ? 'Newest first' : 'Oldest first');
  return (
    <div class="ex-ntools">
      <div class="ex-chips" data-nchips>
        <For each={props.list.chips}>
          {(chip) => (
            <button
              type="button"
              class={['ex-chip', { on: chip.on }]}
              aria-pressed={chip.on ? 'true' : 'false'}
              data-nact="lang"
              data-nlang={chip.code}
            >
              <span class="ex-tm" data-mark hidden />
              <span>{chip.label}</span>
              <small>{chip.count}</small>
            </button>
          )}
        </For>
      </div>
      <button type="button" class="ex-ib" data-nact="sort" title={sort()} aria-label={sort()}>
        <Icon class="ex-i" href="#ex-sort" />
      </button>
      <button type="button" class="ex-ib" data-nact="fold" hidden={!props.list.fold}>
        <Icon class="ex-i" href="#ex-collapse" />
      </button>
    </div>
  );
}

const Pager = (props) => (
  <div class="ex-npager">
    <div class="join">
      <button
        type="button"
        class="btn btn-sm join-item"
        data-nact="page"
        data-npg="prev"
        title="Previous page"
        aria-label="Previous page"
        disabled={props.pager.first}
      >
        <Icon class="ex-i ex-flip" href="#ex-right" />
      </button>
      <span class="join" data-pages>
        <For each={props.pager.buttons}>
          {(b) => (
            <button
              type="button"
              class={['btn btn-sm join-item', { 'btn-active': b.on }]}
              data-nact="page"
              data-page={b.page}
              aria-current={b.on ? 'page' : undefined}
            >
              {b.n}
            </button>
          )}
        </For>
      </span>
      <button
        type="button"
        class="btn btn-sm join-item"
        data-nact="page"
        data-npg="next"
        title="Next page"
        aria-label="Next page"
        disabled={props.pager.last}
      >
        <Icon class="ex-i" href="#ex-right" />
      </button>
    </div>
    <span class="ahm-hint">{props.pager.range}</span>
  </div>
);

export function NoteList(props) {
  const list = () => props.list;
  const form = () => props.form;
  const inPlace = (id) => !!form() && form().at === id;
  return (
    <>
      <Show when={list().tools}>
        <Tools list={list()} />
      </Show>
      <For each={list().shown}>
        {(item) => {
          const node = props.node(item);
          return <>{inPlace(item.id) ? form().node : node}</>;
        }}
      </For>
      <Show when={list().pager}>
        <Pager pager={list().pager} />
      </Show>
      {form() && !list().shown.some((n) => n.id === form().at) ? form().node : null}
    </>
  );
}
