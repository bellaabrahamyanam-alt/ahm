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
import { RiverGuide, showGuide } from './sidebar/tabs/borders/view/RiverGuide.jsx';
import { Foot, showFoot } from './sidebar/tabs/borders/view/Foot.jsx';
import { AddBorders } from './sidebar/tabs/borders/view/AddBorders.jsx';
import { AddRiver, showFind } from './sidebar/tabs/borders/view/AddRiver.jsx';
import { RiverStates, showStates } from './sidebar/tabs/borders/view/RiverStates.jsx';
import { RiverSelect } from './sidebar/tabs/borders/view/RiverSelect.jsx';
import { bridge } from './sidebar/tabs/routes/bridge.js';
import { RoutesTab } from './sidebar/tabs/routes/index.jsx';

/** Panels that shapes.js places itself. Making one disposes the one before. */
function panel(View, className) {
  let drop = null;
  return () => {
    // the render root is the panel itself: Solid listens for clicks on the root, so it must go where the panel goes
    const host = Object.assign(document.createElement('div'), { className });
    drop?.();
    drop = render(() => <View />, host);
    flush();
    return host;
  };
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
  panel(AddBorders, 'bd-view'),
  (host) => render(() => <ShapeRows />, host),
  showRows,
  {
    // the form is a node that waits and moves between the tabs: its parts are rendered once
    fields: (model) => once(() => <ShapeFields model={model} />),
    draw: (model) => once(() => <ShapeDraw model={model} />),
    banner: (title, sub) => once(() => <ShapeBanner title={title} sub={sub} />),
    river: { panel: panel(AddRiver, 'bd-view rv-view rv-addview'), show: showFind },
    states: { show: showStates },
    rivers: (host) =>
      render(
        () => (
          <>
            <RiverSelect />
            <RiverStates />
          </>
        ),
        host
      ),
    guide: { panel: panel(RiverGuide, 'bd-view rv-view'), show: showGuide },
    foot: { mount: (host) => render(() => <Foot />, host), show: showFoot },
  },
  { show: showIntro, mount: (host) => render(() => <Intro />, host) },
  {
    show: showHead,
    chips: (host) => render(() => <Chips />, host),
    count: (host) => render(() => <Count />, host),
  }
);
