// The top of Explore: the search, the active filters, the Filters panel and the count line with sort and fit.
import { createMemo, For } from 'solid-js';
import { DateField } from '../../../view/DateField.jsx';
import { Icon } from '../../../view/Icon.jsx';
import { LangFilter } from './LangFilter.jsx';
import { SearchField } from '../../../view/SearchField.jsx';
import { clearChip, cycleSort, fitResults, pickLang, queryInput, queryKey, setPeriodFormat, toggleIn, togglePanel, update } from '../commands.js';
import { headView, panelView } from '../model.js';
import { listed, panelOpen, period, sort, version } from '../store.js';

function Chip(props) {
  return (
    <button type="button" class={['ex-chip', { on: props.chip.on }]} aria-pressed={String(!!props.chip.on)} title={props.title} onClick={() => toggleIn(props.set, props.chip.id)} {...props.data}>
      <span class="ex-tm" data-mark hidden={!props.chip.icon}>
        {props.chip.icon ? <img class="ti" alt="" src={props.chip.icon} /> : null}
      </span>
      <span data-bind="label">{props.chip.label}</span>
      <small data-bind="count">{props.chip.count}</small>
    </button>
  );
}

function PeriodRow(props) {
  let host;
  const end = () => period()[props.which];
  // one format for both ends; the change event tells the lists and the footer
  const pickFormat = (fmt) => {
    setPeriodFormat(fmt);
    host.dispatchEvent(new Event('change', { bubbles: true }));
  };
  return (
    <div class={['ex-pr', 'ex-pr-' + props.which]}>
      <Icon class="ex-i" href={'#ex-' + props.which} />
      <div id={props.id} ref={(el) => (host = el)} onInput={() => update()} onChange={() => update()}>
        <For each={[end()]}>{(e) => <DateField date={e.date} fmt={period().fmt} onFmt={pickFormat} modes={['exact']} blank />}</For>
      </div>
    </div>
  );
}

function Panel(props) {
  const panel = createMemo(() => (version(), panelView(listed())));
  // by value: the same languages and counts do not measure the chips again
  const langKey = createMemo(() => JSON.stringify(panel().langs));
  const langs = createMemo(() => JSON.parse(langKey()));
  return (
    <div id="fpanel" class="ex-fpanel" hidden={!props.open}>
      <div class="ex-sec">Type</div>
      <div id="typeChips" class="ex-chips">
        <For each={panel().types}>{(c) => <Chip chip={c} set="types" data={{ 'data-t': c.id }} />}</For>
      </div>
      <div class="ex-sec">Certainty</div>
      <div id="certChips" class="ex-chips">
        <For each={panel().certainty}>{(c) => <Chip chip={c} set="certainty" data={{ 'data-cert': c.id }} />}</For>
      </div>
      <div class="ex-sec">Language</div>
      <div id="langFilter">
        <LangFilter items={langs()} chosen={panel().lang} onPick={pickLang} />
      </div>
      <select id="lang" hidden aria-label="Language" onInput={() => update()}>
        <option value="">All languages</option>
        {/* keyed by code: the chosen option must stay the same node */}
        <For each={panel().languages} keyed={(l) => l.code}>
          {(l) => <option value={l().code}>{l().name}</option>}
        </For>
      </select>
      <div class="ex-per">
        <div class="ex-sec ex-persec">Period</div>
        <PeriodRow which="from" id="fFrom" />
        <PeriodRow which="to" id="fTo" />
        <p class="ex-hint" title="Places with no known dates are hidden while a period is set.">
          Empty field = no limit.
        </p>
      </div>
      <div class="ex-sec" id="srcLabel" hidden={!panel().sources.length}>
        Source
      </div>
      <div id="srcChips" class="ex-chips" hidden={!panel().sources.length}>
        <For each={panel().sources}>{(c) => <Chip chip={c} set="sources" title={c.title} data={{ 'data-src': c.id }} />}</For>
      </div>
    </div>
  );
}

export function Head() {
  const head = createMemo(() => (version(), headView(listed(), sort())));
  return (
    <>
      <div class="ex-srow" onInput={(e) => e.target.id === 'q' && queryInput()} onKeyDown={(e) => e.target.id === 'q' && queryKey(e.key)}>
        <SearchField id="q" placeholder="Search places, names, notes…" />
        <button type="button" id="fbtn" class={['ex-ib ex-fbtn', { on: head().badge > 0 }]} aria-expanded={String(panelOpen())} aria-controls="fpanel" title="Filters" aria-label="Filters" onClick={togglePanel}>
          <Icon class="ex-i" href="#ex-filter" />
          <span id="fcount" class="ex-badge" hidden={!head().badge}>
            {head().badge || ''}
          </span>
        </button>
      </div>
      <div id="activeBar" class="ex-chips ex-actbar" hidden={!head().bar} onClick={(e) => clearChip(e.target.closest('[data-clear]')?.dataset.clear)}>
        <span id="fActive">
          <For each={head().chips}>
            {([key, label]) => (
              <span class="ex-chip ex-act">
                <span data-bind="label">{label}</span>
                <button type="button" class="ex-x" data-clear={key} title="Remove this filter" aria-label="Remove this filter">
                  <Icon class="ex-i ex-s" href="#ex-x" />
                </button>
              </span>
            )}
          </For>
        </span>
        <span id="lyActive" />
        <button type="button" class="ex-chip ex-clear" data-clear="all">
          Clear all
        </button>
      </div>
      <Panel open={panelOpen()} />
      <div class="ex-rbar">
        <span class="ex-cnt" id="count">
          <b>{head().count?.n}</b>
          {head().count?.rest}
        </span>
        <button type="button" id="sortBtn" class="ex-ib ex-sm" title={head().sortTitle} aria-label="Sort" onClick={cycleSort}>
          <Icon class="ex-i" href="#ex-sort" />
        </button>
        <button type="button" id="fit" class="ex-ib ex-sm" title="Zoom the map to the results" aria-label="Zoom the map to the results" onClick={fitResults}>
          <Icon class="ex-i" href="#ex-fit" />
        </button>
        <select id="sort" hidden aria-label="Sort">
          <option value="name" selected={sort() === 'name'}>
            A–Z
          </option>
          <option value="date" selected={sort() === 'date'}>
            By date
          </option>
        </select>
      </div>
    </>
  );
}
