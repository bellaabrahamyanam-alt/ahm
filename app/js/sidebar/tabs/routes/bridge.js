// The names routes.js still calls, and the mount point.
import { active, draw, list, run, show } from './commands.js';
import { drawInfo } from './logic/draw.mjs';
import { legacy } from './legacy.js';

export function bridge(mountFinder, mountList, mountDraw) {
  window.rtPath = { active, run, show };
  window.rtList = { render: list };
  window.rtPanel = { set: draw, info: (count, km) => draw({ info: drawInfo(count, km), short: count < 2 }) };
  mountFinder(document.getElementById('rtFinderHost'));
  mountList(document.getElementById('rtList'));
  mountDraw(document.getElementById('rtAdd'));
  legacy.render(); // the data may have arrived before this bundle ran
}
