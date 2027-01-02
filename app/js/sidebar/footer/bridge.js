// The mount of the footer and the two names classic scripts call.
import { redraw } from './commands.js';
import { legacy } from './legacy.js';

export function bridgeFooter(mount) {
  window.ftRender = () => redraw();
  window.ftSpan = legacy.span;
  mount(document.getElementById('foot'));
  legacy.watchPeriod(() => redraw());
  redraw(); // the data may have arrived before this bundle ran
}
