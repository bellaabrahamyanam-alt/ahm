// The panel while a line is drawn, and the pinned buttons.
import { cancelDraw, finishDraw, setRoads, startDraw, undo } from '../commands.js';
import { panel } from '../store.js';
import { Icon } from '../../../view/Icon.jsx';

const TITLES = { new: 'Drawing the route', edit: 'Editing the path', version: 'New version: move the points' };
const FINISH = { new: 'Finish', edit: 'Save path', version: 'Next: dates' };
const STEPS = [
  ['Click', 'a place to make it a stop (green), or anywhere else for a free point.'],
  [
    'Drag',
    'a point to move it; drop it on a place to make it a stop. Drag the small handle in a segment to insert a point.',
  ],
  ['Right-click', 'a point to remove it. Backspace undoes.'],
  ['Enter', 'or a double click finishes. Esc cancels.'],
];

const Alert = (props) => (
  <div class="alert alert-error alert-soft rt-alert" role="alert" id={props.id} hidden={!props.on}>
    <Icon class="mr-i" href="#mr-alert" />
    <span>{props.text}</span>
  </div>
);

export function DrawPanel() {
  return (
    <>
      <div id="rtDrawView" class="rt-view" hidden={!panel().view}>
        <div class="rt-banner">
          <h3 id="rtDrawTitle">{TITLES[panel().mode]}</h3>
          <p class="mr-hint" id="rtDrawSub" hidden={panel().mode !== 'version'}>
            {
              'The path you started from is not changed. Move the points to the path for the other time, then press Next to give its dates.'
            }
          </p>
        </div>
        <div class="rt-live">
          <output id="rtDrawInfo" aria-live="polite">
            {panel().info}
          </output>
        </div>
        <label class="rt-check">
          <input type="checkbox" id="rtRoads" class="checkbox checkbox-primary checkbox-sm" checked={panel().roads}
            onChange={(e) => setRoads(e.target.checked)}
          />
          <span>Follow modern roads between the points I click</span>
        </label>
        <div class="rt-steps">
          {STEPS.map(([key, text]) => (
            <p>
              <kbd>{key}</kbd>
              <span>{text}</span>
            </p>
          ))}
        </div>
        <Alert id="rtNeed" on={panel().need} text="A route needs a start and at least one more point." />
        <Alert id="rtNoRoad" on={panel().noRoad} text="No road between these two points: a straight line was used." />
        <div>
          <button type="button" class="btn btn-neutral rt-sm" data-rtadd="undo" onClick={() => undo()}>
            <Icon class="mr-i" href="#rt-undo" />
            Undo
          </button>
        </div>
      </div>
      <div class="ahm-pin" id="rtPinAdd" hidden={!panel().add}>
        <button type="button" class="btn btn-primary" data-rtadd="new" onClick={() => startDraw({ mode: 'new' })}>
          <Icon class="mr-i" href="#mr-plus" />
          Add route
        </button>
      </div>
      <div class="ahm-pin" id="rtPinDraw" hidden={!panel().view}>
        <button type="button" class="btn btn-primary" id="rtFinish" data-rtadd="finish" onClick={() => finishDraw()} disabled={panel().short}>
          {FINISH[panel().mode]}
        </button>
        <button type="button" class="btn btn-neutral" data-rtadd="canceldraw" onClick={() => cancelDraw()}>
          Cancel
        </button>
      </div>
    </>
  );
}
