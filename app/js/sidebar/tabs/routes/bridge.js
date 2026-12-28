// The old names that the classic scripts still call, and the mount of the tab. ui.js (the bundle) runs after them.
import { flush } from 'solid-js';
import { onDraw } from '../../effects.routes.js';
import * as cmd from './commands.js';
import { legacy } from './legacy.js';

export function bridge(mount) {
  Object.assign(window, {
    rts: cmd.rts,
    rtOpen: cmd.open,
    rtFindFrom: cmd.findFrom,
    rtClose: cmd.close,
    rtStartDraw: cmd.startDraw,
    rtFinishDraw: cmd.finishDraw,
    rtCancelDraw: cmd.cancelDraw,
    rtRoad: cmd.road,
    rtRenderView: cmd.renderView,
    rtRenderList: cmd.renderList,
    rtVisible: cmd.visible,
    rtKeys: cmd.keys,
    rtFail: cmd.fail,
    rtReload: cmd.reload,
    rtNative: legacy.native,
  });
  mount(document.getElementById('tab-routes'));
  flush();
  onDraw(
    () => cmd.rts.draw && cmd.finishDraw(),
    () => cmd.rts.draw && cmd.cancelDraw()
  );
  cmd.renderList(); // the loading state, until the data is here
}
