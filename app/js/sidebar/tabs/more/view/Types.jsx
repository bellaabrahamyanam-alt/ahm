// The Types card of More: the dictionary every place, line, area and river type is chosen from.
import { For, Show } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { addType, editType, toggleGroup, typeIcon } from '../commands.js';
import { typeList } from '../store.js';
import { Loading } from './Loading.jsx';

const ADD = [
  ['point', 'Place type'],
  ['line', 'Line type'],
  ['area', 'Area type'],
  ['river', 'River type'],
];

export const TypeLine = () => <>{typeList()?.line ?? ''}</>;

export function Types() {
  const can = () => !!typeList()?.can;
  return (
    <Show when={typeList()} fallback={<Loading />}>
      <p class="mr-hint">
        {
          'Every place, border and route has one of these types; the type decides its marker, line or colour. Missing one? Ask an administrator.'
        }
      </p>
      <div id="typeList" class="mr-groups">
        <For each={typeList().groups}>
          {(group) => (
            <div class="mr-group">
              <h4 class="mr-cap">{group.caption}</h4>
              <ul class="list mr-rows">
                <For each={group.rows}>
                  {(row) => (
                    <li class={['list-row mr-trow', { 'mr-on': row.on }]}>
                      <span class="mr-sym">{typeIcon(row)}</span>
                      <span class="mr-lname">{row.name}</span>
                      <span class="mr-kind">{row.kind}</span>
                      <span class="badge badge-sm">{row.count}</span>
                      <button
                        type="button"
                        class="ex-ib"
                        data-tyedit={row.code}
                        title={'Edit ' + row.name}
                        aria-label={'Edit ' + row.name}
                        hidden={!can()}
                        onClick={() => editType(row.code)}
                      >
                        <Icon class="ex-i" href="#mr-pencil" />
                      </button>
                    </li>
                  )}
                </For>
              </ul>
              <button
                type="button"
                class="btn btn-link btn-xs mr-more"
                data-more={group.geometry}
                hidden={!group.more}
                onClick={() => toggleGroup(group.geometry)}
              >
                {group.more}
              </button>
            </div>
          )}
        </For>
      </div>
      <p id="tyEmpty" class="mr-empty" hidden={!typeList().empty}>
        <span>No types yet. (empty list)</span>
      </p>
      <div id="typeAdmin" class="mr-adds" hidden={!can()}>
        <For each={ADD}>
          {([geometry, label]) => (
            <button type="button" class="btn btn-sm btn-neutral" data-tynew={geometry} onClick={() => addType(geometry)}>
              <Icon class="mr-i" href="#mr-plus" />
              <span>{label}</span>
            </button>
          )}
        </For>
      </div>
      <p id="tyRO" class="mr-hint" hidden={can()}>
        Only administrators can add a type. Missing one? Ask an administrator.
      </p>
    </Show>
  );
}
