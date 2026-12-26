// Entry of app/dist/ui.js (tools/build.js): composes and mounts the Solid views. It runs after app.min.js.
import { render } from '@solidjs/web';
import { Sidebar } from './sidebar/index.jsx';
import { ShapeRows, showRows } from './sidebar/view/ShapeRows.jsx';
import { bridgeBorders } from './sidebar/tabs/borders/bridge.js';
import { SearchResults } from './sidebar/tabs/borders/view/SearchResults.jsx';
import { bridge } from './sidebar/tabs/routes/bridge.js';
import { RoutesTab } from './sidebar/tabs/routes/index.jsx';

render(() => <Sidebar />, document.body.appendChild(document.createElement('div')));
bridge((section) => render(() => <RoutesTab />, section));
bridgeBorders(
  (box) => render(() => <SearchResults />, box),
  (host) => render(() => <ShapeRows />, host),
  showRows
);
