// The layer form: names, one description per language, category, dates, colour.
import { For, Show } from 'solid-js';
import { DateField } from '../../../view/DateField.jsx';
import { Icon } from '../../../view/Icon.jsx';
import { NameList } from '../../../view/NameList.jsx';
import { TypePills } from '../../../view/TypePills.jsx';
import { addDescription, chooseOwn, chooseSwatch, closeForm, formError as fail, removeDescription, saveForm, useAColor } from '../commands.js';
import { dateModes, langItems } from '../logic/form.mjs';
import { colour, descriptions, formError, useColor } from '../store.js';
import { Colours } from './Colours.jsx';

const ACTS = { adddesc: addDescription, save: saveForm, cancel: closeForm };
const NAMES = { 'data-names': '' };

export function LayerForm(props) {
  const model = props.model; // the form is made anew for another model
  let names;
  // a new name starts with the first language
  const act = (name) => (name === 'addname' ? names.add(model.langs[0]?.code) : ACTS[name]?.());
  const body = (
    <form
      class="ahm-form"
      id="lyFormBox"
      novalidate
      onSubmit={(e) => e.preventDefault()}
      onClick={(e) => act(e.target.closest('[data-act]')?.dataset.act)}
      onInput={() => fail('')}
    >
      <h3 class="ahm-title">{model.title}</h3>
      <div class="ahm-form-body" data-body>
        <div class="mr-names">
          <h4 class="mr-cap">Names</h4>
          <NameList class="mr-namelist" attrs={NAMES} langs={model.langs} names={model.names} api={(a) => (names = a)} />
          <button type="button" class="btn btn-sm btn-outline ex-addname" data-act="addname">
            <Icon class="mr-i" href="#mr-plus" />
            <span>Add another name</span>
          </button>
          <p class="mr-hint">Language missing? Ask an administrator (More › Languages).</p>
        </div>
        <div class="ly-fields">
          <div class="ly-sec">
            <h4 class="mr-cap">Description (one per language, optional)</h4>
            <div class="mr-namelist" data-descs>
              <For each={descriptions()}>
                {(row) => (
                  <div class="ly-descrow">
                    <div data-lang>
                      <TypePills items={langItems(model.langs, row.lang)} value={row.lang} onPick={(code) => (row.lang = code)} />
                    </div>
                    <div class="ly-descbox">
                      <textarea
                        class="textarea"
                        data-value="text"
                        rows="3"
                        placeholder="description"
                        aria-label="Description"
                        ref={(el) => (el.value = row.text)}
                        onInput={(e) => (row.text = e.target.value)}
                      />
                      <button type="button" class="ex-ib" title="Remove this description" aria-label="Remove this description" onClick={() => removeDescription(row)}>
                        <Icon class="ex-i" href="#mr-x" />
                      </button>
                    </div>
                  </div>
                )}
              </For>
            </div>
            <button type="button" class="btn btn-sm btn-outline ex-addname" data-act="adddesc">
              <Icon class="mr-i" href="#mr-plus" />
              <span>Add a description</span>
            </button>
          </div>
          <div class="ly-sec">
            <h4 class="mr-cap">Category (optional)</h4>
            <select id="lyFCat" class="select mr-select" aria-label="Category" onChange={(e) => (model.category = e.target.value)}>
              <option value="">— none —</option>
              <For each={model.categories}>
                {(c) => (
                  <option value={c.id} selected={model.category === c.id}>
                    {c.name}
                  </option>
                )}
              </For>
            </select>
          </div>
          <div class="ly-sec">
            <h4 class="mr-cap">Dates (optional)</h4>
            <p class="ly-sub">From</p>
            <div data-from>
              <DateField date={model.from} modes={dateModes(model.from).modes} />
            </div>
            <p class="ly-sub">To</p>
            <div data-to>
              <DateField date={model.to} modes={dateModes(model.to).modes} />
            </div>
          </div>
          <div class="ly-sec ahm-look">
            <h4 class="mr-cap">Colour (optional)</h4>
            <div class="ahm-lookrow">
              <span>Colour</span>
              <Colours swatches={model.swatches} colour={colour()} onSwatch={chooseSwatch} onOwn={chooseOwn} />
            </div>
            <label class="ahm-check">
              <input
                type="checkbox"
                id="lyUseColor"
                class="checkbox checkbox-primary checkbox-sm"
                checked={useColor()}
                onChange={(e) => useAColor(e.target.checked)}
              />
              <span>Use a colour</span>
            </label>
          </div>
          <p class="mr-err ly-ferr" role="alert" data-ferr hidden={!formError()}>
            <Icon class="mr-i" href="#mr-alert" />
            <span>{formError()}</span>
          </p>
        </div>
      </div>
      <div class="ahm-pin">
        <button type="button" class="btn btn-primary" data-act="save">
          Save
        </button>
        <button type="button" class="btn btn-neutral btn-soft" data-act="cancel">
          Cancel
        </button>
      </div>
    </form>
  );
  return (
    <Show when={model.card} fallback={body}>
      <div class="ahm-editcard">
        <div class="bd-head">
          <span class="mr-tile ahm-dot-tile" data-icon style={{ '--c': model.card.color }} />
          <div class="bd-ht">
            <b class="bd-title">{model.card.title}</b>
            <span class="bd-sub">{model.card.sub}</span>
          </div>
          <svg class="mr-i bd-chev" aria-hidden="true">
            <use href="#mr-chev" />
          </svg>
        </div>
        <div class="ahm-editcard-body">{body}</div>
      </div>
    </Show>
  );
}
