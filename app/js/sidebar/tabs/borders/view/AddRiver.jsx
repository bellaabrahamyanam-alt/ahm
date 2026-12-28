// The add panel of Rivers: find a river by name, or draw freehand, or import. the buttons call river.commands.js.
import { SearchField } from '../../../view/SearchField.jsx';
import { pickFile, takeFile } from '../panel.commands.js';
import { Message } from './Message.jsx';
import { draw, find as search, leave, retry, show, unshow } from '../river.commands.js';
import { createSignal, flush, For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';

const [find, setFind] = createSignal({ status: '', found: [], shown: [], large: false, can: false });

export function showFind(next) {
  setFind(next);
  flush();
}

const Skeleton = () => (
  <div class="rv-skelr" aria-hidden="true">
    <i class="skeleton" />
    <div>
      <i class="skeleton" />
      <i class="skeleton" />
    </div>
  </div>
);

export function AddRiver() {
  const done = () => find().status === 'done';
  return (
    <>
      <div class="rv-banner rv-findbox">
        <h3>Add a river</h3>
        <p class="rv-hint" id="rvAddHint" hidden={!!find().status && !done()}>
          Search OpenStreetMap by name. A found river is shown in blue; draw the part you need to save it.
        </p>
        <form
          class="rv-find"
          id="rvFindForm"
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <SearchField id="shRvQ" placeholder="River name, e.g. Araks" label="River name" required />
          <button type="submit" class="btn btn-primary">
            Find
          </button>
        </form>
      </div>
      <div id="rvBusy" role="status" hidden={find().status !== 'busy'}>
        <p class="rv-stl">
          <span class="loading loading-spinner loading-xs text-primary" aria-hidden="true" />
          Searching OpenStreetMap…
        </p>
        <Skeleton />
        <Skeleton />
      </div>
      <div id="rvNothing" class="rv-nf" role="status" hidden={find().status !== 'none'}>
        <span class="rv-tile">
          <Icon class="mr-i" href="#mr-drop" />
        </span>
        <b>No river line found</b>
        <span>Try another spelling, or draw the river yourself.</span>
      </div>
      <div id="rvDown" class="rv-errb" role="alert" hidden={find().status !== 'down'}>
        <Icon class="mr-i" href="#bd-info" />
        <span>The search service did not answer.</span>
        <button type="button" class="rv-retry" data-rvact="retry" onClick={retry}>
          Try again
        </button>
      </div>
      <p id="rvLarge" class="rv-hint" hidden={!find().large}>
        This river is long: its line was simplified. Draw the part you need to keep it exact.
      </p>
      <div id="rvFoundSec" hidden={!done()}>
        <h4 class="rv-sec">
          <output id="rvFoundN">{`Found · ${find().found.length}`}</output>
        </h4>
        <ul id="shRvRes" class="rv-results">
          <For each={find().found}>
            {(r) => (
              <li data-i={r.id} title={r.title}>
                <span class="rv-tile">
                  <Icon class="mr-i" href="#mr-drop" />
                </span>
                <div class="rv-tx">
                  <b>{r.name}</b>
                  <span>{r.sub}</span>
                </div>
                <button
                  type="button"
                  class="ex-ib"
                  data-rvact="show"
                  onClick={() => show(r.id)}
                  title="Show this river"
                  aria-label="Show this river"
                  aria-pressed={r.on ? 'true' : 'false'}
                >
                  <Icon class="ex-i" href="#bd-eye" />
                </button>
              </li>
            )}
          </For>
        </ul>
      </div>
      <div id="rvOnSec" hidden={!find().shown.length}>
        <h4 class="rv-sec">
          <output id="rvOnN">{`On the map, not saved · ${find().shown.length}`}</output>
        </h4>
        <ul id="rvShown" class="rv-shownlist">
          <For each={find().shown}>
            {(r) => (
              <li data-i={r.id}>
                <span class="rv-tile rv-blue">
                  <Icon class="mr-i" href="#rv-line" />
                </span>
                <div class="rv-tx">
                  <b>{r.name}</b>
                </div>
                <span class="rv-tag">not saved</span>
                <button type="button" class="ex-ib" data-rvact="unshow" onClick={() => unshow(r.id)} title="Remove from the map" aria-label="Remove from the map">
                  <Icon class="ex-i" href="#mr-x" />
                </button>
              </li>
            )}
          </For>
        </ul>
      </div>
      <div id="rvPartSec" hidden={!find().can || !find().shown.length}>
        <button type="button" class="btn btn-primary rv-wide" data-rvact="drawpart" onClick={() => draw(true)}>
          <Icon class="mr-i" href="#rv-pen" />
          Draw the part you need
        </button>
        <p class="rv-hint">Click near the start and near the end. The line follows the river between the two points.</p>
      </div>
      <div id="rvOr" hidden={!find().can || find().status === 'busy'}>
        <h4 class="rv-sec">Or</h4>
        <div class="rv-two">
          <button type="button" class="btn btn-neutral" data-rvact="freehand" onClick={() => draw(false)}>
            <Icon class="mr-i" href="#rv-pen" />
            Draw freehand
          </button>
          <button type="button" class="btn btn-neutral" data-shadd="import" onClick={pickFile} title="Import a GeoJSON file">
            <Icon class="mr-i" href="#mr-upload" />
            Import file
          </button>
        </div>
        <input type="file" id="shFile" onChange={(e) => takeFile(e.target)} accept=".geojson,.json" hidden />
      </div>
      <p id="rvViewOnly" class="rv-lock" hidden={find().can}>
        <Icon class="mr-i" href="#mr-lock" />
        Rivers are only shown here. Log in to change rivers.
      </p>
      <Message class="rv-hint" role="status" />
      <div class="ahm-pin">
        <button type="button" class="btn btn-neutral" data-rvact="close" onClick={leave}>
          Close
        </button>
      </div>
    </>
  );
}
