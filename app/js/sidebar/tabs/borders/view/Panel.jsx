// The one panel over the list of Borders and Rivers: the state picks what is in it (logic/panel.mjs).
import { createSignal, flush, Match, Switch } from 'solid-js';
import { ShapeDraw } from '../../../view/ShapeDraw.jsx';
import * as commands from '../panel.commands.js';
import { AddBorders } from './AddBorders.jsx';
import { AddRiver } from './AddRiver.jsx';
import { Message, showMessage } from './Message.jsx';
import { RiverGuide } from './RiverGuide.jsx';

const [shown, setShown] = createSignal(null); // { name, model }

/** A panel starts afresh each time it is shown: its messages and fields are empty. */
export function showPanel(name, model) {
  setShown(null);
  showMessage('', null);
  setShown({ name, model });
  flush();
}

export const Panel = () => (
  <Switch>
    <Match when={shown()?.name === 'addBorder'}>
      <AddBorders />
    </Match>
    <Match when={shown()?.name === 'addRiver'}>
      <AddRiver />
    </Match>
    <Match when={shown()?.name === 'draw'}>
      <ShapeDraw on={commands} model={shown().model} message={<Message class="mr-err" role="alert" />} />
    </Match>
    <Match when={shown()?.name === 'guide'}>
      <RiverGuide />
    </Match>
  </Switch>
);
