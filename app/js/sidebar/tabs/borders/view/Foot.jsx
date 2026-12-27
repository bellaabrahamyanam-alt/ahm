// The pinned footer under the list. shapes.js and river.screen.js give the facts and still read most clicks on #tab-shapes.
import { open } from '../panel.commands.js';
import { createSignal, flush, Match, Switch } from 'solid-js';
import { addSelected, cancelSelect } from '../commands.js';
import { select } from '../store.js';
import { keep, remove } from '../river.commands.js';

const [foot, setFoot] = createSignal({ show: null });

export function showFoot(next) {
  setFoot(next);
  flush();
}

export const Foot = () => (
  <Switch>
    <Match when={foot().show === 'add'}>
      <div class="ahm-pin">
        <button type="button" class="btn btn-primary" data-shadd="open" onClick={open}>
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
          disabled={select().add.off}
          hidden={select().add.hidden}
          onClick={addSelected}
        >
          <output>{select().add.label}</output>
        </button>
        <button type="button" class="btn btn-neutral" data-rvact="selcancel" onClick={cancelSelect}>
          Cancel
        </button>
      </div>
    </Match>
    <Match when={foot().show === 'delete'}>
      <div class="ahm-pin ahm-cbar" role="alertdialog" aria-label="Delete this river?">
        <span>
          <b>Delete this river?</b> <span>{foot().body}</span>
        </span>
        <button type="button" class="btn btn-error ahm-cbar-ok" data-rvact="dodelete" onClick={remove}>
          Delete
        </button>
        <button type="button" class="ahm-cbar-lnk" data-rvact="keep" onClick={keep}>
          Cancel
        </button>
      </div>
    </Match>
  </Switch>
);
