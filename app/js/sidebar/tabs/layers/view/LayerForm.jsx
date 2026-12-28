// The layer form: names, one description per language, category, dates, colour. The names, the language pills, the date
// fields and the swatches are the classic controls; they come with the model.
import { For, Show } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { addDescription, addName, closeForm, formError as fail, removeDescription, saveForm, useAColor } from '../commands.js';
import { descriptions, formError, useColor } from '../store.js';

const ACTS = { addname: addName, adddesc: addDescription, save: saveForm, cancel: closeForm };

export function LayerForm(props) {
  const model = props.model; // the form is made anew for another model
  const body = (
    <form
      class="ahm-form"
      id="lyFormBox"
      novalidate
      onSubmit={(e) => e.preventDefault()}
      onClick={(e) => ACTS[e.target.closest('[data-act]')?.dataset.act]?.()}
      onInput={() => fail('')}
    >
      <h3 class="ahm-title">{model.title}</h3>
      <div class="ahm-form-body" data-body>
        {model.names}
        <div class="ly-fields">
          <div class="ly-sec">
            <h4 class="mr-cap">Description (one per language, optional)</h4>
            <div class="mr-namelist" data-descs>
              <For each={descriptions()}>
                {(row) => (
                  <div class="ly-descrow">
                    <div data-lang>{row.pills}</div>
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
            <div data-from>{model.from}</div>
            <p class="ly-sub">To</p>
            <div data-to>{model.to}</div>
          </div>
          <div class="ly-sec ahm-look">
            <h4 class="mr-cap">Colour (optional)</h4>
            <div class="ahm-lookrow">
              <span>Colour</span>
              {model.colour.box}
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
