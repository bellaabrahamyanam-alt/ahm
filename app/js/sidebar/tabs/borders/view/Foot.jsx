// The pinned footer under the list. shapes.js and rivers.js give the facts and still read the clicks on #tab-shapes.
import { createSignal, flush, Match, Switch } from 'solid-js';

const [foot, setFoot] = createSignal({ show: null });
const [picked, setPicked] = createSignal({ label: '', off: true, hidden: true });

export function showFoot(next) {
  setFoot(next);
  flush();
}
export function showPicked(next) {
  setPicked(next);
  flush();
}

export const Foot = () => (
  <Switch>
    <Match when={foot().show === 'add'}>
      <div class="ahm-pin">
        <button type="button" class="btn btn-primary" data-shadd="open">
          <svg class="mr-i" aria-hidden="true" hidden={!foot().plus}>
            <use href="#mr-plus" />
          </svg>{' '}
          {foot().label}
        </button>
      </div>
    </Match>
    <Match when={foot().show === 'selected'}>
      <div class="ahm-pin">
        <button
          type="button"
          class="btn btn-primary"
          data-rvact="addsel"
          data-can
          disabled={picked().off}
          hidden={picked().hidden}
        >
          <output>{picked().label}</output>
        </button>
        <button type="button" class="btn btn-neutral" data-rvact="selcancel">
          Cancel
        </button>
      </div>
    </Match>
    <Match when={foot().show === 'delete'}>
      <div class="ahm-pin ahm-cbar" role="alertdialog" aria-label="Delete this river?">
        <span>
          <b>Delete this river?</b> <span>{foot().body}</span>
        </span>
        <button type="button" class="btn btn-error ahm-cbar-ok" data-rvact="dodelete">
          Delete
        </button>
        <button type="button" class="ahm-cbar-lnk" data-rvact="keep">
          Cancel
        </button>
      </div>
    </Match>
  </Switch>
);
