// The names shapes.js calls. The add panel is rebuilt on every change.
import { asks } from '../../logic/rules.mjs';
import { step } from '../../logic/machine.mjs';
import * as tool from './commands.js';
import * as river from './river.search.js';
import * as screen from './river.screen.js';
import { followState, listDrawn, stateChanged } from './listSignal.js';
import { listen } from './tab.screen.js';
import * as actions from './actions.commands.js';
import * as drawing from './draw.commands.js';
import * as rendering from './render.screen.js';
import { showShapes } from '../../effects.borders.js';
import { mapItems } from './legacy.js';
import { mapFeatures } from './logic/features.mjs';
import { onBox } from '../../effects.borders.js';
import { rowCommands } from './card.commands.js';
import { legacy } from './legacy.js';
import { drawStatus, panelOf } from './logic/panel.mjs';
import { foundRows, listStates, shortName } from './logic/found.mjs';
import { footOf } from './logic/foot.mjs';
import { typeChips } from '../../logic/chips.mjs';
import { borderTab, riverTab } from './logic/tab.mjs';

export function bridgeBorders(panel, mountRows, showList, parts, intro, head) {
  // the names shapes.js calls for what Rivers does differently
  window.rvScreen = { deleting: screen.deleting, setDeleting: screen.setDeleting };
  Object.assign(window, { rvMode: screen.mode, rvResetFoot: screen.resetFoot, rvListState: screen.listState, rvRenderAdd: screen.renderAdd, rvRenderFind: screen.renderFind, rvRenderDraw: screen.renderDraw, rvRestartDraw: screen.restartDraw, rvDrawSync: screen.drawSync });
  screen.listen();
  const shMapPush = () => showShapes({ type: 'FeatureCollection', features: mapFeatures(mapItems()) });
  Object.assign(window, actions, drawing, rendering, { shMapPush });
  window.shMachine = { step, asks }; // Borders and Rivers keep their state in the machine of the list tabs
  window.bdSearch = { run: tool.run };
  window.bdImport = tool.importFile;
  // the names the classic scripts (and the browser tests) call
  Object.assign(window, { shRiverFind: river.find, shRiverShow: river.show, shRiverPaint: river.paint, shRiverCut: river.cut, shRiverLeg: river.leg });
  // the panel over the list: the state says which (logic/panel.mjs)
  window.bdOver = {
    show(state, tab, tool) {
      const name = panelOf(state, tab, tool?.part);
      return (
        name &&
        panel(name, { state, kind: tab, part: !!tool?.part, model: name === 'draw' ? legacy.drawModel(tool) : undefined })
      );
    },
    status: (facts) => parts.status(drawStatus(facts)),
    message: parts.message,
    riverMessage: parts.riverMessage,
  };
  window.bdGuide = { show: parts.guide };
  window.rvWords = { found: foundRows, states: listStates, short: shortName };
  window.rvPanel = { show: parts.find };
  window.rvStates = parts.states.show;
  window.rvSelect = {
    open: tool.selectOpen,
    show: tool.toggleSelect,
    close: tool.closeSelect,
    leave: tool.leaveSelect,
    render: tool.renderSelect,
  };
  window.rvShows = tool.shows;
  window.rvSelection = tool.selection;
  onBox(tool.boxSelected, tool.boxCancelled);
  parts.rivers(document.getElementById('rvSel'));
  window.bdFoot = {
    add: (tab, facts) => parts.foot.show(footOf(tab, facts)),
    clear: () => parts.foot.show({ show: null }),
  };
  parts.foot.mount(document.getElementById('shAdd'));
  window.bdForm = { build: (f) => legacy.form(f, parts), read: legacy.readForm };
  // the rows serve Borders and Rivers (sidebar/view/ShapeRows.jsx)
  // an expanded row gets its card here: it is built from values that only this bundle reads
  window.shShowList = (model) => showList({ ...model, rows: model.rows.map((r) => (r.expanded ? { ...r, card: legacy.card(r.id) } : r)) });
  mountRows(document.getElementById('shList'), rowCommands);
  window.shTabs = { borders: borderTab, rivers: riverTab };
  window.shHead = intro.show;
  intro.mount(document.getElementById('shIntro'));
  window.shTexts();
  window.shChips = typeChips;
  head.chips(document.getElementById('shTypes'));
  head.count(document.getElementById('shCount'));
  window.shRenderList(); // the chips and the count were not there for the first call
  window.shRenderAdd(); // nor was the footer
  window.rvMode(sh.mode); // the tab may have been entered before this bundle ran
  Object.assign(window, { shStateChanged: stateChanged, shListDrawn: listDrawn });
  followState(() => {
    window.shRenderList();
    window.shPush(); // the filter changes what is on the map too
  });
  window.shRenderList(); // the loading state, until the data is here
  listen();
  window.shSetMode(curTab === 'rivers' ? 'rivers' : 'borders'); // the tab may have been chosen before this bundle ran
}
