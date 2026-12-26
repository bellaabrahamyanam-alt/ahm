// The names shapes.js calls. The add panel is rebuilt on every change, so the results mount into each new box.
import { run } from './commands.js';

export function bridgeBorders(mount, mountRows, showRows) {
  let dispose = null;
  window.bdSearch = {
    run,
    mount(box) {
      dispose?.();
      dispose = mount(box);
    },
  };
  window.shList = { render: showRows }; // the rows serve Borders and Rivers (sidebar/view/ShapeRows.jsx)
  mountRows(document.getElementById('shList'));
  window.shRenderList(); // the data may have arrived before this bundle ran
}
