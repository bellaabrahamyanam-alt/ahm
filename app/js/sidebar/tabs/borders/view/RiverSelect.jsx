// "Select rivers" (s101) on the Rivers tab: the tool button and its fold. It renders into #rvSel.
import { For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import * as cmd from '../commands.js';
import { select } from '../store.js';

const ICON_BUTTON = 'ex-ib';

const Head = () => (
  <div class="rv-selhead">
    <output id="rvCount">{select().count}</output>
    <button
      type="button"
      class={ICON_BUTTON}
      id="rvOnly"
      aria-pressed={String(select().only)}
      title={select().only ? 'Show all rivers' : 'Show only these'}
      aria-label={select().only ? 'Show all rivers' : 'Show only these'}
      disabled={!select().any}
      onClick={cmd.toggleOnly}
    >
      <Icon class="ex-i" href="#bd-eye" />
    </button>
    <button
      type="button"
      class={ICON_BUTTON}
      id="rvZoom"
      title="Zoom to the selection"
      aria-label="Zoom to the selection"
      disabled={!select().any}
      onClick={cmd.zoom}
    >
      <Icon class="ex-i" href="#mr-fit" />
    </button>
    <button
      type="button"
      class={ICON_BUTTON}
      id="rvClear"
      title="Clear"
      aria-label="Clear"
      disabled={!select().any}
      onClick={cmd.clear}
    >
      <Icon class="ex-i" href="#mr-x" />
    </button>
  </div>
);

const Selected = () => (
  <ul
    id="rvSelList"
    class="rv-list"
    onClick={(e) => {
      const row = e.target.closest('li[data-sid]');
      if (row) e.target.closest('[data-rvdel]') ? cmd.drop(row.dataset.sid) : cmd.openRow(row.dataset.sid);
    }}
  >
    <For each={select().rows} keyed={(r) => r.id}>
      {(row) => (
        <li data-sid={row().id} class={{ 'rv-click': !row().base }}>
          <span class="rv-tile rv-blue">
            <Icon class="mr-i" href="#rv-line" />
          </span>
          <div class="rv-tx">
            <b title={row().name}>{row().name}</b>
            <span>River · line</span>
          </div>
          <span class="rv-tag" data-base hidden={!row().base}>
            base map
          </span>
          <button
            type="button"
            class={ICON_BUTTON}
            data-rvdel={row().id}
            title="Remove from the selection"
            aria-label="Remove from the selection"
          >
            <Icon class="ex-i" href="#mr-x" />
          </button>
        </li>
      )}
    </For>
  </ul>
);

export function RiverSelect() {
  let areaInput;
  return (
    <>
      <button
        type="button"
        id="rvTool"
        class={ICON_BUTTON}
        title="Select rivers on the map"
        aria-label="Select rivers on the map"
        aria-pressed={String(select().open)}
        aria-controls="rvCard"
        onClick={() => cmd.toggleSelect()}
      >
        <Icon class="ex-i" href="#rv-rect" />
      </button>
      <details
        id="rvCard"
        class="rv-card"
        name="rv-fold"
        hidden={!select().open}
        open={select().open}
        onToggle={(e) => e.currentTarget.open || cmd.folded()}
      >
        <summary class="rv-head">
          <span>Select rivers</span>
          <Icon class="mr-i rv-chev" href="#mr-chev" />
        </summary>
        <div class="rv-body">
          <div class="join rv-seg" role="group" aria-label="How to select">
            <button
              type="button"
              id="rvBox"
              class="btn join-item"
              aria-pressed={String(select().rect)}
              onClick={cmd.boxTool}
            >
              <Icon class="mr-i" href="#rv-rect" />
              Rectangle
            </button>
            <button
              type="button"
              id="rvByArea"
              class="btn join-item"
              aria-pressed={String(!select().rect)}
              onClick={() => {
                cmd.byArea();
                areaInput.focus();
              }}
            >
              <Icon class="mr-i" href="#rv-pin" />
              Area name
            </button>
          </div>
          <div id="rvRectPane" hidden={!select().rect}>
            <p class="rv-hint" id="rvRectHint">
              {select().hint}
            </p>
          </div>
          <input
            ref={(el) => (areaInput = el)}
            type="text"
            id="rvArea"
            class="input rv-field"
            placeholder="Select by area: type a name (Lori, Syunik …)"
            aria-label="Area name"
            autocomplete="off"
            hidden={select().rect}
            onInput={(e) => cmd.typeArea(e.target.value)}
          />
          <div id="rvAreaRes" class="rv-chips" hidden={select().rect}>
            <For each={select().areas} keyed={(a) => a.id}>
              {(area) => (
                <button
                  type="button"
                  class={['btn rv-chip', { 'btn-primary': area().on }]}
                  data-area={area().id}
                  aria-pressed={String(area().on)}
                  onClick={() => cmd.chooseArea(area().id)}
                >
                  <span>{area().name}</span>
                  <small>{area().kind}</small>
                </button>
              )}
            </For>
          </div>
          <label class="rv-inside" id="rvInsideRow" hidden={!select().rect && !select().inside}>
            <input
              type="checkbox"
              id="rvInside"
              class="checkbox checkbox-primary checkbox-sm"
              onChange={(e) => cmd.setInside(e.target.checked)}
            />
            <span>Only rivers fully inside</span>
          </label>
          <p id="rvMsg" class="rv-hint" role="status">
            {select().message}
          </p>
          <Head />
          <Selected />
          <button type="button" id="rvMore" class="rv-moreln" hidden={!select().more} onClick={cmd.toggleAll}>
            {select().more}
          </button>
        </div>
      </details>
    </>
  );
}
