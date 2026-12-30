// A row of type pills; what does not fit goes into the "+N" menu. The Solid form of fields.typePills, same markup. The chosen code is in
// data-value of the root. Which pills fit is measured by fields.fit, shared with the classic pills.
import { createSignal, flush, For } from 'solid-js';

let count = 0; // one radio group for each control

/** props: items [{ code, name, icon (a symbol id, optional), color }], value, onPick(code). */
export function TypePills(props) {
  const [value, setValue] = createSignal(() => props.value || '');
  const group = `spl${++count}`,
    pills = [];
  let root, more;
  const fit = () => fields.fit(root);
  const attach = (el) => {
    props.onRoot?.(el);
    fields.watchFit((root = el), pills);
  };
  const pick = (code) => {
    setValue(code);
    flush();
    fit();
    props.onPick?.(code);
  };
  return (
    <div class="ahm-pills" role="group" data-value={value()} ref={attach}>
      <div class="ahm-pill-row" data-pills>
        <For each={props.items}>
          {(item) => (
            <button
              type="button"
              class={['btn btn-sm rounded-full ahm-pill', { 'btn-primary': value() === item.code }]}
              data-code={item.code}
              title={item.name}
              aria-pressed={value() === item.code ? 'true' : 'false'}
              ref={(el) => pills.push(el)}
              onClick={() => pick(item.code)}
            >
              {item.icon ? (
                <svg class="mr-i rt-tico" aria-hidden="true" style={{ '--c': item.color }}>
                  <use href={item.icon} />
                </svg>
              ) : null}
              {item.node}
              <span data-bind="code">{item.label ?? item.name}</span>
            </button>
          )}
        </For>
      </div>
      <details class="dropdown dropdown-end ahm-more" ref={(el) => (more = el)} hidden>
        <summary class="btn btn-sm btn-neutral btn-soft rounded-full" data-bind="more" />
        <ul class="dropdown-content menu bg-base-200 rounded-box ahm-menu" data-menu>
          <For each={props.items}>
            {(item) => (
              <li>
                <label>
                  <input
                    type="radio"
                    class="radio radio-sm radio-primary"
                    name={group}
                    value={item.code}
                    checked={value() === item.code}
                    onChange={(e) => {
                      e.stopPropagation();
                      more.open = false;
                      pick(item.code);
                    }}
                  />
                  <span class="ly-code" data-bind="pcode">
                    {item.code}
                  </span>
                  <span data-bind="pname">{item.name}</span>
                </label>
              </li>
            )}
          </For>
        </ul>
      </details>
    </div>
  );
}
