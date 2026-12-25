// Entry of app/dist/ui.js (tools/build.js): composes and mounts the Solid views. It runs after app.min.js.
import { render } from '@solidjs/web';
import { Sidebar } from './sidebar/index.jsx';
import { bridge } from './sidebar/tabs/routes/bridge.js';
import { DrawPanel } from './sidebar/tabs/routes/view/DrawPanel.jsx';
import { PathFinder } from './sidebar/tabs/routes/view/PathFinder.jsx';
import { RouteList } from './sidebar/tabs/routes/view/RouteList.jsx';

render(() => <Sidebar />, document.body.appendChild(document.createElement('div')));
bridge(
  (host) => render(() => <PathFinder />, host),
  (host) => render(() => <RouteList />, host),
  (host) => render(() => <DrawPanel />, host)
);
