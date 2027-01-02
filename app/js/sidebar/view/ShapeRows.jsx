// The rows of the Borders and Rivers lists. shapes.js gives ready values; props.on says what a row does.
// The open row carries its card; while its form is open, it carries the form node instead.
import { For } from 'solid-js';
import { list } from './listModel.js';
import { ListRow, SHAPE_ROW } from './ListRow.jsx';
import { ShapeCard } from './ShapeCard.jsx';

export function ShapeRows(props) {
  return (
    <>
      <For each={list().status ? [list().status] : []}>
        {(status) => <li ref={(el) => kit.state(el, status.kind, status.text)} />}
      </For>
      <For each={list().rows}>
        {(row) => (
          <ListRow
            kind={SHAPE_ROW}
            id={row.id}
            open={!!(row.card || row.body)}
            expanded={row.expanded}
            visible={row.visible}
            mark={row.icon}
            markTitle={row.type}
            itemOn={{
              onClick: (e) => props.on.click(e, row.id),
              onKeyDown: (e) => props.on.key(e, row.id),
              onDblClick: (e) => props.on.open(e, row.id),
              onChange: (e) => props.on.visible(e),
            }}
            body={row.card ? <ShapeCard card={row.card} on={props.on.card} /> : row.body}
          >
            <b class="bd-title">{row.title}</b>
            <span class="bd-sub">{row.sub}</span>
            <span class="bd-sub" hidden={!row.alias}>
              {row.alias}
            </span>
          </ListRow>
        )}
      </For>
    </>
  );
}
