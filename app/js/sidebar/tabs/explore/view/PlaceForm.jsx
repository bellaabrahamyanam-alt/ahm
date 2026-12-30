// The place form: names, type, dates (or the height of a mountain), certainty, radius, sources and position. The type pills
// are still the classic control (they carry an image marker); it comes with the model.
import { createSignal, For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { DateField } from '../../../view/DateField.jsx';
import { NameList } from '../../../view/NameList.jsx';
import { TypePills } from '../../../view/TypePills.jsx';
import { addSource, cancelForm, focusNewName, mountForm, positionTyped, saveForm, typePicked } from '../commands.js';
import { formError, mountain } from '../store.js';

const Box = (props) => (
  <label class="ex-srcrow">
    <input type="checkbox" class="checkbox checkbox-sm checkbox-primary" value={props.value} checked={props.checked} />
    <span>
      <b data-bind="title">{props.title}</b>
      {props.children}
    </span>
  </label>
);

const NumberBox = (props) => <input type="number" data-f={props.field} data-value={props.field} aria-label={props.label} ref={(el) => (el.value = props.start)} {...props.limits} />;

export function PlaceFields(props) {
  const m = props.model;
  const [offered, setOffered] = createSignal({ sources: m.sources, ticked: m.ticked });
  let names; // the name cards: names.add()
  const oneMoreName = () => {
    names.add();
    focusNewName();
  };
  const newSource = async () => {
    const next = await addSource();
    if (next) setOffered(next);
  };
  return (
    <div class="ex-pf">
      <p class="ex-pin" data-pin hidden={!m.pin}>
        <Icon class="ex-i" href="#ex-locate" />
        <span>Drag the red pin on the map to place it, or type the coordinates below.</span>
      </p>
      <div class="ex-sec">Names</div>
      <div class="ex-pfnames" data-names>
        <NameList langs={m.langs} names={m.names} api={(a) => (names = a)} />
      </div>
      <button type="button" class="btn btn-sm btn-outline ex-addname" data-act="addname" onClick={oneMoreName}>
        <Icon class="ex-i" href="#ex-plus" />
        Add another name
      </button>
      <p class="ahm-hint">One place can have several names, even in one language. Language missing? Ask an administrator to add it (More › Languages).</p>
      <div class="ex-sec">Type</div>
      <div data-type>
        <TypePills items={m.types} value={m.type} onPick={typePicked} />
      </div>
      <p class="ahm-hint">Type missing? Ask an administrator to add it (More › Types).</p>
      <div data-when hidden={mountain()}>
        <div class="ex-sec">Began / founded</div>
        <div data-from>
          <DateField date={m.from} />
        </div>
        <div class="ex-sec">Ended / abandoned</div>
        <div data-to>
          <DateField date={m.to} />
        </div>
      </div>
      <div data-height hidden={!mountain()}>
        <div class="ex-sec">Height (optional)</div>
        <label class="ex-unit">
          <NumberBox field="height" label="Height in metres" start={m.height} limits={{ min: '0', max: '9000', step: '1' }} />
          <span>metres above sea level</span>
        </label>
      </div>
      <div class="ex-sec">Certainty</div>
      <div data-cert>
        <TypePills items={m.certainties} value={m.certainty} />
      </div>
      <div class="ex-sec">Radius (optional)</div>
      <label class="ex-unit">
        <NumberBox field="radius" label="Radius in metres" start={m.radius} limits={{ min: '1', max: '1000000', step: '1' }} />
        <span>metres</span>
      </label>
      <p class="ahm-hint">A circle is drawn on the map when the place is approximate or disputed.</p>
      <div class="ex-sec">Sources</div>
      <div class="ex-srcs" data-srcs>
        <For each={offered().sources} fallback={<p class="ahm-hint">No sources yet. Add the first one below.</p>}>
          {(s) => (
            <Box value={s.id} checked={offered().ticked.includes(s.id)} title={s.title}>
              <small data-bind="sub" hidden={!(s.citation || s.url)}>
                {s.citation || s.url || ''}
              </small>
            </Box>
          )}
        </For>
      </div>
      <details class="ex-newsrc" data-newsrc>
        <summary>New source</summary>
        <input class="input input-sm w-full" data-f="st" placeholder="Title" aria-label="Source title" />
        <input class="input input-sm w-full" data-f="sc" placeholder="Citation (optional)" aria-label="Source citation" />
        <input class="input input-sm w-full" data-f="su" placeholder="Link, https://… (optional)" aria-label="Source link" />
        <button type="button" class="btn btn-sm btn-soft" data-act="addsrc" onClick={newSource}>
          <Icon class="ex-i" href="#ex-plus" />
          Add source
        </button>
      </details>
      <div class="ex-sec">Position</div>
      <div class="ex-pos">
        <label class="input input-sm">
          <span>lat</span>
          <NumberBox field="lat" label="Latitude" start={m.lat} limits={{ step: 'any', min: '-90', max: '90', required: true }} />
        </label>
        <label class="input input-sm">
          <span>lon</span>
          <NumberBox field="lon" label="Longitude" start={m.lon} limits={{ step: 'any', min: '-180', max: '180', required: true }} />
        </label>
      </div>
      <div data-layers hidden={!m.layers.length}>
        <div class="ex-sec">{'Add the new place to layers'}</div>
        <div class="ex-srcs" data-lylist>
          {m.layers.map((l) => (
            <Box value={l.id} checked={l.ticked} title={l.name} />
          ))}
        </div>
        <p class="ahm-hint">It stays on the main map as well.</p>
      </div>
    </div>
  );
}

/** The form with its error line and the pinned Save | Cancel bar. */
export function FormFrame(props) {
  const acts = { save: saveForm, cancel: cancelForm };
  return (
    <form
      class="ahm-form"
      novalidate
      onSubmit={(e) => e.preventDefault()}
      onClick={(e) => acts[e.target.closest('[data-act]')?.dataset.act]?.()}
      onInput={(e) => e.target.matches('[data-f=lat], [data-f=lon]') && positionTyped()}
      ref={mountForm}
    >
      <h3 class="ahm-title" data-bind="title">
        {props.form.type === 'new' ? 'New place' : 'Edit place'}
      </h3>
      <div class="ahm-form-body" data-body>
        <PlaceFields model={props.form.model} />
      </div>
      <p class="ex-pferr text-error" role="alert" data-pferr>
        {formError()}
      </p>
      <div class="ahm-pin">
        <button type="button" class="btn btn-primary" data-act="save" data-bind="save">
          Save
        </button>
        <button type="button" class="btn btn-neutral btn-soft" data-act="cancel" data-bind="cancel">
          Cancel
        </button>
      </div>
    </form>
  );
}
