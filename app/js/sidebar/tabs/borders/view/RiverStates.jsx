// The loading, error, empty and no-match states of the Rivers list. river.screen.js reads the clicks on #rvSel.
import { createSignal, flush } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';

const [state, setState] = createSignal({}); // { loading, failed, empty, none }

export function showStates(next) {
  setState(next);
  flush();
}

export const RiverStates = () => (
  <>
    <div id="rvLoading" class="rv-loading" role="status" aria-label="Loading rivers" hidden={!state().loading}>
      <div class="skeleton" />
      <div class="skeleton" />
      <div class="skeleton" />
    </div>
    <div id="rvLoadErr" hidden={!state().failed}>
      <div class="rv-errb" role="alert">
        <Icon class="mr-i" href="#bd-info" />
        <span>Could not load rivers.</span>
        <button type="button" id="rvRetry" class="rv-retry">
          Try again
        </button>
      </div>
    </div>
    <div id="rvEmpty" class="rv-empty" hidden={!state().empty}>
      <span class="rv-bigico">
        <Icon class="mr-i" href="#mr-drop" />
      </span>
      <b>No rivers yet</b>
      <p>{'Find a river by name and save the part you need. It keeps its own dates, layers and notes.'}</p>
      <button type="button" class="link link-primary rv-emptysel" id="rvEmptySel">
        Select rivers on the map
      </button>
    </div>
    <div id="rvNone" class="rv-empty" hidden={!state().none}>
      <span class="rv-bigico">
        <Icon class="mr-i" href="#rv-search" />
      </span>
      <b>No rivers match.</b>
      <p>Try fewer filters.</p>
      <button type="button" class="btn btn-neutral rv-sm" id="rvReset">
        Reset filters
      </button>
    </div>
  </>
);
