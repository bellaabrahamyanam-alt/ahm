// The Routes tab: the shared shell with the route parts.
import { For } from 'solid-js';
import { EntityTab } from '../../view/EntityTab.jsx';
import { filterType, fitList, formClick, reset, retry, search } from './commands.js';
import { form, view } from './store.js';
import { DrawPanel } from './view/DrawPanel.jsx';
import { PathFinder } from './view/PathFinder.jsx';
import { RouteForm } from './view/RouteForm.jsx';
import { RouteList } from './view/RouteList.jsx';

const TEXTS = {
  intro: 'Historical routes: trade routes, marches, migrations, journeys and roads. One-way routes have arrows.',
  more: 'A route runs through places and free waypoints; routes that share a place chain into journeys. They can belong to layers and follow the period filter of Explore.',
  search: 'Search routes…',
  searchLabel: 'Search routes',
  fit: 'Zoom the map to the routes in the list',
  loading: 'Loading routes',
  none: 'No routes yet',
  noneHint:
    'Draw a route through places or along rivers. You can also find a path between two places once routes exist.',
  noMatch: 'No routes match.',
};

const ON = { type: filterType, search, fit: fitList, retry, reset, formClick };

export const RoutesTab = () => (
  <EntityTab
    prefix="rt"
    texts={TEXTS}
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
