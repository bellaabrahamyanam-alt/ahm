// The names routes.js still calls, and the mount point.
import { active, list, run, show } from './commands.js';
import { legacy } from './legacy.js';

export function bridge(mountFinder, mountList) {
  window.rtPath = { active, run, show };
  window.rtList = { render: list };
  mountFinder(document.getElementById('rtFinderHost'));
  mountList(document.getElementById('rtList'));
  legacy.render(); // the data may have arrived before this bundle ran
}
