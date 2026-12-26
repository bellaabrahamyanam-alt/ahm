// The drawing panel of Borders and Rivers. What the tool says about its points is state: showStatus().
import { createSignal, flush } from 'solid-js';
import { Icon } from './Icon.jsx';

const [status, setStatus] = createSignal({ points: '', error: '', done: false });

export function showStatus(next) {
  setStatus(next);
  flush();
}

const Key = (props) => <kbd class="kbd">{props.name}</kbd>;

export function ShapeDraw(props) {
  const m = () => props.model; // read in JSX, so the panel follows a new model
  return (
    <>
      <div class="bd-headcard">
        <h3>{m().title}</h3>
        <p class="mr-hint">
          <output id="bdPts">{status().points}</output>
        </p>
        <p class="mr-hint" data-bind="vnote" hidden={!m().vnote}>
          {m().vnote}
        </p>
      </div>
      <p class="bd-keys">
        <Key name="Click" /> the map to add points.
        <br />
        <Key name="Drag" /> a point to move it.
        <br />
        <Key name="Right-click" /> a point to remove it. Backspace undoes.
        <br />
        <Key name="Enter" /> or a double click finishes. Esc cancels.
      </p>
      <div data-river hidden={!m().river}>
        <label class="mr-row">
          <input type="checkbox" id="shRiverOn" onChange={(e) => props.on.follow(e.target.checked)} class="checkbox checkbox-sm checkbox-primary" checked={m().follow} />
          <span>Follow a river between the points I click</span>
        </label>
        <div class="mr-row" data-riverq hidden={!m().follow}>
          <input type="text" id="shRiverQ" onKeyDown={props.on.onEnter(props.on.searchRiver)} class="input mr-grow" placeholder="River name, e.g. Araks" value={m().query} />
          <button type="button" class="btn btn-sm btn-neutral" data-shadd="riverfind" onClick={props.on.searchRiver}>
            Find
          </button>
        </div>
        <p class="mr-hint" id="shRiverMsg">
          {props.riverMessage}
        </p>
      </div>
      <div id="shDrawErr" class="alert alert-error alert-soft bd-alert" role="alert" hidden={!status().error}>
        <Icon class="mr-i" href="#mr-alert" />
        <span data-bind="err">{status().error}</span>
      </div>
      <div>
        <button type="button" class="btn btn-neutral btn-sm" data-shadd="undo" onClick={props.on.undo}>
          <Icon class="mr-i" href="#bd-undo" /> Undo
        </button>
      </div>
      {props.message}
      <div class="ahm-pin">
        <div class="mr-bar2">
          <button type="button" class="btn btn-primary" id="shFinish" data-shadd="finish" onClick={props.on.finish} disabled={!status().done}>
            {m().finish}
          </button>
          <button type="button" class="btn btn-neutral" data-shadd="canceldraw" onClick={props.on.discard}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}
