// The Moment on the page: what it takes from the classic scripts, and the names the footer, the shell and Explore call.
import { createMoment } from './commands.js';

export function bridge() {
  const moment = createMoment({
    time: () => AHM.state.get('time'),
    patch: (part) => AHM.state.patch('time', part),
    span: () => timeSpan([...places, ...shapes]),
    iso: secToIso,
    sec: isoToSec,
    advance: timeAdvance,
    later: (fn, ms) => setTimeout(fn, ms),
    cancel: (timer) => clearTimeout(timer),
  });
  Object.assign(window, { tbOpen: moment.open, tbStop: moment.stop, tbPlay: moment.play, tbOff: moment.off, tbPatch: moment.patch });
  // the footer, the lists and the map follow the moment
  AHM.on('state:time', () => {
    window.ftRender?.();
    window.update?.();
  });
}
