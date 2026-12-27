// The Routes tab: the shared Tab with the route views as its slots.
import { For } from 'solid-js';
import { Tab } from '../../view/Tab.jsx';
import { routeKind } from './logic/kind.mjs';
import { form, view } from './store.js';
import { AddBar, DrawPanel } from './view/DrawPanel.jsx';
import { RouteForm } from './view/RouteForm.jsx';
import { RouteMain } from './view/RouteMain.jsx';

const SLOTS = {
  list: () => <RouteMain />,
  draw: () => <DrawPanel />,
  form: () => (
    <div id="rtFormView" class={['rt-view', 'bd-form']} onSubmit={(e) => e.preventDefault()}>
      <For each={form() ? [form()] : []}>{(model) => <RouteForm model={model} />}</For>
    </div>
  ),
};
// Routes has no card footer of its own: an open card keeps the Add button.
const FOOTERS = { add: () => <AddBar />, card: () => <AddBar /> };

export const RoutesTab = () => (
  <Tab state={view().state} kind={routeKind} data={{ canEdit: view().canEdit }} slots={SLOTS} footers={FOOTERS} />
);
