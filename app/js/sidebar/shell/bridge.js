// The mounts of the shell and the name the classic scripts call when the tab, the Period or the data change.
import { open, sync } from './commands.js';

export function bridgeShell(mounts) {
  window.shellSync = sync;
  mounts.header(document.querySelector('.ahm-head'));
  mounts.tabs(document.querySelector('.ahm-tabs'));
  mounts.rail(document.getElementById('rail'));
  mounts.time(document.body);
  // phone, panel closed (s100): the handle tab is fixed markup of index.html
  document.getElementById('expand').addEventListener('click', open);
  sync();
}
