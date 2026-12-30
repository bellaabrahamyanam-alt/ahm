// What the overlay list takes from the classic map script.
import { overlayList } from './logic/overlays.mjs';

export const legacy = {
  overlays: () =>
    overlayList(ovList, {
      own: ovLocal,
      hidden: ovHidden,
      zoom: typeof map !== 'undefined' && map ? map.getZoom() : 0,
      can: !!AHM_CONFIG.canOverlay,
    }),
};
