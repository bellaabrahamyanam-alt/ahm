// Name cards (Solid fields.nameList). The period row is still read and written by fields._periodToggle; fields.readNames reads the cards.
import { createSignal, flush, For } from 'solid-js';
import { TypePills } from './TypePills.jsx';

const Clock = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

/** One card. readNames finds on it the language (`_pills`) and the period (`_period`). */
function NameRow(props) {
  const name = props.name;
  const from = name.date_from || null,
    to = name.date_to || null;
  let card, pills;
  const attach = (el) => {
    card = el;
    el._period = { from, to };
    Object.defineProperty(el, '_pills', { get: () => pills });
  };
  const items = props.langs.map((l) => ({ code: l.code, name: l.name, label: l.code }));
  if (name.lang && !items.some((i) => i.code === name.lang)) items.push({ code: name.lang, name: name.lang, label: name.lang });
  return (
    <div class="ahm-name card bg-base-200 border border-base-300" ref={attach}>
      <div class="card-body ahm-card-body">
        <div data-lang>
          <TypePills items={items} value={name.lang} onRoot={(el) => (pills = el)} onPick={(code) => (name.lang = code)} />
        </div>
        <div class="ahm-row">
          <input type="text" class="input input-sm ahm-grow" data-value="name" placeholder="name" aria-label="Name" value={name.name || ''} />
          <button
            type="button"
            class="ex-ib"
            data-act="up"
            title="Move up: the first name of a language is the one shown on the map"
            aria-label="Move up"
            onClick={() => props.onUp()}
          >
            ↑
          </button>
          <button type="button" class="ex-ib" data-act="del" title="Remove this name" aria-label="Remove this name" onClick={() => props.onDelete()}>
            ✕
          </button>
        </div>
        <div class="ahm-period" data-period>
          <div class="ahm-row">
            <Clock />
            <span class="ahm-grow">
              Period: <b data-bind="period">{from || to ? spanText(from, to) : 'unknown'}</b>
            </span>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              data-act="period"
              data-bind="periodBtn"
              onClick={() => fields._periodToggle(card)}
            >
              {from || to ? 'Edit' : 'Set'}
            </button>
          </div>
          <div class="ahm-period-body" data-period-body hidden />
        </div>
      </div>
    </div>
  );
}

/** props: langs [{ code, name }], names [{ lang, name, date_from, date_to }], api(object with add(lang)), id, class, attrs. */
export function NameList(props) {
  const [rows, setRows] = createSignal(props.names.map((n) => ({ ...n })));
  const change = (next) => {
    setRows(next);
    flush();
  };
  // a new card starts with the language of the last one
  props.api?.({
    add: (lang) => change([...rows(), { lang: lang || rows().at(-1)?.lang || props.langs[0]?.code || 'en', name: '' }]),
  });
  const up = (row) => {
    const next = rows().slice(),
      i = next.indexOf(row);
    if (i > 0) next.splice(i - 1, 2, next[i], next[i - 1]);
    change(next);
  };
  return (
    <div class={props.class || 'rt-namelist'} id={props.id} {...(props.attrs || {})}>
      <For each={rows()}>
        {(row) => <NameRow name={row} langs={props.langs} onUp={() => up(row)} onDelete={() => change(rows().filter((r) => r !== row))} />}
      </For>
    </div>
  );
}
