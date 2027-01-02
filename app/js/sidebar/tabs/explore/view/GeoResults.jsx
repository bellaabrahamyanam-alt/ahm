// "Other places" of the search: what the geocoder found (or its state), the credit and the help line.
import { For, Match, Show, Switch } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { pickOther } from '../commands.js';
import { geo } from '../store.js';

const Row = (props) => (
  <li
    class="ex-row ex-geo"
    tabindex="0"
    onClick={() => pickOther(props.index)}
    onKeyDown={(e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      pickOther(props.index);
    }}
  >
    <span class="ex-mk ex-mkb">
      <Icon class="ex-i" href="#ex-pin" />
    </span>
    <div class="ex-tx">
      <div class="ex-nm" data-bind="name">
        {props.row.name}
      </div>
      <div class="ex-dt" data-bind="sub">
        {props.row.sub}
      </div>
    </div>
    <Icon class="ex-i ex-go" href="#ex-right" />
  </li>
);

export const GeoResults = () => (
  <Show when={geo()}>
    <div class="ex-sec ex-geohd">{'Other places (OpenStreetMap)'}</div>
    <Switch>
      <Match when={geo()?.state === 'busy'}>
        <div class="ex-geobusy" role="status">
          <div class="skeleton ex-sk" />
          <div class="skeleton ex-sk" />
          <p class="ex-hint">Searching…</p>
        </div>
      </Match>
      <Match when={geo()?.state === 'none'}>
        <div class="ex-emp ex-geoempty">
          <span class="ex-bigmk">
            <Icon class="ex-i" href="#ex-globe" />
          </span>
          <b>{'No other places found.'}</b>
          <span>Check the spelling or try another name.</span>
        </div>
      </Match>
      <Match when={geo()?.state === 'error'}>
        <div class="ex-errb" role="alert">
          <Icon class="ex-i" href="#ex-warn" />
          <span>The search service is not available right now.</span>
        </div>
      </Match>
      <Match when={geo()?.state === 'rows'}>
        <ul class="ex-geolist">
          <For each={geo()?.rows}>{(row) => <Row row={row} index={row.index} />}</For>
        </ul>
        <p class="ex-hint ex-credit">
          {'Search: Nominatim · © '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            OpenStreetMap contributors
          </a>
        </p>
        <p class="ex-hint ex-help">{'Press Enter to search other places. Needs 3 or more letters.'}</p>
      </Match>
    </Switch>
  </Show>
);
