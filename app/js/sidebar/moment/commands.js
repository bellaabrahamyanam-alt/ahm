// The commands of the Moment. It lives in AHM.state 'time' (I-6); what is shown at that moment is a core rule (visibleAt, timeLook).
import { middle, TICK_MS } from './logic/moment.mjs';

/**
 * d = { time(), patch(part), span() → [start, end) or null, iso(sec), sec(iso), advance (core timeAdvance),
 * later(fn, ms), cancel(timer) }
 */
export function createMoment(d) {
  let timer = null;
  function stop() {
    d.cancel(timer);
    timer = null;
  }
  function play(on) {
    stop();
    d.patch({ playing: on });
    if (on) timer = d.later(loop, TICK_MS);
  }
  /** One step of play: `dtMs` of speed years per second; stops at the latest date of the data. */
  function tick(dtMs) {
    const t = d.time(),
      span = d.span();
    if (!span || t.at === null) return play(false);
    const next = d.advance(d.sec(t.at), t.speed, dtMs, span[1] - 1);
    d.patch({ at: d.iso(Math.round(next.at)) });
    if (next.done) play(false);
  }
  function loop() {
    tick(TICK_MS);
    if (d.time().playing) timer = d.later(loop, TICK_MS);
  }
  return {
    stop,
    play,
    tick,
    patch: d.patch,
    /** Switches the Moment on at the middle of the data span (nothing happens while no object has a date). */
    open() {
      const span = d.span();
      if (span) d.patch({ at: d.iso(middle(span)) });
    },
    /** "Off": every object is shown again. */
    off() {
      stop();
      d.patch({ at: null, playing: false });
    },
  };
}
