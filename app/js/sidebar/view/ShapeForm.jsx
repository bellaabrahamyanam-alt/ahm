// The fields of the Borders and Rivers form and its heading. The frame (header, names, pinned Save | Cancel) is put around them by the tab.
import { For } from 'solid-js';
import { DateField } from './DateField.jsx';
import { NameList } from './NameList.jsx';
import { TypePills } from './TypePills.jsx';

const ADD_NAME = { 'data-names': '' };

const CERTAINTY = [
  ['', 'Not stated'],
  ['exact', 'Exact'],
  ['approximate', 'Approximate'],
  ['disputed', 'Disputed'],
];

/** The names section and the fields; rendered straight into the body of the frame, which moves with the form. */
export function ShapeBody(props) {
  const m = props.model;
  let names;
  return (
    <>
      <div class="mr-names">
        <h4 class="mr-cap">Names</h4>
        <NameList class="mr-namelist" attrs={ADD_NAME} langs={m.langs} names={m.names} api={(a) => (names = a)} />
        <button type="button" class="btn btn-sm btn-outline ex-addname" data-act="addname" onClick={() => names.add(m.lang())}>
          <svg class="mr-i" aria-hidden="true">
            <use href="#mr-plus" />
          </svg>
          <span>Add another name</span>
        </button>
        <p class="mr-hint">{m.codeNote}</p>
      </div>
      <ShapeFields model={m} />
    </>
  );
}

function ShapeFields(props) {
  const m = props.model;
  const cap = (text) => <h4 class="mr-cap">{text}</h4>;
  return (
    <div class="bd-fields">
      {cap('Type')}
      <div data-type>
        <TypePills items={m.types} value={m.type} />
      </div>
      {cap('Began')}
      <div data-from>
        <DateField date={m.from} />
      </div>
      {cap('Ended')}
      <div data-to>
        <DateField date={m.to} />
      </div>
      <p class="mr-hint">{'Leave “Unknown” for a modern border or when you do not know. Borders with dates follow the period filter.'}</p>
      <label class="mr-row" data-closeprev hidden={!m.closePrev}>
        <input type="checkbox" id="shClosePrev" class="checkbox checkbox-sm checkbox-primary" checked />
        <span>End the previous version the day before</span>
      </label>
      <div class="bd-ev">
        {cap('Certainty (optional)')}
        <select class="select pf-cert" aria-label="Certainty">
          <For each={CERTAINTY}>{([value, text]) => <option value={value} selected={value === (m.certainty || '')}>
              {text}
            </option>}</For>
        </select>
        {cap('Sources (optional)')}
        <div class="bd-col pf-srcs" data-srcs>
          <For each={m.sources}>
            {(source) => (
              <label class="mr-row">
                <input type="checkbox" class="checkbox checkbox-sm checkbox-primary" value={source.id} checked={source.ticked} />
                <span>{source.title}</span>
              </label>
            )}
          </For>
          {m.sources.length ? null : <p class="ahm-hint">{'No sources yet. Add the first one below.'}</p>}
        </div>
        <details class="collapse collapse-arrow bg-base-200 pf-newsrc">
          <summary class="collapse-title">New source</summary>
          <div class="collapse-content bd-col">
            <input class="input input-sm pf-st" placeholder="Title" aria-label="Source title" />
            <input class="input input-sm pf-sc" placeholder="Citation (optional)" aria-label="Source citation" />
            <input class="input input-sm pf-su" placeholder="Link, https://… (optional)" aria-label="Source link" />
            <button type="button" class="btn btn-sm btn-primary" data-act="srcadd">
              Add source
            </button>
            <p class="text-error mr-hint pf-srcerr" role="alert" />
          </div>
        </details>
        <p id="shErr" class="mr-err" role="alert" />
      </div>
    </div>
  );
}

export const ShapeBanner = (props) => (
  <div class="bd-headcard">
    <h3>{props.title}</h3>
    <p class="mr-hint">{props.sub}</p>
  </div>
);
