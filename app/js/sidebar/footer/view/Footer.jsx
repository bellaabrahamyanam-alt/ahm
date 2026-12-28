// The Period | Moment footer (foundation v2, frames s001 s022 s049).
import { For } from 'solid-js';
import { dragEnd, dragMoment, moment, play, redraw, resetPeriod, setSpeed, setUndated } from '../commands.js';
import { footer } from '../store.js';

const BARS = Array.from({ length: 48 }, (_, i) => i); // made once; only their height and class change
const SPEEDS = [1, 10, 50, 100, 500];

/** One end of the Period: the two handles do not pass each other. */
const Handle = (props) => (
  <input
    type="range"
    id={props.id}
    class="ahm-handle"
    min="0"
    max="1000"
    value={props.value}
    aria-label={props.label}
    data-ft="period"
    hidden={props.hidden}
    ref={props.ref}
    onInput={props.onInput}
    onChange={() => redraw(true)}
  />
);

export function Footer() {
  const m = () => footer() ?? { bars: [], from: 0, to: 1000, at: 500, range: 'Any', any: true, zero: null };
  let from, to;
  const drag = (which) => (e) => {
    if (+from.value > +to.value) which === 'from' ? (from.value = to.value) : (to.value = from.value);
    dragEnd(which, +e.target.value);
  };
  const bar = (i) => m().bars[i];
  return (
    <>
      <div class="ahm-row ahm-foot-top">
        <div class="join ahm-seg" role="group" aria-label="Period or Moment">
          <input
            type="radio"
            name="ftMode"
            id="ftModePeriod"
            class="btn btn-sm join-item"
            aria-label="Period"
            checked={!m().moment}
            onChange={() => moment(false)}
          />
          <input
            type="radio"
            name="ftMode"
            id="ftModeMoment"
            class="btn btn-sm join-item"
            aria-label="Moment"
            checked={!!m().moment}
            disabled={!m().canMoment}
            onChange={() => moment(true)}
          />
        </div>
        <div class="ahm-row ahm-grow ahm-end" data-ft="period" hidden={!!m().moment}>
          <b id="ftRange">{m().range}</b>
          <button
            type="button"
            id="ftClear"
            class="ex-ib"
            title="Reset the period to Any"
            aria-label="Reset the period to Any"
            disabled={!!m().any}
            onClick={resetPeriod}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div class="ahm-row ahm-grow ahm-end" data-ft="moment" hidden={!m().moment}>
          <div class="ahm-moment">
            <small>MOMENT</small>
            <b id="ftDate">{m().date}</b>
          </div>
          <button
            type="button"
            id="ftPlay"
            class={['btn btn-primary btn-circle', { 'ahm-playing': !!m().playing }]}
            aria-label={m().playing ? 'Pause' : 'Play'}
            onClick={play}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>
      </div>
      <div class="join ahm-seg ahm-speed" id="ftSpeed" data-ft="moment" role="group" aria-label="Speed, years per second" hidden={!m().moment}>
        <For each={SPEEDS}>
          {(speed) => (
            <input
              type="radio"
              name="ftSpeed"
              class="btn btn-sm join-item"
              value={speed}
              aria-label={speed + '×'}
              checked={m().speed === speed}
              onChange={() => setSpeed(speed)}
            />
          )}
        </For>
      </div>
      <div class="ahm-hist" id="ftHist" hidden={!m().span}>
        <div class="ahm-bars" id="ftBars">
          <For each={BARS}>{(i) => <i class={{ in: !!bar(i)?.on }} style={{ height: bar(i) ? bar(i).height + '%' : undefined }} />}</For>
        </div>
        <Handle id="ftFrom" label="Period from" ref={(el) => (from = el)} value={m().from} hidden={!!m().moment} onInput={drag('from')} />
        <Handle id="ftTo" label="Period to" ref={(el) => (to = el)} value={m().to} hidden={!!m().moment} onInput={drag('to')} />
        <input
          type="range"
          id="ftAt"
          class="ahm-handle"
          min="0"
          max="1000"
          value={m().at ?? 500}
          aria-label="Moment"
          data-ft="moment"
          hidden={!m().moment}
          onInput={(e) => dragMoment(+e.target.value)}
        />
      </div>
      <div class="ahm-axis" id="ftAxis" hidden={!m().span}>
        <span class="ahm-ax-l" id="ftAxL">
          {m().first}
        </span>
        <span class="ahm-ax-z" id="ftAxZ" hidden={m().zero === null} style={{ left: m().zero === null ? undefined : m().zero + '%' }}>
          0
        </span>
        <span class="ahm-ax-r" id="ftAxR">
          {m().last}
        </span>
      </div>
      <label class="ahm-row ahm-between" data-ft="moment" hidden={!m().moment}>
        <span>{'Show undated places'}</span>
        <input type="checkbox" id="ftUndated" class="toggle toggle-primary" checked={!!m().undated} onChange={(e) => setUndated(e.target.checked)} />
      </label>
    </>
  );
}
