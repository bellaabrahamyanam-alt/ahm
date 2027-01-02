// The Maps fold of More: one row per image overlay, and the Add button. map/overlays.js reads the events by the data attributes.
import { For } from 'solid-js';
import { overlays } from '../store.js';

const Icon = (props) => (
  <svg class={props.class} aria-hidden="true">
    <use href={props.href} />
  </svg>
);

export const OverlayLine = () => <>{overlays().line}</>;

export const OverlayEmpty = () => (
  <p id="ovEmpty" class="mr-hint" hidden={!!overlays().rows.length}>
    No historical maps yet.
  </p>
);

function Row(props) {
  const row = () => overlays().rows.find((r) => r.id === props.id);
  return (
    <div class="mr-ov" data-id={props.id}>
      <div class="mr-ovhead">
        <input
          type="checkbox"
          class="checkbox checkbox-primary checkbox-sm"
          data-ov={props.id}
          aria-label="Show on the map"
          checked={!!row()?.on}
        />
        <b class="mr-ovtitle">{row()?.title}</b>
        <button type="button" class="ex-ib" data-fit={props.id} title="Zoom to this map" aria-label="Zoom to this map">
          <Icon class="ex-i" href="#mr-fit" />
        </button>
        <button type="button" class="ex-ib" data-edit={props.id} title="Edit" aria-label="Edit" hidden={!overlays().can}>
          <Icon class="ex-i" href="#mr-pencil" />
        </button>
      </div>
      <p class="mr-hint ovhint" hidden={!row()?.hint}>
        {row()?.hint}
      </p>
      <label class="mr-ovop ahm-lookrow">
        <span>Opacity</span>
        <input
          type="range"
          class="range range-primary range-xs"
          min="0"
          max="1"
          step="0.05"
          data-opa={props.id}
          title="Opacity (only for you)"
          value={row()?.opacity}
        />
        <output>{row()?.percent}</output>
      </label>
    </div>
  );
}

export const OverlayRows = () => <For each={overlays().rows.map((r) => r.id)}>{(id) => <Row id={id} />}</For>;

export function OverlayAdmin() {
  const some = () => !!overlays().rows.length;
  return (
    <div id="ovAdmin" class="mr-admin" hidden={!overlays().can}>
      <button
        type="button"
        id="ovAdd"
        class={['btn btn-sm btn-outline ex-addname btn-primary', { 'btn-dash': some(), 'rounded-full': some() }]}
      >
        <span class="mr-addic">
          <Icon class="mr-i" href={some() ? '#mr-plus' : '#mr-upload'} />
        </span>
        <span>Add image overlay</span>
      </button>
    </div>
  );
}
