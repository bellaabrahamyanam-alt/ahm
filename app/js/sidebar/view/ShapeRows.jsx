// The rows of the Borders and Rivers lists. shapes.js gives ready values; props.on says what a row does.
// The open row carries its card; while its form is open, it carries the form node instead.
import { createSignal, flush, For } from 'solid-js';
import { ShapeCard } from './ShapeCard.jsx';

const [list, setList] = createSignal({ rows: [], status: null });

export function showRows(next) {
  setList(next);
  flush();
}

export function ShapeRows(props) {
  return (
    <>
      <For each={list().status ? [list().status] : []}>
        {(status) => <li ref={(el) => kit.state(el, status.kind, status.text)} />}
      </For>
      <For each={list().rows}>
        {(row) => (
          <li class={['bd-item', { 'bd-open': !!(row.card || row.body) }]} data-sid={row.id}
            onClick={(e) => props.on.click(e, row.id)}
            onKeyDown={(e) => props.on.key(e, row.id)}
            onDblClick={(e) => props.on.open(e, row.id)}
            onChange={(e) => props.on.visible(e)}
          >
            <div class="bd-head">
              <span class="mr-tile" data-icon title={row.type}>
                {row.icon}
              </span>
              <div class="bd-ht" role="button" tabindex="0" aria-expanded={row.expanded ? 'true' : 'false'}>
                <b class="bd-title">{row.title}</b>
                <span class="bd-sub">{row.sub}</span>
                <span class="bd-sub" hidden={!row.alias}>
                  {row.alias}
                </span>
              </div>
              <span class="ahm-trihost" data-tri>
                {fields.tri({ name: 'vis-' + row.id, value: row.visible, id: row.id })}
              </span>
              <svg class="mr-i bd-chev" aria-hidden="true">
                <use href="#mr-chev" />
              </svg>
            </div>
            <div class="bd-body" hidden={!(row.card || row.body)}>
              {row.card ? <ShapeCard card={row.card} on={props.on.card} /> : row.body}
            </div>
          </li>
        )}
      </For>
    </>
  );
}
