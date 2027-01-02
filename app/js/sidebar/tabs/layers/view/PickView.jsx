// Choosing places and borders: tick them here or click them on the map; nothing is saved until "Save places".
import { createMemo, For } from 'solid-js';
import { SearchField } from '../../../view/SearchField.jsx';
import { savePlaces, stopPick, toggleMember } from '../commands.js';
import { delta, placePicks, shapePicks, ticked } from '../model.js';
import { problem, setPickQuery } from '../store.js';

function Row(props) {
  const on = createMemo(() => ticked(props.id));
  return (
    <li class="ly-pick" data-id={props.id} data-pid={props.id}>
      <label class="ly-pickl">
        <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" checked={on()} onChange={() => toggleMember(props.id)} />
        <span class="ly-pname">{props.name}</span>
        <span class="ly-tag">{props.tag}</span>
      </label>
    </li>
  );
}

export function PickView() {
  const change = createMemo(delta),
    found = createMemo(placePicks),
    borders = createMemo(shapePicks);
  return (
    <div id="ly-pick-view" class="ly-view">
      <div class="ly-banner" role="note">
        <b>{'Choose the places and borders of this layer'}</b>
        <p>{'Click places or borders on the map, or tick them below. Everything stays on the main map.'}</p>
      </div>
      <div id="lyDelta" class="ly-chips">
        <output id="lyAdd" class="badge badge-primary" aria-label="Places and borders added">
          {change()[0]}
        </output>
        <output id="lyRem" class="badge badge-outline" aria-label="Places and borders removed">
          {change()[1]}
        </output>
        <span class="mr-hint">no changes yet when both are 0</span>
      </div>
      <div style={{ display: 'contents' }} onInput={(e) => e.target.id === 'lyPickQ' && setPickQuery(e.target.value)}>
        <SearchField id="lyPickQ" placeholder="Find a place or border…" />
      </div>
      <ul id="lyPick" class="ly-picks">
        <For each={found().ids}>{(id) => <Row id={id} name={found().rows.get(id)?.name} tag={found().rows.get(id)?.tag} />}</For>
      </ul>
      <h4 id="lyPickShCap" class="mr-cap" hidden={!borders().ids.length}>
        Borders
      </h4>
      <ul id="lyPickShapes" class="ly-picks">
        <For each={borders().ids}>{(id) => <Row id={id} name={borders().rows.get(id)?.name} tag={borders().rows.get(id)?.tag} />}</For>
      </ul>
      <p id="lyPickEmpty" class="mr-empty" hidden={found().ids.length + borders().ids.length > 0}>
        <span>Nothing matches.</span>
      </p>
      <p id="lyErr" class="mr-err" role="alert">
        {problem()}
      </p>
    </div>
  );
}

export const PickBar = () => (
  <div class="ahm-pin">
    <div class="mr-bar2">
      <button type="button" class="btn btn-primary" data-lyact="saveplaces" onClick={savePlaces}>
        {'Save places'}
      </button>
      <button type="button" class="btn btn-neutral" data-lyact="cancelplaces" onClick={() => stopPick()}>
        Cancel
      </button>
    </div>
  </div>
);
