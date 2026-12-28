// The rows of the list. A click opens or closes the card, a double click also moves the map.
import { Tri } from '../../../view/Tri.jsx';
import { For } from 'solid-js';
import { open, rowClick, setVisible, toggle } from '../commands.js';
import { rows } from '../store.js';
import { Icon } from '../../../view/Icon.jsx';
import { RouteCard } from './RouteCard.jsx';

const triangle = (e) => e.target.closest('.ahm-tri');

export function RouteList() {
  return (
    <For each={rows()} keyed={(r) => r.id}>
      {(row) => (
        <li class={['rt-item', { 'rt-open': row().open }]} data-sid={row().id} style={{ '--c': row().color }}>
          <div
            class="rt-row"
            onClick={(e) => !triangle(e) && rowClick(row().id, e.detail)}
            onDblClick={(e) => !triangle(e) && open(row().id, true)}
            onChange={(e) => e.target.dataset.vis && setVisible(e.target.dataset.vis, e.target.value)}
          >
            <span class="mr-tile rt-mk">
              <Icon class="mr-i" href="#rt-line" />
            </span>
            <div
              class="rt-ht"
              role="button"
              tabindex="0"
              aria-expanded={row().open ? 'true' : 'false'}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                toggle(row().id);
              }}
            >
              <b class="rt-name">{row().name}</b>
              <span class="rt-dt">{row().sub}</span>
            </div>
            <span class="ahm-trihost" data-tri>
              <Tri name={'vis-' + row().id} value={row().visible} id={row().id} />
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
