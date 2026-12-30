// The mounts of the overlay list and the name map/overlays.js calls when the list, a setting or the zoom changes.
import { legacy } from './legacy.js';
import { showOverlays } from './store.js';

export function bridgeOverlays(mounts) {
  window.renderOvList = () => showOverlays(legacy.overlays());
  mounts.line(document.getElementById('ovSub'));
  mounts.empty(document.getElementById('ovEmptyHost'));
  mounts.rows(document.getElementById('ovList'));
  mounts.admin(document.getElementById('ovAdminHost'));
  window.renderOvList();
}
