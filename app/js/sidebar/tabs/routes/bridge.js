// The names routes.js still calls, and the mount point.
import { active, run, show } from './commands.js';
import { legacy } from './legacy.js';

export function bridge(mount) {
  window.rtPath = { active, run, show };
  mount(document.getElementById('rtFinderHost'));
  legacy.render(); // the data may have arrived before this bundle ran
}
