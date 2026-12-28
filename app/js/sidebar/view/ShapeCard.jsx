// The card of the open border or river. A new card object gives a new card: the list makes one on every change.
// What the buttons and the look controls do comes in props.on. data-shact (data-rvact) names a button.
import { LayerSection } from './LayerSection.jsx';
import { Look } from './Look.jsx';
import { For } from 'solid-js';
import { can } from '../logic/rules.mjs';
import { Icon } from './Icon.jsx';

const LAYER_HOST = { 'data-layers': '' };
// [icon, title, rule of logic/rules.mjs]; no rule: anyone may. A kind may give its own icon or title.
const TOOLS = {
  edit: ['#mr-pencil', 'Edit names, type and dates', 'edit'],
  editshape: [null, 'Edit shape', 'redraw'],
  addversion: ['#bd-history', 'New version…', 'newVersion'],
  fit: ['#mr-fit', 'Fit map'],
  delete: ['#ex-trash', null, 'remove'],
};
const NAME = {
  tags: (n) => (
    <div class="bd-name">
      <span>{n.name}</span>
      <span class="bd-tags">
        <For each={n.langs}>{(lang) => <span class="bd-tag">{lang}</span>}</For>
      </span>
    </div>
  ),
  line: (n) => (
    <span class="rv-name">
      <span>{n.name}</span>
      <em>{n.langs[0]}</em>
    </span>
  ),
};

export function ShapeCard(props) {
  const card = props.card,
    kind = card.kind;
  const may = (rule) => !rule || can(rule, null, { canEdit: card.can, path: card.path });
  const hidden = kind.readerHides && !card.can;
  return (
    <div class={kind.cardClass}>
      <div class="bd-actions" role="toolbar" aria-label="Actions">
        <For each={kind.tools}>
          {(act) => {
            const [icon, title, rule] = TOOLS[act];
            const label = title ?? kind.deleteTitle;
            return (
              <>
                {act === 'delete' ? <span class="mr-grow" /> : null}
                <button
                  type="button"
                  class={act === 'delete' ? 'ex-ib ex-danger' : 'ex-ib'}
                  title={label}
                  aria-label={label}
                  {...{ [act === 'delete' ? kind.deleteMark : 'data-shact']: act }}
                  onClick={(e) => props.on.act(card.id, act, e.currentTarget)}
                  hidden={!may(rule)}
                >
                  <Icon class="ex-i" href={icon ?? kind.editIcon} />
                  {act === 'addversion' ? <span class="ahm-sr">{'New version…'}</span> : null}
                </button>
              </>
            );
          }}
        </For>
      </div>
      <div class="bd-names" data-names hidden={!card.names.length}>
        <For each={card.names}>{NAME[kind.nameStyle]}</For>
      </div>
      <div data-versions hidden={!card.versions.length}>
        <h4 class="mr-cap">
          <span>{'Versions in time · ' + card.versions.length}</span>
        </h4>
        <div class="bd-vlist" data-vlist>
          <For each={card.versions}>
            {(v) => (
              <button
                type="button"
                class={['btn btn-sm rounded-full', { 'btn-primary': v.current }]}
                data-shact={v.current ? undefined : 'version'}
                data-sid={v.current ? undefined : v.sid}
                onClick={() => v.current || props.on.version(v.sid)}
                aria-current={v.current ? 'true' : undefined}
              >
                {v.label}
              </button>
            )}
          </For>
        </div>
      </div>
      <p class="bd-evid" data-evid hidden={!card.certainty && !card.sources.length}>
        <span>{card.certainty}</span>
        <span data-srcs hidden={!card.sources.length}>
          <span>{(card.certainty ? ' · ' : '') + 'Sources: '}</span>
          <span data-srclist>
            <For each={card.sources}>
              {(source, i) => (
                <>
                  {i() ? ', ' : ''}
                  <a
                    class={source.href ? 'link link-primary' : undefined}
                    href={source.href || undefined}
                    title={source.tip}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.title}
                  </a>
                </>
              )}
            </For>
          </span>
        </span>
      </p>
      <div data-look hidden={hidden} onInput={(e) => props.on.preview(card.id, e.target)} onChange={(e) => props.on.style(card.id, e.target)}>
        <Look {...card.look} />
      </div>
      <div {...LAYER_HOST} hidden={hidden}>
        <LayerSection {...card.membership} />
      </div>
      <div>
        <h4 class="mr-cap">
          <span>{'Notes · ' + card.noteCount}</span>
        </h4>
        <div class="bd-notes" data-notes ref={(host) => card.fillNotes(host)} />
        <button type="button" class="ex-btn ex-primary" data-shact="addnote" onClick={(e) => props.on.act(card.id, 'addnote', e.target)} hidden={!may('note')}>
          <Icon class="mr-i" href="#mr-plus" />
          {' Add note'}
        </button>
      </div>
      {card.osm ? (
        <p class={kind.credit.class}>
          {kind.credit.before}
          <a class="link link-primary" href={card.osm} target="_blank" rel="noopener">
            {'OpenStreetMap contributors'}
          </a>
          {kind.credit.after}
        </p>
      ) : null}
      <p id="shErr" class="mr-err" role="alert" />
      {kind.locked && !card.can ? (
        <p class="rv-lock">
          <Icon class="mr-i" href="#mr-lock" />
          {kind.locked}
        </p>
      ) : null}
    </div>
  );
}
