// The card of the open place, in three sizes: in its row, in the dock, on the whole panel. A new model draws a new card.
import { createSignal, For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { LayerSection } from '../../../view/LayerSection.jsx';
import { cardAct, changeLayer, drawNotes, foldEnded, mountCard, openLayer } from '../commands.js';
import { allLabel } from '../logic/card.mjs';
import { closing, fitted, form, noteEditing } from '../store.js';
import { FormFrame } from './PlaceForm.jsx';

const Tool = (props) => (
  <button type="button" class="ex-ib" data-in={props.in} data-ex={props.act} data-can={props.edit ? '' : undefined} title={props.title} aria-label={props.title} hidden={props.hidden}>
    <Icon class="ex-i" href={props.icon} />
  </button>
);

export function PlaceCard(props) {
  const m = props.model;
  const [anim, setAnim] = createSignal(m.fresh); // @starting-style gives the body its closed height for the first frame
  if (m.fresh) setTimeout(() => setAnim(false), 320);
  const not = (sizes) => !sizes.split(' ').includes(m.mode);
  const editing = () => form()?.type === 'edit' && form().id === m.id;
  const body = () => (
    <>
      <div class="ex-tools" data-in="inline full" hidden={not('inline full')}>
        <Tool act="edit" edit title="Edit place" icon="#mr-pencil" hidden={!m.can} />
        <Tool act="from" title="Directions from here" icon="#ex-nav" />
        <Tool act="locate" title="Show on map" icon="#ex-locate" />
        <span class="ex-sp" />
        <Tool in="inline" act="size" title="Larger panel" icon="#ex-fit" hidden={not('inline')} />
      </div>
      <div class="ex-names" data-names>
        {m.names.map((n) => (
          <span class="ex-name">
            <span data-bind="name" lang={n.lang}>
              {n.name}
            </span>
            <em data-bind="lang">{n.lang}</em>
          </span>
        ))}
      </div>
      <p class="ex-hint" data-cert hidden={!m.cert}>
        {m.cert}
      </p>
      <p class="ex-hint" data-srcs hidden={!m.sources.length}>
        <span>Sources:</span>{' '}
        <span data-srclist>
          {m.sources.map((s, i) => [
            i ? '; ' : '',
            s.url ? (
              <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.citation}>
                {s.title}
              </a>
            ) : (
              <span title={s.citation}>{s.title}</span>
            ),
          ])}
        </span>
      </p>
      <div data-in="inline dock full" data-layers>
        <LayerSection
          items={m.layers.items}
          free={m.layers.free}
          can={m.can}
          onOpen={openLayer}
          onLeave={(id) => changeLayer(id, 'remove')}
          onAdd={(id) => changeLayer(id, 'add')}
        />
      </div>
      <div data-in="inline" data-routes hidden={not('inline')}>
        <div class="ex-sec">Routes</div>
        <div class="ex-chips" data-rtchips>
          {m.routes.map((r) => (
            <button type="button" class="ex-chip ex-chipb" data-ex="openroute" data-rid={r.id}>
              <Icon class="ex-i ex-s" href="#ex-route" />
              <span data-bind="label">{r.label}</span>
            </button>
          ))}
        </div>
        <p class="ex-hint" data-noroute hidden={m.routes.length > 0}>
          No route passes here.
        </p>
        <div class="ex-chips ex-gap">
          <button type="button" class="ex-dash" data-ex="findpath">
            Find a path from here…
          </button>
          <button type="button" class="ex-dash" data-ex="startroute" data-can hidden={!m.can}>
            Start a route here
          </button>
        </div>
      </div>
      <div class="ex-nhead">
        <div class="ex-sec" data-bind="notes">
          {'Notes · ' + m.count}
        </div>
        <button type="button" class="ex-more ex-xall" data-ex="expandall" aria-expanded={String(!fitted().folded)} hidden={noteEditing() || !fitted().longs}>
          <span data-bind="alllabel">{allLabel(fitted().folded)}</span>
          <Icon class="ex-i ex-chev" href="#ex-down" />
        </button>
      </div>
      <p class="ex-hint" data-scope hidden={!m.scope || noteEditing()}>
        <span data-bind="scope">{m.scope}</span>{' '}
        <a href="#" data-ex="noteall">
          Show all notes
        </a>
      </p>
      <div class="ex-notes" data-notes ref={(el) => drawNotes(el, m.notes)} />
      <p class="ex-hint" data-nonotes hidden={m.notes.length > 0 || noteEditing()}>
        No notes yet.
      </p>
      <button type="button" class="ex-btn ex-primary" data-ex="addnote" data-can data-in="inline full" hidden={not('inline full') || !m.can || noteEditing()}>
        <Icon class="ex-i" href="#ex-plus" />
        Add note
      </button>
      <div class="ex-lk" data-lock data-in="inline full" hidden={!m.lock || not('inline full')}>
        <Icon class="ex-i" href="#ex-lock" />
        <span data-lockmsg>
          {m.lock?.text}
          {m.lock?.login ? <a href={m.loginUrl}>Log in</a> : null}
        </span>
      </div>
    </>
  );
  return (
    <div
      class="ex-card"
      data-mode={m.mode}
      data-id={m.id}
      data-anim={anim() ? '' : undefined}
      data-closing={closing() ? '' : undefined}
      data-editing={editing() ? '1' : undefined}
      ref={mountCard}
      onClick={(e) => {
        // told to the row: the clicked button may be gone from the card by the time the row hears the click
        e.inCard = true;
        const button = e.target.closest('[data-ex]');
        if (button) cardAct(button, e);
      }}
    >
      <div class="ex-h" data-ex="head" role="button" tabindex="0" aria-expanded={closing() ? 'false' : 'true'}>
        <span class="ex-mk" data-mark title={m.typeName}>
          <img class="ti" alt="" src={m.icon} />
        </span>
        <div class="ex-tx">
          <div class="ex-nm" data-bind="name">
            {m.name}
          </div>
          <div class="ex-dt" data-bind="when">
            {m.when}
          </div>
        </div>
        <span class="ex-nn" data-in="inline" hidden={not('inline')}>
          <Icon class="ex-i" href="#ex-doc" />
          <span data-bind="count">{m.count}</span>
        </span>
        <span class="ex-ch" data-in="inline" hidden={not('inline') && !editing()}>
          <Icon class="ex-i ex-chev" href="#ex-down" />
        </span>
        <Tool in="dock" act="size" title="Larger panel" icon="#ex-expand" hidden={not('dock')} />
        <Tool in="full" act="size" title="Smaller panel" icon="#ex-collapse" hidden={not('full')} />
        <Tool in="dock full" act="close" title="Close" icon="#ex-x" hidden={not('dock full')} />
      </div>
      <div class="ex-b" onTransitionEnd={(e) => e.target === e.currentTarget && foldEnded()}>
        <For each={[editing() ? form() : null]}>{(edited) => (edited ? <FormFrame form={edited} /> : body())}</For>
      </div>
    </div>
  );
}
