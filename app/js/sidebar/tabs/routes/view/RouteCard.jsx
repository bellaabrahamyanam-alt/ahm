// The card of the open route. A new card object gives a new card: the list makes one on every change.
// data-rtact names a button. The look controls (view/Look.jsx) are told apart by their ids.
import { LayerSection } from '../../../view/LayerSection.jsx';
import { Look } from '../../../view/Look.jsx';
import { For } from 'solid-js';
import { can } from '../../../logic/rules.mjs';
import { Icon } from '../../../view/Icon.jsx';
import { problem } from '../store.js';
import { cardTool, lookChange, lookInput, openRoute, showPlace } from '../commands.js';
import { routeKind } from '../logic/kind.mjs';

const LAYER_HOST = { 'data-layers': '' };
const CLASSES = { delete: 'ex-ib ex-danger rt-del' };

const RouteChip = (props) => (
  <button
    type="button"
    class={['btn btn-sm rounded-full rt-chip', { 'btn-primary': props.chip.current }]}
    data-rtact="open"
    data-sid={props.chip.sid}
    onClick={() => openRoute(props.chip.sid)}
    aria-current={props.chip.current ? 'true' : undefined}
  >
    {props.chip.label}
  </button>
);

const Step = (props) => {
  const step = props.step;
  if (step.sep)
    return (
      <span class="rt-sep" aria-hidden="true">
        <Icon class="mr-i" href="#rt-next" />
      </span>
    );
  if (step.km) return <span class="rt-km">{step.km}</span>;
  return (
    <button
      type="button"
      class="btn btn-sm rounded-full rt-chip"
      data-rtact="place"
      data-pid={step.pid}
      title="Show on the map"
      onClick={() => showPlace(step.pid)}
    >
      {step.label}
    </button>
  );
};

export function RouteCard(props) {
  const card = props.card;
  const may = (rule) => can(rule, null, { canEdit: card.can, path: card.path });
  return (
    <div
      class="rt-card"
      onInput={(e) => lookInput(e.target)}
      onChange={(e) => lookChange(e.target)}
    >
      <div class="rt-tools" role="toolbar" aria-label="Actions">
        <For each={card.tools}>
          {(act) => {
            const [icon, title, rule] = routeKind.buttons[act];
            return (
              <button
                type="button"
                class={CLASSES[act] ?? 'ex-ib'}
                title={title}
                aria-label={act === 'addversion' ? undefined : title}
                data-rtact={act}
                onClick={(e) => cardTool(act, e.currentTarget)}
                hidden={!may(rule)}
              >
                <Icon class="ex-i" href={icon} />
                {act === 'addversion' ? <span class="ahm-sr">{'New version…'}</span> : null}
              </button>
            );
          }}
        </For>
      </div>
      <div class="rt-names" hidden={!card.names.length}>
        <For each={card.names}>
          {(n) => (
            <span class="rt-oname">
              <span>{n.name}</span>
              <em>{n.lang}</em>
            </span>
          )}
        </For>
      </div>
      <div hidden={!card.versions.length}>
        <h4 class="mr-cap">
          <span>{'Versions in time · ' + card.versions.length}</span>
        </h4>
        <div class="rt-chips" data-vlist>
          <For each={card.versions}>{(chip) => <RouteChip chip={chip} />}</For>
        </div>
      </div>
      <div>
        <h4 class="mr-cap">{'Places on the way'}</h4>
        <div class="rt-chips">
          <For each={card.chain}>{(step) => <Step step={step} />}</For>
        </div>
        <p class="mr-hint" hidden={!!card.chain.length}>
          {'No places on the way yet. Edit the path and click places to make them stops.'}
        </p>
        <p class="mr-hint" hidden={!card.free}>
          {card.free}
        </p>
      </div>
      <div hidden={!card.joins.length}>
        <h4 class="mr-cap">Joins</h4>
        <div class="rt-chips">
          <For each={card.joins}>{(chip) => <RouteChip chip={chip} />}</For>
        </div>
        <p class="mr-hint">{'Routes that pass one of its places: use “Find a path” to chain them.'}</p>
      </div>
      <div>
        <Look {...card.look} />
      </div>
      <div {...LAYER_HOST}>
        <LayerSection {...card.membership} />
      </div>
      <div>
        <h4 class="mr-cap">Notes</h4>
        <div class="rt-notes" data-notes ref={(host) => card.fillNotes(host)} />
        <p class="mr-hint" hidden={!card.noNotes}>
          No notes yet.
        </p>
        <button type="button" class="ex-btn ex-primary" data-rtact="addnote" onClick={(e) => cardTool('addnote', e.currentTarget)} hidden={!may('note')}>
          <Icon class="mr-i" href="#mr-plus" />
          Add note
        </button>
      </div>
      <p class="mr-hint" hidden={!card.osm}>
        {routeKind.credit.before}
        <a class="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
          OpenStreetMap contributors
        </a>
        {routeKind.credit.after}
      </p>
      <div class="alert alert-error alert-soft rt-alert" role="alert" hidden={!problem()}>
        <Icon class="mr-i" href="#mr-alert" />
        <span id="rtErr">{problem()}</span>
      </div>
    </div>
  );
}
