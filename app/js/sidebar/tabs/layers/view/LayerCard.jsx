// One layer: the head with the three-state control; open: tools, description, places, borders and routes, notes.
import { createEffect, createMemo, For, Show } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { Tri } from '../../../view/Tri.jsx';
import { addNote, drawNotes, editLayer, fit, leave, remove, setFilter, showPlace, showShape, startPick, toggle, toggleMore } from '../commands.js';
import { cardHead, detail } from '../model.js';
import { problem } from '../store.js';

const TITLES = {
  show: 'Show: the layer does not change the map',
  only: 'Only: show on the map only the places of this layer',
  hide: 'Hide: hide the places of this layer',
};

export function LayerCard(props) {
  const head = createMemo(() => cardHead(props.id));
  return (
    <li
      class="ly-card"
      data-id={props.id}
      data-lid={props.id}
      data-state={head().tri}
      data-open={head().open ? '' : undefined}
      style={{ '--ly-c': head().color }}
    >
      <div class="ly-head">
        <button
          type="button"
          class="ly-title"
          data-lyact="toggle"
          aria-expanded={head().open ? 'true' : 'false'}
          onClick={() => toggle(props.id)}
        >
          <b class="ly-name">{head().name}</b>
          <span class="ly-catname">{head().category}</span>
          <span class="ly-meta">{head().meta}</span>
        </button>
        {/* the radios of a note form further down are not the mode of the layer */}
        <span data-tri onChange={(e) => e.target.type === 'radio' && setFilter(props.id, e.target.value)}>
          <Tri name={'lyst-' + props.id} value={head().tri} only label="Show this layer on the map" titles={TITLES} />
        </span>
      </div>
      <Show when={head().open}>
        <Detail id={props.id} />
      </Show>
    </li>
  );
}

const Tool = (props) => (
  <button
    type="button"
    class={['ex-ib', props.class]}
    data-lyact={props.act}
    title={props.title}
    aria-label={props.title}
    hidden={props.hidden}
    onClick={props.onClick}
  >
    <Icon class="ex-i" href={props.icon} />
  </button>
);

function Detail(props) {
  const d = createMemo(() => detail(props.id));
  let notes, addButton;
  // the notes are a classic control: it draws into its own empty element
  createEffect(
    () => d(),
    (now) => {
      if (now) drawNotes(notes, props.id);
    }
  );
  return (
    <div class="ly-detail" data-detail>
      <div class="ly-tools">
        <Tool act="editlayer" title="Edit layer" icon="#mr-pencil" hidden={!d()?.can} onClick={() => editLayer(props.id)} />
        <Tool act="editplaces" title="Choose places and borders" icon="#ly-pick" hidden={!d()?.can} onClick={startPick} />
        <Tool act="fit" title="Fit map" icon="#mr-fit" onClick={() => fit(props.id)} />
        <Tool act="delete" class="ex-danger ly-del" title="Delete layer" icon="#ex-trash" hidden={!d()?.admin} onClick={() => remove(props.id)} />
      </div>
      <p class="mr-hint" data-bind="names" hidden={!d()?.severalNames}>
        {d()?.names}
      </p>
      <div class="ly-descs" data-descs>
        <For each={d()?.descriptions ?? []}>
          {(x) => (
            <div class="ly-desc">
              <span class="mr-hint" hidden={!x.language}>
                {x.language}
              </span>
              <p>{x.text}</p>
            </div>
          )}
        </For>
      </div>
      <h4 class="mr-cap" data-bind="placesCap">
        {'Places · ' + (d()?.placeCount ?? 0)}
      </h4>
      <ul class="list mr-rows ly-rows" data-places>
        <For each={d()?.shownPlaces ?? []}>
          {(id) => (
            <Member
              layer={props.id}
              member={id}
              kind="pid"
              name={d()?.placeRows.get(id)?.name}
              icon={d()?.placeRows.get(id)?.icon()}
              can={d()?.can}
              onOpen={() => showPlace(id)}
            />
          )}
        </For>
      </ul>
      <button
        type="button"
        class="btn btn-link btn-xs mr-more"
        data-lyact="more"
        hidden={(d()?.placeCount ?? 0) <= 3}
        onClick={() => toggleMore(props.id)}
      >
        {d()?.more}
      </button>
      <p class="mr-empty" data-noplaces hidden={(d()?.placeCount ?? 0) > 0}>
        <span>{'No places yet.'}</span>
      </p>
      <div data-shapebox hidden={!d()?.shapeIds.length}>
        <h4 class="mr-cap" data-bind="shapesCap">
          {'Borders and routes · ' + (d()?.shapeIds.length ?? 0)}
        </h4>
        <ul class="list mr-rows ly-rows" data-shapes>
          <For each={d()?.shapeIds ?? []}>
            {(id) => (
              <Member
                layer={props.id}
                member={id}
                kind="sid"
                name={d()?.shapeRows.get(id)?.name}
                icon={d()?.shapeRows.get(id)?.icon()}
                can={false}
                onOpen={() => showShape(id)}
              />
            )}
          </For>
        </ul>
      </div>
      <h4 class="mr-cap" data-bind="notesCap">
        {'Notes about this layer · ' + (d()?.notes ?? 0)}
      </h4>
      <div class="ly-notes" data-notes ref={(el) => (notes = el)} />
      <p class="mr-hint" data-nonotes hidden={(d()?.notes ?? 0) > 0}>
        No notes yet.
      </p>
      <button
        type="button"
        class="ex-btn ex-primary"
        data-lyact="addnote"
        hidden={!d()?.can}
        ref={(el) => (addButton = el)}
        onClick={() => addNote(props.id, addButton)}
      >
        <Icon class="mr-i" href="#mr-plus" />
        <span>Add note</span>
      </button>
      <p class="mr-hint ly-login" data-login hidden={!!d()?.can}>
        <Icon class="mr-i" href="#mr-lock" />
        <span>{'Log in to change layers.'}</span>
      </p>
      <p class="mr-err" data-err role="alert">
        {problem()}
      </p>
    </div>
  );
}

/** A row of a member: the row opens it, the x takes it out of the layer. */
const Member = (props) => (
  <li
    class="list-row mr-trow ly-row"
    data-id={props.member}
    data-pid={props.kind === 'pid' ? props.member : undefined}
    data-sid={props.kind === 'sid' ? props.member : undefined}
    onClick={() => props.onOpen()}
  >
    <span class="mr-sym" data-icon>
      {props.icon}
    </span>
    <span class="mr-lname">{props.name}</span>
    <button
      type="button"
      class="ex-ib"
      data-lyact="leave"
      title="Take this place out of the layer (it stays on the main map)"
      aria-label="Take this place out of the layer"
      hidden={!props.can}
      onClick={(e) => {
        e.stopPropagation();
        leave(props.layer, props.member);
      }}
    >
      <Icon class="ex-i" href="#mr-x" />
    </button>
  </li>
);
