// The Routes tab: the shared shell with the route parts.
import { For } from 'solid-js';
import { EntityTab } from '../../view/EntityTab.jsx';
import { filterType, fitList, formClick, reset, retry, search } from './commands.js';
import { routeKind } from './logic/kind.mjs';
import { form, view } from './store.js';
import { DrawPanel } from './view/DrawPanel.jsx';
import { PathFinder } from './view/PathFinder.jsx';
import { RouteForm } from './view/RouteForm.jsx';
import { RouteList } from './view/RouteList.jsx';

const ON = { type: filterType, search, fit: fitList, retry, reset, formClick };

export const RoutesTab = () => (
  <EntityTab
    prefix="rt"
    texts={routeKind.texts}
    state={view()}
    on={ON}
    finder={
      <div id="rtFinderHost">
        <PathFinder />
      </div>
    }
    list={<RouteList />}
    add={<DrawPanel />}
    form={<For each={form() ? [form()] : []}>{(model) => <RouteForm model={model} />}</For>}
  />
);
