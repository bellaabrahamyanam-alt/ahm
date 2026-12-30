// The rows of the list. A click opens or closes the card, a double click also moves the map.
import { For } from 'solid-js';
import { open, rowClick, setVisible, toggle } from '../commands.js';
import { rows } from '../store.js';
import { Icon } from '../../../view/Icon.jsx';
import { ListRow, ROUTE_ROW } from '../../../view/ListRow.jsx';
import { RouteCard } from './RouteCard.jsx';

const triangle = (e) => e.target.closest('.ahm-tri');

export function RouteList() {
  return (
    <For each={rows()} keyed={(r) => r.id}>
      {(row) => (
        <ListRow
          kind={ROUTE_ROW}
          id={row().id}
          open={row().open}
          expanded={row().open}
          visible={row().visible}
          color={row().color}
          mark={<Icon class="mr-i" href="#rt-line" />}
          rowOn={{
            onClick: (e) => !triangle(e) && rowClick(row().id, e.detail),
            onDblClick: (e) => !triangle(e) && open(row().id, true),
            onChange: (e) => e.target.dataset.vis && setVisible(e.target.dataset.vis, e.target.value),
          }}
          headingOn={{
            onKeyDown: (e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              toggle(row().id);
            },
          }}
          body={<For each={row().cards}>{(card) => <RouteCard card={card} />}</For>}
        >
          <b class="rt-name">{row().name}</b>
          <span class="rt-dt">{row().sub}</span>
        </ListRow>
      )}
    </For>
  );
}
