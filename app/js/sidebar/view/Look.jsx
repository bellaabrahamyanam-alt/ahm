// The Look block of a card: colour, opacity, width, show name. The Solid form of fields.look, same markup and ids (they start with
// props.prefix). The controls send `input` and `change`; the numbers beside the sliders follow by themselves.
import { createSignal, For } from 'solid-js';

/** props: prefix, color, opacity, opLabel, minOpacity, width (null: an area, no width row), label, disabled. */
export function Look(props) {
  const [opacity, setOpacity] = createSignal(() => props.opacity);
  const [width, setWidth] = createSignal(() => props.width ?? 6.5); // hidden without a width: the middle of the slider
  const color = () => String(props.color || '').toLowerCase();
  return (
    <div class="ahm-look">
      <h4 class="mr-cap">Look</h4>
      <div class="ahm-lookrow">
        <span>Colour</span>
        <div class="ahm-colours" data-swatches>
          <For each={UI_SWATCHES}>
            {(x) => (
              <label class="ahm-sw" style={{ '--c': x }}>
                <input type="radio" name={props.prefix + 'Sw'} value={x} checked={x.toLowerCase() === color()} disabled={!!props.disabled} aria-label={'Colour ' + x} />
              </label>
            )}
          </For>
          <label class={['ahm-sw ahm-pick', { 'ahm-on': !!color() && !UI_SWATCHES.some((x) => x.toLowerCase() === color()) }]} title="Custom colour">
            <input type="color" aria-label="Custom colour" id={props.prefix + 'Color'} value={color() || UI_SWATCHES[0]} disabled={!!props.disabled} />
          </label>
        </div>
      </div>
      <label class="mr-ovop ahm-lookrow">
        <span>{props.opLabel || 'Opacity'}</span>
        <input
          type="range"
          class="range range-primary range-xs"
          max="1"
          step="0.05"
          id={props.prefix + 'Op'}
          data-op
          min={props.minOpacity ?? 0.1}
          value={props.opacity}
          disabled={!!props.disabled}
          onInput={(e) => setOpacity(+e.target.value)}
        />
        <output id={props.prefix + 'OpVal'} data-opout>{Math.round(opacity() * 100) + '%'}</output>
      </label>
      <label class="mr-ovop ahm-lookrow" data-widthrow hidden={props.width === null}>
        <span>Width</span>
        <input
          type="range"
          class="range range-primary range-xs"
          min="0.5"
          max="12"
          step="0.5"
          id={props.prefix + 'Width'}
          data-wd
          value={width()}
          disabled={!!props.disabled}
          onInput={(e) => setWidth(+e.target.value)}
        />
        <output id={props.prefix + 'WidthVal'} data-wdout>{width() + ' px'}</output>
      </label>
      <label class="ahm-check">
        <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" id={props.prefix + 'Label'} data-lb checked={!!props.label} disabled={!!props.disabled} />
        <span>Show the name on the map</span>
      </label>
    </div>
  );
}
