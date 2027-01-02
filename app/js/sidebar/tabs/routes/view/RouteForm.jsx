// The route form: header, fields and pinned buttons. The model holds plain values.
import { createSignal, For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { DateField } from '../../../view/DateField.jsx';
import { NameList } from '../../../view/NameList.jsx';
import { TypePills } from '../../../view/TypePills.jsx';
import { busy, problem } from '../store.js';
import { backToMap, discardForm, saveRoute, showPlace } from '../commands.js';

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
    <button
      type="button"
      class="btn btn-sm rounded-full rt-chip"
      data-rtact="place"
      data-pid={step.pid}
      onClick={() => showPlace(step.pid)}
    >
      {step.label}
    </button>
  );
};

export function RouteForm(props) {
  const m = props.model;
  const [two, setTwo] = createSignal(m.twoway);
  let chosen = false,
    names; // the name list
  const follow = (type) => !chosen && setTwo(m.twowayOf(type));
  const form = (
    <form class="ahm-form" id="rtForm" novalidate>
      <h3 class="ahm-title">{m.title}</h3>
      <div class="ahm-form-body" data-body>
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
              {m.chain.length ? null : (
                <span class="mr-hint">{'No place on the way: it runs between free points.'}</span>
              )}
            </div>
            <p class="mr-hint" data-stophint hidden={!m.editing}>
              {'To change the places or the course of the line, close this and use “Edit path”.'}
            </p>
          </div>
          <div>
            <Cap text="Names" />
            <NameList id="rtNames" langs={m.langs} names={m.names} api={(a) => (names = a)} />
            <button
              type="button"
              class="btn btn-sm btn-outline ex-addname"
              data-rtact="addname"
              onClick={() => names.add()}
            >
              <Icon class="mr-i" href="#mr-plus" />
              Add another name
            </button>
          </div>
          <div>
            <Cap text="Type" />
            <div data-type>
              <TypePills items={m.types} value={m.type} onPick={follow} />
            </div>
            <label class="mr-row mr-tog rt-two-way">
              <span class="mr-tile">
                <Icon class="mr-i" href="#rt-swap" />
              </span>
              <span class="mr-grow">Usable both ways</span>
              <input
                type="checkbox"
                id="rtTwo"
                class="toggle toggle-primary mr-tg"
                checked={two()}
                onChange={(e) => {
                  chosen = true; // the type no longer sets it
                  setTwo(e.target.checked);
                }}
              />
            </label>
          </div>
          <div>
            <Cap text="Began" />
            <div data-from><DateField date={m.from} /></div>
          </div>
          <div>
            <Cap text="Ended" />
            <div data-to><DateField date={m.to} /></div>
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
      </div>
      <div class={['ahm-pin', { 'ahm-pin-three': m.back }]}>
        <button
          type="button"
          class="btn btn-primary"
          data-act="save"
          data-rtact="save"
          disabled={busy()}
          onClick={() => saveRoute()}
        >
          {m.save}
        </button>
        {m.back ? (
          <button type="button" class="btn btn-neutral" data-rtact="back" onClick={() => backToMap()}>
            Back to the map
          </button>
        ) : null}
        <button
          type="button"
          class="btn btn-neutral"
          data-act="cancel"
          data-rtact="cancel"
          onClick={() => discardForm()}
        >
          {m.cancel}
        </button>
      </div>
    </form>
  );
  if (!m.head) return form;
  return (
    <div class="ahm-editcard">
      <div class="bd-head">
        <span class="mr-tile" data-icon>
          {m.head.icon()}
        </span>
        <div class="bd-ht">
          <b class="bd-title">{m.head.title}</b>
          <span class="bd-sub">{m.head.sub}</span>
        </div>
        <Icon class="mr-i bd-chev" href="#mr-chev" />
      </div>
      <div class="ahm-editcard-body" data-slot>
        {form}
      </div>
    </div>
  );
}
