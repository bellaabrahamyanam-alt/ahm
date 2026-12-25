// The names shapes.js calls. The add panel is rebuilt on every change, so the results mount into each new box.
import { run } from './commands.js';

export function bridgeBorders(mount) {
  let dispose = null;
  window.bdSearch = {
    run,
    mount(box) {
      dispose?.();
      dispose = mount(box);
    },
  };
}
