// The language filter: the most used languages as chips, all of them in the "+N" picker, one language at a time. Which chips
// fit in one row is measured (dom/fit.js).
import { createEffect, createMemo, createSignal, flush, For } from 'solid-js';
import { pickedLang, rankLangs } from '../logic/filters.mjs';
import { fitting, watchSize } from './dom/fit.js';

const TOP = 5; // while the panel has no width yet

/** props: items [{ code, name, count }], chosen (a code, or ''), onPick(code). */
export function LangFilter(props) {
  const ranked = createMemo(() => rankLangs(props.items));
  const [shown, setShown] = createSignal(null); // the codes shown as chips; null while they are measured: all are in
  const isShown = (code) => !shown() || shown().includes(code);
  const hidden = () => ranked().filter((i) => !shown() || !shown().includes(i.code));
  const label = () => {
    const n = hidden().length;
    return '+' + n + (shown() && hidden().some((i) => i.code === props.chosen) ? ' · 1' : '');
  };
  const chips = new Map();
  let root, more;
  const fit = () => {
    setShown(null);
    flush();
    const codes = ranked().map((i) => i.code);
    const at = fitting(
      root,
      more,
      codes.map((c) => chips.get(c)),
      TOP
    );
    setShown(at.map((i) => codes[i]));
    flush();
  };
  const watch = (el) => watchSize((root = el), fit);
  // new languages or counts: measure again, once the chips are drawn
  createEffect(
    () => ranked().map((i) => i.name + i.count).join(),
    () => queueMicrotask(fit)
  );
  const pick = (code) => props.onPick(pickedLang(props.chosen, code));
  return (
    <div class="ahm-pills" ref={watch}>
      <div class="ahm-pill-row" data-pills>
        <For each={ranked()} keyed={(i) => i.code}>
          {(item) => (
            <button
              type="button"
              class={['btn btn-sm rounded-full ahm-pill', { 'btn-primary': props.chosen === item().code }]}
              data-code={item().code}
              hidden={!isShown(item().code)}
              ref={(el) => chips.set(item().code, el)}
              onClick={() => pick(item().code)}
            >
              <span data-bind="code">{`${item().name} ${item().count}`}</span>
            </button>
          )}
        </For>
      </div>
      <details class="dropdown ahm-more" ref={(el) => (more = el)} hidden={!hidden().length}>
        <summary class="btn btn-sm btn-neutral btn-soft rounded-full" data-bind="more">
          {label()}
        </summary>
        <div class="dropdown-content bg-base-200 rounded-box ahm-menu">
          <ul class="menu" data-menu>
            <For each={ranked()} keyed={(i) => i.code}>
              {(item) => (
                <li hidden={!!shown() && shown().includes(item().code)}>
                  <label>
                    <input
                      type="checkbox"
                      class="checkbox checkbox-sm checkbox-primary"
                      value={item().code}
                      checked={props.chosen === item().code}
                      onChange={(e) => {
                        e.stopPropagation();
                        pick(item().code);
                      }}
                    />
                    <span data-bind="name">{item().name}</span>
                    <span class="badge badge-xs" data-bind="count">
                      {item().count}
                    </span>
                  </label>
                </li>
              )}
            </For>
          </ul>
          <div class="ahm-row ahm-between">
            <button type="button" class="btn btn-ghost btn-sm" data-act="clear" onClick={() => props.onPick('')}>
              Clear
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-act="done" onClick={() => (more.open = false)}>
              Done
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}
