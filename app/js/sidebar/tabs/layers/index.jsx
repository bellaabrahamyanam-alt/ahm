// The Layers tab: the shared Tab with the layer views as its slots.
import { createMemo, For } from 'solid-js';
import { Tab } from '../../view/Tab.jsx';
import { legacy } from './legacy.js';
import { layerKind } from './logic/kind.mjs';
import { form, state, version } from './store.js';
import { LayerForm } from './view/LayerForm.jsx';
import { AddBar, LayerList } from './view/LayerList.jsx';
import { PickBar, PickView } from './view/PickView.jsx';

const SLOTS = {
  list: () => <LayerList />,
  draw: () => <PickView />,
  form: () => (
    <div id="ly-form-view" class="ly-view">
      <For each={form() ? [form()] : []}>{(model) => <LayerForm model={model} />}</For>
    </div>
  ),
};
// An open card keeps the Add button.
const FOOTERS = { add: () => <AddBar />, card: () => <AddBar />, draw: () => <PickBar /> };

export function LayersTab() {
  const data = createMemo(() => (version(), { canEdit: legacy.canEdit() }));
  return <Tab state={state()} kind={layerKind} data={data()} slots={SLOTS} footers={FOOTERS} />;
}
