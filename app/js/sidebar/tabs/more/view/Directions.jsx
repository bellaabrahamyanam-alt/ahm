// The Directions card of More: a car route between two points chosen on the map.
import { Icon } from '../../../view/Icon.jsx';
import { clear, swap } from '../directions.commands.js';
import { way } from '../store.js';

function Point(props) {
  return (
    <div class="mr-pt">
      <div class="mr-field">
        <span class={['mr-dot', props.dot]} />
        <span id={props.id} class={['mr-grow', { 'mr-empty-pt': !!props.point?.empty }]}>
          {props.point?.name}
        </span>
      </div>
      <button type="button" id={props.button} class="ex-ib" title={props.title} aria-label={props.title} onClick={props.onClick}>
        <Icon class="ex-i" href={props.icon} />
      </button>
    </div>
  );
}

export function Directions() {
  const stats = () => way()?.stats;
  return (
    <>
      <Point dot="mr-a" id="rFrom" point={way()?.from} button="rSwap" title="Swap start and destination" icon="#mr-swap" onClick={swap} />
      <Point dot="mr-b" id="rTo" point={way()?.to} button="rClear" title="Clear" icon="#mr-x" onClick={clear} />
      <p id="rInfo" class={['mr-hint', { 'mr-err': !!way()?.error }]} hidden={!way()?.info}>
        {way()?.info}
      </p>
      <div id="rStats" class="stats mr-stats" hidden={!stats()}>
        <div class="stat">
          <div class="stat-title">Distance</div>
          <div class="stat-value">
            <span id="rKm">{stats()?.km}</span>
            <small>km</small>
          </div>
        </div>
        <div class="stat">
          <div class="stat-title">Car</div>
          <div class="stat-value">
            <span id="rHours" hidden={!stats()?.hours}>
              <span id="rH">{stats()?.hours}</span>
              <small>h</small>
            </span>
            <span id="rM">{stats()?.minutes}</span>
            <small>min</small>
          </div>
        </div>
      </div>
      <p class="mr-hint">Click a place or any point on the map, then choose “Directions from/to here”. Car routes only.</p>
      <p class="mr-hint">
        {'Routes: '}
        <a href="https://project-osrm.org" target="_blank" rel="noopener">
          OSRM
        </a>
        {' demo server · © '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
          OpenStreetMap contributors
        </a>
        .
      </p>
    </>
  );
}

