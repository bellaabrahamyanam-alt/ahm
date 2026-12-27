// "Find a path between places": the routes that share a place chain into a journey.
import { For, Show } from 'solid-js';
import { find, forget, openRoute, pickWay, putEnds, toggled, typedEnds } from '../commands.js';
import { ends, error, finderOpen, found, placeNames, shown } from '../store.js';
import { Icon } from '../../../view/Icon.jsx';


export function PathFinder() {
  let from, to;
  const run = (fit) => find(from.value, to.value, fit);
  const enter = (e) => e.key === 'Enter' && run();
  const typed = () => ({ from: from.value, to: to.value });
  const clear = (next) => {
    putEnds(typed(), next);
    forget();
  };
  const swap = () => {
    putEnds(typed(), { from: to.value, to: from.value });
    if (found()) run();
  };
  const end = (field, ref, label, dot) => (
    <label class={['input rt-in', { 'input-error': error().field === field }]}>
      <span class={['mr-dot', dot]} />
      <input
        id={field === 'from' ? 'rtFrom' : 'rtTo'}
        ref={ref}
        list="rtPlaceList"
        value={ends()[field]}
        onInput={() => typedEnds(typed())}
        placeholder={label + ' (a place)'}
        aria-label={label}
        aria-invalid={error().field === field ? 'true' : 'false'}
        autocomplete="off"
        onKeyDown={enter}
      />
    </label>
  );
  return (
    <>
      <datalist id="rtPlaceList">
        <For each={placeNames()}>{(name) => <option value={name} />}</For>
      </datalist>
      <details
        class="collapse mr-card"
        id="rtFinder"
        open={finderOpen()}
        hidden={!shown()}
        onToggle={(e) => toggled(e.currentTarget.open)}
      >
        <summary class="collapse-title mr-head">
          <span class="mr-tile">
            <Icon class="mr-i" href="#rt-path" />
          </span>
          <span class="mr-ht">
            <span class="mr-title">{'Find a path between places'}</span>
            <span class="mr-sub" id="rtFindSub">
              {found() ? found().sub : 'Chains routes that share a place'}
            </span>
          </span>
          <Icon class="mr-i mr-chev" href="#mr-chev" />
        </summary>
        <div class="collapse-content mr-body">
          <div class="rt-pair">
            {end('from', (el) => (from = el), 'From', 'mr-a')}
            <button type="button" class="ex-ib" title="Swap" aria-label="Swap" id="rtSwap" onClick={swap}>
              <Icon class="ex-i" href="#rt-swap" />
            </button>
            {end('to', (el) => (to = el), 'To', 'mr-b')}
            <button
              type="button"
              class="ex-ib"
              title="Clear the destination"
              aria-label="Clear the destination"
              id="rtToClear"
              onClick={() => {
                clear({ from: from.value, to: '' });
                to.focus();
              }}
            >
              <Icon class="ex-i" href="#mr-x" />
            </button>
          </div>
          <p class="rt-ferr" role="alert" hidden={!error().text}>
            <Icon class="mr-i" href="#mr-alert" />
            <span id="rtFindErr">{error().text}</span>
          </p>
          <div class="rt-two">
            <button type="button" id="rtFind" class="btn btn-primary" onClick={() => run()}>
              Find path
            </button>
            <button type="button" id="rtFindClear" class="btn btn-neutral" onClick={() => clear({ from: '', to: '' })}>
              Clear
            </button>
          </div>
          <p class="mr-hint" id="rtFindHelp" hidden={!!found()}>
            Chains the routes that pass a common place, in the direction they allow, for the period chosen in Explore.
          </p>
          <p class="mr-hint rt-nopath" id="rtNoPath" hidden={!found()?.noPath}>
            {found()?.noPath}
          </p>
          <p class="mr-hint" id="rtWayCount" hidden={!found()?.count}>
            {found()?.count}
          </p>
          <ul id="rtFound" class="rt-ways">
            <For each={found()?.ways ?? []}>
              {(way, i) => (
                <li class={['rt-way', { 'rt-on': i() === found()?.pick }]} onClick={() => pickWay(i())}>
                  <button type="button" class="rt-wpick" aria-pressed={i() === found()?.pick ? 'true' : 'false'}>
                    <b>{way.title}</b>
                    <span>{way.sum}</span>
                  </button>
                  <ol>
                    <For each={way.legs}>{(leg) => <Leg leg={leg} />}</For>
                  </ol>
                </li>
              )}
            </For>
          </ul>
        </div>
      </details>
    </>
  );
}

const Leg = (props) => (
  <li class="rt-leg">
    <button
      type="button"
      class="btn btn-sm rounded-full rt-chip"
      onClick={(e) => {
        e.stopPropagation();
        openRoute(props.leg.sid);
      }}
    >
      <Icon class="mr-i" href="#rt-line" />
      <span>{props.leg.route}</span>
    </button>
    <span>{props.leg.ends}</span>
    <span class="rt-km">{props.leg.km}</span>
  </li>
);
