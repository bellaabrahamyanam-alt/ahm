// The visibility switch Show | (Only) | Hide: the Solid form of fields.tri, same markup. Its radios send `change`; `data-vis` names the object.
import { For } from 'solid-js';

const SEGMENTS = {
  show: ['#ly-eye', 'Show on the map'],
  only: ['#ly-only', 'Only: show on the map only this'],
  hide: ['#ly-hide', 'Hide: do not show on the map'],
};

/** props: name (of the radio group), value, id (optional, the object), only (adds the middle switch), label, titles. */
export const Tri = (props) => (
  <div class="join ahm-tri" role="radiogroup" aria-label={props.label || 'Show on the map'}>
    <For each={props.only ? ['show', 'only', 'hide'] : ['show', 'hide']}>
      {(value) => (
        <label class="btn join-item" title={props.titles?.[value] || SEGMENTS[value][1]}>
          <input
            type="radio"
            class="mr-hide"
            name={props.name}
            value={value}
            checked={value === props.value}
            data-vis={props.id}
            aria-label={SEGMENTS[value][1]}
          />
          <svg class="mr-i" aria-hidden="true">
            <use href={SEGMENTS[value][0]} />
          </svg>
        </label>
      )}
    </For>
  </div>
);
