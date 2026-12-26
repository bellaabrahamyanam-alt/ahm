// The names shapes.js calls. The add panel is rebuilt on every change.
import { asks } from '../../logic/rules.mjs';
import { step } from '../../logic/machine.mjs';
import * as tool from './commands.js';
import { onBox } from '../../effects.borders.js';
import { legacy } from './legacy.js';
import { footOf } from './logic/foot.mjs';
import { typeChips } from '../../logic/chips.mjs';
import { borderTab, riverTab } from './logic/tab.mjs';

export function bridgeBorders(add, mountRows, showRows, parts, intro, head) {
  window.shMachine = { step, asks }; // Borders and Rivers keep their state in the machine of the list tabs
  window.bdSearch = { run: tool.run };
  window.bdAdd = add;
  window.bdImport = tool.importFile;
  window.bdGuide = parts.guide;
  window.rvPanel = parts.river;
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
  window.bdDraw = (tool) => parts.draw(legacy.drawModel(tool));
  window.bdForm = { build: (f) => legacy.form(f, parts), read: legacy.readForm };
  // the rows serve Borders and Rivers (sidebar/view/ShapeRows.jsx)
  window.shList = {
    render: ({ rows, status }) =>
      showRows({ rows: rows.map((r) => (r.expanded ? { ...r, card: legacy.card(r.id) } : r)), status }),
  };
  mountRows(document.getElementById('shList'));
  window.shTabs = { borders: borderTab, rivers: riverTab };
  window.shHead = intro.show;
  intro.mount(document.getElementById('shIntro'));
  window.shTexts();
  window.shChips = typeChips;
  window.shCounts = head.show;
  head.chips(document.getElementById('shTypes'));
  head.count(document.getElementById('shCount'));
  window.shRenderList(); // the chips and the count were not there for the first call
  window.shRenderAdd(); // nor was the footer
  window.shRenderList(); // the data may have arrived before this bundle ran
  legacy.openFromHash();
}
