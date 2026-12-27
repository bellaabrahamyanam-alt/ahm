// The panel while a part of a river is drawn. river.screen.js gives the facts; shapes.js reads the clicks.
import { discard, finish, follow, undo } from '../panel.commands.js';
import { riverMessage } from './Message.jsx';
import { createSignal, flush, For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { riverGuide } from '../logic/guide.mjs';
import { restart } from '../river.commands.js';

const [guide, setGuide] = createSignal(
  riverGuide({ count: 0, follow: true, bad: false, snapped: '', river: '', msg: '', complete: false })
);

export function showGuide(facts) {
  setGuide(riverGuide(facts));
  flush();
}

export const RiverGuide = () => (
  <>
    <div class="rv-banner rv-small">
      <h3>Drawing a river part</h3>
      <p class="rv-hint">{guide().sub}</p>
    </div>
    <ol class="rv-steps">
      <For each={[0, 1]}>
        {(i) => (
          <li class={{ 'rv-done': guide().steps[i].done, 'rv-cur': guide().steps[i].current }} data-step={i + 1}>
            <span class="rv-n" aria-hidden="true">
              <Icon class="mr-i" href="#rv-check" />
            </span>
            <div>
              <b>{guide().steps[i].title}</b>
              <span class="rv-s">{guide().steps[i].text}</span>
            </div>
          </li>
        )}
      </For>
    </ol>
    <label class="rv-swr">
      <span>Follow the river between my points</span>
      <input type="checkbox" id="shRiverOn" onChange={(e) => follow(e.target.checked)} class="toggle toggle-primary mr-tg" checked={guide().follow} />
    </label>
    <div id="rvDrawErr" class="rv-errb" role="alert" hidden={!guide().error}>
      <Icon class="mr-i" href="#bd-info" />
      <span>The two points are not on the same river. Move the last point.</span>
    </div>
    <p id="shRiverMsg" class="ahm-sr" role="status">
      {riverMessage()}
    </p>
    <div class="rv-row">
      <button type="button" class="btn btn-neutral rv-sm" data-shadd="undo" onClick={undo} disabled={!guide().canUndo}>
        <Icon class="mr-i" href="#bd-undo" />
        Undo
      </button>
      <button type="button" class="btn btn-neutral rv-sm" data-rvact="restart" onClick={restart} disabled={!guide().canUndo}>
        Start again
      </button>
    </div>
    <div class="ahm-pin">
      <button type="button" class="btn btn-primary" id="shFinish" data-shadd="finish" onClick={finish} disabled={!guide().canFinish}>
        Finish
      </button>
      <button type="button" class="btn btn-neutral" data-shadd="canceldraw" onClick={discard}>
        Cancel
      </button>
    </div>
  </>
);
