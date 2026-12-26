// The fields of the route form. The frame (header, pinned buttons) and the shared field builders come with the model.
import { For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { problem } from '../store.js';
import { addName, showPlace } from '../commands.js';

const Cap = (props) => <h4 class="mr-cap">{props.text}</h4>;

const Step = (props) => {
  const step = props.step;
  if (step.sep)
    return (
      <span class="rt-sep" aria-hidden="true">
        →
      </span>
    );
  if (!step.pid) return <span class="rt-chip rt-static">free point</span>;
  return (
    <button type="button" class="btn btn-sm rounded-full rt-chip" data-rtact="place" data-pid={step.pid} onClick={() => showPlace(step.pid)}>
      {step.label}
    </button>
  );
};

export function RouteForm(props) {
  const m = props.model;
  const body = (
    <div class="rt-fields">
      <div class="rt-banner" hidden={m.editing}>
        <h3 class="rt-title">{m.title}</h3>
        <p class="mr-hint">{m.sub}</p>
        <p class="mr-hint" data-vnote hidden={!m.vnote}>
          {m.vnote}
        </p>
      </div>
      <div>
        <Cap text={'Places on the way'} />
        <div class="rt-chips" data-chain>
          <For each={m.chain}>{(step) => <Step step={step} />}</For>
          {m.chain.length ? null : <span class="mr-hint">{'No place on the way: it runs between free points.'}</span>}
        </div>
        <p class="mr-hint" data-stophint hidden={!m.editing}>
          {'To change the places or the course of the line, close this and use “Edit path”.'}
        </p>
      </div>
      <div>
        <Cap text="Names" />
        <div class="rt-namelist" id="rtNames" />
        <button type="button" class="btn btn-sm btn-outline ex-addname" data-rtact="addname" onClick={() => addName()}>
          <Icon class="mr-i" href="#mr-plus" />
          Add another name
        </button>
      </div>
      <div>
        <Cap text="Type" />
        <div data-type />
        <label class="mr-row mr-tog rt-two-way">
          <span class="mr-tile">
            <Icon class="mr-i" href="#rt-swap" />
          </span>
          <span class="mr-grow">Usable both ways</span>
          <input type="checkbox" id="rtTwo" class="toggle toggle-primary mr-tg" />
        </label>
      </div>
      <div>
        <Cap text="Began" />
        <div data-from />
      </div>
      <div>
        <Cap text="Ended" />
        <div data-to />
        <p class="mr-hint">{'Dates are optional. Routes with dates follow the period filter.'}</p>
      </div>
      <label class="rt-check" data-closeprev hidden={!m.closePrev}>
        <input type="checkbox" id="rtClosePrev" class="checkbox checkbox-primary checkbox-sm" checked />
        <span>End the previous version the day before</span>
      </label>
      <div class="alert alert-error alert-soft rt-alert" role="alert" hidden={!problem()}>
        <Icon class="mr-i" href="#mr-alert" />
        <span id="rtErr">{problem()}</span>
      </div>
    </div>
  );
  return m.frame(body);
}
