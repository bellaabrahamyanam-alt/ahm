// The names shapes.js calls. The add panel is rebuilt on every change, so the results mount into each new box.
import { asks } from '../../logic/rules.mjs';
import { step } from '../../logic/machine.mjs';
import { importFile, run } from './commands.js';
import { legacy } from './legacy.js';
import { typeChips } from '../../logic/chips.mjs';
import { borderTab, riverTab } from './logic/tab.mjs';

export function bridgeBorders(mount, mountRows, showRows, parts, intro, head) {
  let dispose = null;
  window.shMachine = { step, asks }; // Borders and Rivers keep their state in the machine of the list tabs
  window.bdSearch = {
    run,
    mount(box) {
      dispose?.();
      dispose = mount(box);
    },
  };
  window.bdImport = importFile;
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
  window.shRenderList(); // the data may have arrived before this bundle ran
  legacy.openFromHash();
}
