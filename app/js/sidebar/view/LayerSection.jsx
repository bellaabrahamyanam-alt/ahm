// "In layers" of a card, with "Add to a layer": the Solid form of fields.layerSection and fields.addToLayer, same markup.
import { For } from 'solid-js';
import { Icon } from './Icon.jsx';

const dot = (color) => ({ '--c': color || 'var(--ahm-muted)' }); // a layer without a colour has the grey dot

/** props: free [{ id, name, color }] the item can still join, onPick(id). */
export function AddToLayer(props) {
  let menu;
  return (
    <details class="dropdown ahm-dd ahm-addly" ref={(el) => (menu = el)}>
      <summary class="ahm-addly-btn">
        <Icon class="mr-i" href="#mr-plus" />
        Add to a layer
      </summary>
      <ul class="dropdown-content menu bg-base-200 rounded-box ahm-menu" data-menu>
        <li data-none hidden={props.free.length > 0}>
          <span class="ahm-hint">{'No other layers.'}</span>
        </li>
        <For each={props.free}>
          {(layer) => (
            <li>
              <button
                type="button"
                class="ahm-addly-item"
                data-addly
                data-lid={layer.id}
                onClick={(e) => {
                  e.stopPropagation(); // the card's own click handlers must not act on it
                  menu.open = false;
                  props.onPick(layer.id);
                }}
              >
                <i class="ahm-ldot" data-dot style={dot(layer.color)} />
                <span data-bind="label">{layer.name}</span>
              </button>
            </li>
          )}
        </For>
      </ul>
    </details>
  );
}

/** props: items (the layers it is in), free (those it can join), can, label, onOpen(id), onLeave(id), onAdd(id). */
export const LayerSection = (props) => (
  <div class="ahm-lysec">
    <div class="ex-sec" data-bind="label">{props.label || 'Layers'}</div>
    <div class="ex-chips" data-lychips>
      <For each={props.items}>
        {(layer) => (
          <span class="ex-chip" data-lid={layer.id}>
            <button type="button" class="ex-chipb" data-ex="golayer" onClick={() => props.onOpen(layer.id)}>
              <i class="ex-cdot" data-dot style={dot(layer.color)} />
              <span data-bind="label">{layer.name}</span>
            </button>
            <button
              type="button"
              class="ex-x"
              data-can
              data-ex="leave"
              title="Take this place out of the layer (it stays on the main map)"
              aria-label="Take this place out of the layer"
              hidden={!props.can}
              onClick={() => props.onLeave(layer.id)}
            >
              <Icon class="ex-i ex-s" href="#ex-x" />
            </button>
          </span>
        )}
      </For>
    </div>
    <p class="ex-hint" data-nolayer hidden={props.items.length > 0}>
      Not in any layer.
    </p>
    <div class="ex-add" data-addto hidden={!props.can}>
      {props.can ? <AddToLayer free={props.free} onPick={props.onAdd} /> : null}
    </div>
  </div>
);
