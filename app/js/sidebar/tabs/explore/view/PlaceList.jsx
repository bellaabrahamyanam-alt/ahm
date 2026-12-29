// The result list. The row of the open place is its card while the card is inline.
import { createMemo, For, Show } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { reset, rowClick, rowDblclick } from '../commands.js';
import { listView } from '../model.js';
import { card, listed, mode, state, version } from '../store.js';
import { PlaceCard } from './PlaceCard.jsx';

const RowBody = (props) => (
  <>
    <span class="ex-mk" data-mark title={props.row?.typeName}>
      <img class="ti" alt="" src={props.row?.icon} />
    </span>
    <div class="ex-tx">
      <div class="ex-nm" data-bind="name">
        {props.row?.name}
      </div>
      <div class="ex-dt" data-bind="when">
        {props.row?.when}
      </div>
      <div class="ex-sub" data-also hidden={!props.row?.also}>
        {props.row?.also}
      </div>
      <div class="ex-sub" data-hit hidden={!props.row?.hit}>
        {props.row?.hit?.before}
        <Show when={props.row?.hit?.mark}>
          <mark>{props.row?.hit?.mark}</mark>
        </Show>
        {props.row?.hit?.after}
      </div>
    </div>
    <span class="ex-nn" data-nn hidden={!props.row?.count}>
      <Icon class="ex-i" href="#ex-doc" />
      <span data-bind="count">{props.row?.count}</span>
    </span>
  </>
);

function Row(props) {
  const row = createMemo(() => props.list.rows.get(props.id));
  const open = createMemo(() => state().id === props.id);
  const inline = createMemo(() => open() && mode() === 'inline' && card()?.id === props.id);
  return (
    <li
      data-id={props.id}
      tabindex="0"
      class={{ 'ex-row': !inline(), on: open(), 'ex-open': inline(), sel: open() && mode() !== 'inline' }}
      // the card has its own buttons; the second click of a double click is left to dblclick
      onClick={(e) => !e.inCard && e.detail <= 1 && rowClick(props.id)}
      onDblClick={() => rowDblclick(props.id)}
      // a double click zooms; it must not select the name under the pointer (dragging still selects text)
      onMouseDown={(e) => e.detail > 1 && e.preventDefault()}
    >
      <Show when={inline()} fallback={<RowBody row={row()} />}>
        <For each={[card()]}>{(model) => <PlaceCard model={model} />}</For>
      </Show>
    </li>
  );
}

const NoPlaces = () => (
  <li class="ex-emp">
    <span class="ex-bigmk">
      <Icon class="ex-i" href="#ex-search" />
    </span>
    <b>{'No places match.'}</b>
    <span>Try fewer filters.</span>
    <button type="button" class="ex-btn" data-ex="reset" onClick={reset}>
      Reset filters
    </button>
  </li>
);

/** props.loading: what the list shows until the first search. */
export function PlaceList(props) {
  const list = createMemo(() => (version(), listView(listed(), state().id)));
  return (
    <Show when={listed()} fallback={props.loading}>
      <For each={list().ids}>{(id) => <Row id={id} list={list()} />}</For>
      <Show when={list().none}>
        <NoPlaces />
      </Show>
    </Show>
  );
}
