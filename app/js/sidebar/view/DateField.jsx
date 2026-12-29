// A date with its certainty and format (Solid fields.date, the same markup, so fields.dateRead reads it).
import { createSignal, flush, For } from 'solid-js';

const MODES = ['none', 'exact', 'approx', 'range'];
let count = 0; // names of the radio groups

/** The inputs of one end of the date, filled from a timestamp; the person's typing is kept in this object. */
function group(fmt, ts, label) {
  const f = ts === null || ts === undefined ? {} : dateFromTs(fmt, ts);
  return { label, d: f.d ?? '', y: f.y ?? '', n: f.n ?? '', m: f.m ?? '', mname: String(f.m ?? 1), era: f.era || 'CE' };
}
const groupsOf = (mode, fmt, ts, tsTo) =>
  mode === 'none' ? [] : mode === 'range' ? [group(fmt, ts, 'From'), group(fmt, tsTo, 'To')] : [group(fmt, ts, '')];

/** The same reading as fields.dateRead: a field the format does not show counts as not typed. */
function read(mode, fmt, groups) {
  if (mode === 'none') return null;
  const F = dateFormat(fmt),
    month = F.fields.includes('m');
  const ts = (g) => {
    const of = (key, shown) => (shown ? g[key] : undefined);
    try {
      return dateToTs(fmt, {
        era: g.era,
        y: of('y', F.fields.includes('y')),
        m: of('m', month && !F.monthName) ?? of('mname', month && !!F.monthName),
        d: of('d', F.fields.includes('d')),
        n: of('n', F.fields.includes('n')),
      });
    } catch (e) {
      throw Error(`Date: ${e.message}`);
    }
  };
  return dateClean({ fmt, mode, ts: ts(groups[0]), ts_to: mode === 'range' ? ts(groups[1]) : null }, 'Date');
}

/** props: date (null, or { fmt, ts, mode, ts_to }). */
export function DateField(props) {
  const id = ++count,
    start = props.date;
  const [now, setNow] = createSignal({
    mode: start ? start.mode : 'none',
    fmt: start ? start.fmt : 'y',
    groups: groupsOf(start ? start.mode : 'none', start ? start.fmt : 'y', start && start.ts, start && start.ts_to),
  });
  const [typed, setTyped] = createSignal(0);
  let menu;

  const preview = () => {
    typed();
    try {
      const date = read(now().mode, now().fmt, now().groups);
      return { text: date ? dateText(date) : '', bad: false };
    } catch (e) {
      return { text: e.message, bad: true };
    }
  };
  // a new mode or format keeps what was typed, when it can be read
  const rebuild = (mode, fmt) => {
    let keep = null;
    try {
      keep = read(now().mode, now().fmt, now().groups);
    } catch (e) {
      keep = null;
    }
    setNow({ mode, fmt, groups: groupsOf(mode, fmt, keep && keep.ts, keep && keep.mode === 'range' ? keep.ts_to : null) });
    flush();
  };
  const type = (g, key, value) => {
    g[key] = value;
    setTyped((n) => n + 1);
    flush();
  };

  const Group = (p) => {
    const g = p.group,
      F = dateFormat(p.fmt),
      era = 'era' + ++count;
    const has = (key) => F.fields.includes(key);
    const number = (key, attrs) => (
      <input
        type="number"
        class="input input-sm"
        data-f={key}
        step="1"
        min="1"
        {...attrs}
        value={g[key]}
        onInput={(e) => type(g, key, e.target.value)}
        onChange={(e) => type(g, key, e.target.value)}
      />
    );
    return (
      <div class="ahm-date-g">
        <span class="ahm-hint" data-bind="label" hidden={!g.label}>
          {g.label}
        </span>
        <div class="ahm-row">
          {number('d', { placeholder: 'DD', max: '31', 'aria-label': 'DD', hidden: !has('d') })}
          <select
            class="select select-sm"
            data-f="mname"
            aria-label="Month"
            hidden={!(has('m') && F.monthName)}
            onChange={(e) => type(g, 'mname', e.target.value)}
          >
            {MONTHS.map((name, i) => (
              <option value={String(i + 1)} selected={g.mname === String(i + 1)}>
                {name}
              </option>
            ))}
          </select>
          {number('m', { placeholder: 'MM', max: '12', 'aria-label': 'MM', hidden: !(has('m') && !F.monthName) })}
          {number('y', { placeholder: 'YYYY', max: '99999', 'aria-label': 'YYYY', hidden: !has('y') })}
          {number('n', { 'aria-label': 'Number', hidden: !has('n'), ...(has('n') ? { max: p.fmt === 'c' ? '1000' : '100' } : {}) })}
          <span data-bind="word">{F.word || ''}</span>
          <div class="join ahm-seg" role="group" aria-label="Era">
            {['CE', 'BCE'].map((which) => (
              <input
                type="radio"
                class="btn btn-sm join-item"
                data-era={which}
                aria-label={which}
                name={era}
                checked={g.era === which}
                onChange={() => type(g, 'era', which)}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div class="ahm-date" data-mode={now().mode} data-fmt={now().fmt}>
      <div class="join ahm-seg ahm-modes" role="group" aria-label="How sure is the date" data-modes>
        {MODES.map((mode) => (
          <input
            type="radio"
            class="btn btn-sm join-item"
            name={'dm' + id}
            value={mode}
            aria-label={DF_MODES[mode]}
            checked={now().mode === mode}
            onChange={() => rebuild(mode, now().fmt)}
          />
        ))}
      </div>
      <details class="dropdown ahm-dd ahm-fmt" ref={(el) => (menu = el)}>
        <summary class="btn btn-sm btn-outline">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <rect x="4" y="5" width="16" height="15" rx="2" />
            <path d="M4 10h16M9 3v4M15 3v4" />
          </svg>
          <span data-bind="fmt">{dateFormat(now().fmt).label}</span>
          <span aria-hidden="true">⌄</span>
        </summary>
        <ul class="dropdown-content menu bg-base-200 rounded-box ahm-menu" data-menu>
          {DF_FORMAT_GROUPS.map(([title, ids]) => (
            <>
              <li class="menu-title" data-bind="title">
                {title}
              </li>
              {ids.map((fmt) => (
                <li>
                  <button
                    type="button"
                    data-fmt={fmt}
                    class={{ 'menu-active': now().fmt === fmt }}
                    onClick={() => {
                      menu.open = false;
                      rebuild(now().mode, fmt);
                    }}
                  >
                    <b data-bind="label">{dateFormat(fmt).label}</b>
                    <small data-bind="example">{dateFormat(fmt).example}</small>
                  </button>
                </li>
              ))}
            </>
          ))}
        </ul>
      </details>
      <div class="ahm-date-body" data-body>
        <For each={[now()]}>{(state) => state.groups.map((g) => <Group group={g} fmt={state.fmt} />)}</For>
      </div>
      <p class={['ahm-hint', { 'text-error': preview().bad }]} aria-live="polite" data-bind="preview">
        {preview().text}
      </p>
    </div>
  );
}
