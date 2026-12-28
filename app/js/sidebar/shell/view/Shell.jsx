// The shell (foundation v2, frames s050-s052, s099, s100): header buttons, tab strip, the rail of the closed panel, the phone Time button.
import { For } from 'solid-js';
import { openTime, pickRail, pickTab, toggle } from '../commands.js';
import { shell } from '../store.js';

const TABS = [
  {
    id: 'explore',
    name: 'Explore',
    icon: () => (
      <>
        <circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" />
      </>
    ),
  },
  {
    id: 'shapes',
    name: 'Borders',
    icon: () => (
      <>
        <rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 3" />
      </>
    ),
  },
  {
    id: 'routes',
    name: 'Routes',
    icon: () => (
      <>
        <circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h5.5a3.5 3.5 0 000-7h-3a3.5 3.5 0 010-7H16" />
      </>
    ),
  },
  {
    id: 'rivers',
    name: 'Rivers',
    icon: () => (
      <>
        <path d="M3 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      </>
    ),
  },
  {
    id: 'layers',
    name: 'Layers',
    icon: () => (
      <>
        <path d="M12 3l9 5-9 5-9-5z" /><path d="M3 12.5l9 5 9-5" /><path d="M3 17l9 5 9-5" />
      </>
    ),
  },
  {
    id: 'more',
    name: 'More',
    icon: () => (
      <>
        <circle cx="5" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="19" cy="12" r="1.3" />
      </>
    ),
  },
];

const Icon = (props) => (
  <svg
    viewBox="0 0 24 24"
    width={props.size ?? 20}
    height={props.size ?? 20}
    fill="none"
    stroke="currentColor"
    stroke-width={props.stroke ?? '1.6'}
    stroke-linecap="round"
    stroke-linejoin={props.join ?? 'round'}
    aria-hidden="true"
  >
    {props.children}
  </svg>
);
const Clock = () => (
  <Icon join="miter">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
);

export function Header() {
  const label = () => (shell().collapsed ? 'Show panel' : 'Hide panel');
  return (
    <>
      <button
        type="button"
        id="ahmLogo"
        class="btn btn-primary btn-square ahm-logo"
        aria-label={label()}
        aria-expanded={shell().collapsed ? 'false' : 'true'}
        onClick={toggle}
      >
        <Icon>
          <path d="M2.5 19L9 8l4 6.5 2.8-4L21.5 19z" />
        </Icon>
        <span class="ahm-logo-chev" aria-hidden="true">
          <Icon size="16" stroke="2">
            <path d="m9 6 6 6-6 6" />
          </Icon>
        </span>
      </button>
      <div class="ahm-brand ahm-grow">
        <h1>Armenian Highlands</h1>
        <p>Historical atlas</p>
      </div>
      <button type="button" id="collapse" class="ex-ib" title={label()} aria-label={label()} onClick={toggle}>
        <Icon size="16" stroke="2">
          <path d="m15 6-6 6 6 6" />
        </Icon>
      </button>
    </>
  );
}

export const Tabs = () => (
  <For each={TABS}>
    {(tab) => (
      <button
        type="button"
        role="tab"
        data-tab={tab.id}
        class={['tab ahm-tab', { 'tab-active': shell().tab === tab.id }]}
        aria-selected={shell().tab === tab.id ? 'true' : 'false'}
        onClick={() => pickTab(tab.id)}
      >
        <Icon>{tab.icon()}</Icon>
        <span>{tab.name}</span>
      </button>
    )}
  </For>
);

export const Rail = () => (
  <>
    <For each={TABS}>
      {(tab) => (
        <div class="tooltip tooltip-right" data-tip={tab.name + ': opens the panel on this tab'}>
          <button
            type="button"
            class={['ex-ib', { 'ahm-rail-on': shell().tab === tab.id }]}
            data-rail={tab.id}
            aria-label={tab.name}
            onClick={() => pickRail(tab.id)}
          >
            <Icon>{tab.icon()}</Icon>
          </button>
        </div>
      )}
    </For>
    <div class="tooltip tooltip-right ahm-rail-clock" data-tip="Period: opens the panel">
      <div class="indicator">
        <span id="railDot" class="indicator-item status status-primary" hidden={!shell().periodOn} />
        <button type="button" class="ex-ib" data-rail="clock" aria-label="Period" onClick={() => pickRail(null)}>
          <Clock />
        </button>
      </div>
    </div>
  </>
);

/** Phone, panel closed (s100): opens the sheet in Moment. */
export const TimeButton = () => (
  <button
    type="button"
    id="ahmTime"
    class="btn btn-primary btn-circle ahm-time"
    aria-label="Time"
    disabled={!shell().canTime}
    onClick={openTime}
  >
    <Clock />
  </button>
);
