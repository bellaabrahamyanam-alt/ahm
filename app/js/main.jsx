// Entry of app/dist/ui.js (tools/build.js): composes and mounts the Solid views. It runs after app.min.js.
import { render } from '@solidjs/web';
import { flush } from 'solid-js';
import { Chips, Count } from './sidebar/view/ListHead.jsx';
import { showList } from './sidebar/view/listModel.js';
import { Intro, showIntro } from './sidebar/view/Intro.jsx';
import { ShapeRows } from './sidebar/view/ShapeRows.jsx';
import { ShapeBanner, ShapeBody } from './sidebar/view/ShapeForm.jsx';
import { bridgeBorders } from './sidebar/tabs/borders/bridge.js';
import { showStatus } from './sidebar/view/ShapeDraw.jsx';
import { showMessage, showRiverMessage } from './sidebar/tabs/borders/view/Message.jsx';
import { Panel, showPanel } from './sidebar/tabs/borders/view/Panel.jsx';
import { showGuide } from './sidebar/tabs/borders/view/RiverGuide.jsx';
import { Foot, showFoot } from './sidebar/tabs/borders/view/Foot.jsx';
import { showFind } from './sidebar/tabs/borders/view/AddRiver.jsx';
import { RiverStates, showStates } from './sidebar/tabs/borders/view/RiverStates.jsx';
import { RiverSelect } from './sidebar/tabs/borders/view/RiverSelect.jsx';
import { bridgeShell } from './sidebar/shell/bridge.js';
import { Header, Rail, Tabs, TimeButton } from './sidebar/shell/view/Shell.jsx';
import { bridgeMore } from './sidebar/tabs/more/bridge.js';
import { Categories, CategoryLine } from './sidebar/tabs/more/view/Categories.jsx';
import { LanguageLine, Languages } from './sidebar/tabs/more/view/Languages.jsx';
import { TypeLine, Types } from './sidebar/tabs/more/view/Types.jsx';
import { Directions } from './sidebar/tabs/more/view/Directions.jsx';
import { bridgeOverlays } from './map/bridge.js';
import { OverlayAdmin, OverlayEmpty, OverlayLine, OverlayRows } from './map/view/OverlayList.jsx';
import { bridgeNotes } from './sidebar/notes/bridge.js';
import { NoteForm } from './sidebar/notes/view/NoteForm.jsx';
import { NoteList } from './sidebar/notes/view/NoteList.jsx';
import { attachResizers } from './sidebar/shell/view/dom/resize.js';
import { bridgeFooter } from './sidebar/footer/bridge.js';
import { Footer } from './sidebar/footer/view/Footer.jsx';
import { bridge as bridgeExplore } from './sidebar/tabs/explore/bridge.js';
import { Dock, GeoResults, Head, PlaceList } from './sidebar/tabs/explore/index.jsx';
import { bridge as bridgeMoment } from './sidebar/moment/bridge.js';
import { bridge } from './sidebar/tabs/routes/bridge.js';
import { RoutesTab } from './sidebar/tabs/routes/index.jsx';
import { bridge as bridgeLayers } from './sidebar/tabs/layers/bridge.js';
import { LayersTab } from './sidebar/tabs/layers/index.jsx';
import { FilterChips } from './sidebar/tabs/layers/view/FilterChips.jsx';

/** The host of the panel over the list; shapes.js puts it on screen. */
const panelHost = document.createElement('div');
render(() => <Panel />, panelHost);
function panel(name, next) {
  // the render root is the panel itself: Solid listens for clicks on the root, so it must go where the panel goes
  panelHost.className = name === 'addRiver' ? 'bd-view rv-view rv-addview' : name === 'guide' ? 'bd-view rv-view' : 'bd-view';
  showPanel(next);
  return panelHost;
}

/** Renders a part without reactive state and hands out its element. */
function once(code) {
  const host = document.createElement('div');
  render(code, host);
  flush();
  return host.firstElementChild;
}

bridgeMoment();
// Explore first: the other tabs and the footer read its search and Period fields
bridgeExplore({
  head: (host) => render(() => <Head />, host),
  list: (host, loading) => render(() => <PlaceList loading={loading} />, host),
  geo: (host) => render(() => <GeoResults />, host),
  dock: (host) => render(() => <Dock />, host),
});
bridge((section) => render(() => <RoutesTab />, section));
bridgeLayers(
  (section) => render(() => <LayersTab />, section),
  (line) => render(() => <FilterChips />, line)
);
bridgeBorders(
  panel,
  (host, on) => render(() => <ShapeRows on={on} />, host),
  showList,
  {
    // the form is a node that waits and moves between the tabs: its body is the render root, so clicks move with it
    body: (host, model) => render(() => <ShapeBody model={model} />, host),
    status: showStatus,
    message: showMessage,
    riverMessage: showRiverMessage,
    banner: (title, sub) => once(() => <ShapeBanner title={title} sub={sub} />),
    find: showFind,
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
    guide: showGuide,
    foot: { mount: (host) => render(() => <Foot />, host), show: showFoot },
  },
  { show: showIntro, mount: (host) => render(() => <Intro />, host) },
  {
    chips: (host) => render(() => <Chips />, host),
    count: (host) => render(() => <Count />, host),
  }
);
bridgeNotes(
  (host, value, node) => render(() => <NoteList list={value().model} form={value().form} node={node} />, host),
  (host, model, state, type) => render(() => <NoteForm model={model} state={state} type={type} />, host)
);
bridgeShell({
  header: (host) => render(() => <Header />, host),
  tabs: (host) => render(() => <Tabs />, host),
  rail: (host) => render(() => <Rail />, host),
  time: (host) => render(() => <TimeButton />, host),
});
bridgeMore({
  directions: (host) => render(() => <Directions />, host),
  languages: ({ body, line }) => (render(() => <Languages />, body), render(() => <LanguageLine />, line)),
  categories: ({ body, line }) => (render(() => <Categories />, body), render(() => <CategoryLine />, line)),
  types: ({ body, line }) => (render(() => <Types />, body), render(() => <TypeLine />, line)),
});
bridgeFooter((host) => render(() => <Footer />, host));
attachResizers();
bridgeOverlays({
  line: (host) => render(() => <OverlayLine />, host),
  empty: (host) => render(() => <OverlayEmpty />, host),
  rows: (host) => render(() => <OverlayRows />, host),
  admin: (host) => render(() => <OverlayAdmin />, host),
});
