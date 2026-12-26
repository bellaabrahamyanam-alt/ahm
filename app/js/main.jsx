// Entry of app/dist/ui.js (tools/build.js): composes and mounts the Solid views. It runs after app.min.js.
import { render } from '@solidjs/web';
import { flush } from 'solid-js';
import { Sidebar } from './sidebar/index.jsx';
import { Chips, Count, showHead } from './sidebar/view/ListHead.jsx';
import { Intro, showIntro } from './sidebar/view/Intro.jsx';
import { ShapeRows, showRows } from './sidebar/view/ShapeRows.jsx';
import { ShapeDraw } from './sidebar/view/ShapeDraw.jsx';
import { ShapeBanner, ShapeFields } from './sidebar/view/ShapeForm.jsx';
import { bridgeBorders } from './sidebar/tabs/borders/bridge.js';
import { AddBorders } from './sidebar/tabs/borders/view/AddBorders.jsx';
import { bridge } from './sidebar/tabs/routes/bridge.js';
import { RoutesTab } from './sidebar/tabs/routes/index.jsx';

/** Renders a panel that shapes.js places itself; the one before it is disposed. */
let dropPanel = null;
function addPanel() {
  // the render root is the panel itself: Solid listens for clicks on the root, so it must go where the panel goes
  const host = Object.assign(document.createElement('div'), { className: 'bd-view' });
  dropPanel?.();
  dropPanel = render(() => <AddBorders />, host);
  flush();
  return host;
}

/** Renders a part without reactive state and hands out its element. */
function once(code) {
  const host = document.createElement('div');
  render(code, host);
  flush();
  return host.firstElementChild;
}

render(() => <Sidebar />, document.body.appendChild(document.createElement('div')));
bridge((section) => render(() => <RoutesTab />, section));
bridgeBorders(
  addPanel,
  (host) => render(() => <ShapeRows />, host),
  showRows,
  {
    // the form is a node that waits and moves between the tabs: its parts are rendered once
    fields: (model) => once(() => <ShapeFields model={model} />),
    draw: (model) => once(() => <ShapeDraw model={model} />),
    banner: (title, sub) => once(() => <ShapeBanner title={title} sub={sub} />),
  },
  { show: showIntro, mount: (host) => render(() => <Intro />, host) },
  {
    show: showHead,
    chips: (host) => render(() => <Chips />, host),
    count: (host) => render(() => <Count />, host),
  }
);
