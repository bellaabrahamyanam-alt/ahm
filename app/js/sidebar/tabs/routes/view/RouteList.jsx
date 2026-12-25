// The rows of the list. routes.js still reads the clicks on #rtList.
import { For } from 'solid-js';
import { rows } from '../store.js';
import { Icon } from './Icon.jsx';
import { RouteCard } from './RouteCard.jsx';

export function RouteList() {
  return (
    <For each={rows()} keyed={(r) => r.id}>
      {(row) => (
        <li class={['rt-item', { 'rt-open': row().open }]} data-sid={row().id} style={{ '--c': row().color }}>
          <div class="rt-row">
            <span class="mr-tile rt-mk">
              <Icon class="mr-i" href="#rt-line" />
            </span>
            <div class="rt-ht" role="button" tabindex="0" aria-expanded={row().open ? 'true' : 'false'}>
              <b class="rt-name">{row().name}</b>
              <span class="rt-dt">{row().sub}</span>
            </div>
            <span class="ahm-trihost" data-tri>
              {fields.tri({ name: 'vis-' + row().id, value: row().visible, id: row().id })}
            </span>
            <Icon class="mr-i rt-chev" href="#mr-chev" />
          </div>
          <div class="rt-body" hidden={!row().open}>
            <For each={row().cards}>{(card) => <RouteCard card={card} />}</For>
          </div>
        </li>
      )}
    </For>
  );
}
