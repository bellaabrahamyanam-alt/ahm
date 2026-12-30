// The colour swatches of the layer form, with the colour of its own; same markup as fields.swatches.
import { For } from 'solid-js';

/** props: swatches, colour (logic/colour.mjs), onSwatch(hex), onOwn(hex). */
export function Colours(props) {
  return (
    <div class="ahm-colours" role="radiogroup" aria-label="Colour" data-swatches>
      <For each={props.swatches}>
        {(x) => (
          <label class="ahm-sw" style={{ '--c': x }}>
            <input type="radio" name="lycol" value={x} checked={props.colour.swatch === x} aria-label={'Colour ' + x} onChange={() => props.onSwatch(x)} />
          </label>
        )}
      </For>
      <label class={['ahm-sw ahm-pick', { 'ahm-on': props.colour.own }]} title="Custom colour">
        <input type="color" id="lyCustom" aria-label="Custom colour" value={props.colour.picker} onInput={(e) => props.onOwn(e.target.value)} />
      </label>
    </div>
  );
}
