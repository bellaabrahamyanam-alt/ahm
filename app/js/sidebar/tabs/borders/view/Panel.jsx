// The panel over the list of Borders and Rivers: the shared Tab, with the slots of each of the two.
import { createSignal, flush, Show } from 'solid-js';
import { ShapeDraw } from '../../../view/ShapeDraw.jsx';
import { Tab } from '../../../view/Tab.jsx';
import * as commands from '../panel.commands.js';
import { AddBorders } from './AddBorders.jsx';
import { AddRiver } from './AddRiver.jsx';
import { Message, riverMessage, showMessage, showRiverMessage } from './Message.jsx';
import { RiverGuide } from './RiverGuide.jsx';

const draw = (model) => <ShapeDraw on={commands} model={model} message={<Message class="mr-err" role="alert" />} riverMessage={riverMessage()} />;

/** What differs between the two, by the kind's group. `tool.part`: the drawing follows a river. */
const SLOTS = {
  border: (shown) => ({ adding: () => <AddBorders />, draw: () => draw(shown.model) }),
  river: (shown) => ({ adding: () => <AddRiver />, draw: () => (shown.part ? <RiverGuide /> : draw(shown.model)) }),
};

const [shown, setShown] = createSignal(null); // { state, kind, model, part }

/** A panel starts afresh each time it is shown: its messages and fields are empty. */
export function showPanel(next) {
  setShown(null);
  showMessage('', null);
  showRiverMessage(next.model?.message ?? '');
  setShown(next);
  flush();
}

export const Panel = () => (
  <Show when={shown()}>
    <Tab state={shown().state} kind={shown().kind} slots={SLOTS[shown().kind.group](shown())} />
  </Show>
);
