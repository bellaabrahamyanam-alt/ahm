// What the footer takes from the classic scripts. The Period lives in the two Filters fields, the Moment in AHM.state 'time'.
import { barsOf, toPos, toSec } from './logic/footer.mjs';

const FT_STEPS = 48;
const ftDataSpan = () => {
  const s = timeSpan([...places, ...shapes]);
  return s && s[1] - 1 > s[0] ? s : null;
};
/** A whole year as a date value ("exact", format Year) from seconds. */
const ftWholeYear = (sec) => {
  const a = Number(secToIso(sec).match(/^([+-]?\d+)-/)[1]);
  return { fmt: 'y', ts: secToIso(daysFromCivil(a, 1, 1) * DAY_SECONDS), mode: 'exact', ts_to: null };
};
const ftYearText = (sec) => dateText(ftWholeYear(sec));
const ftHistogram = (s, lo, hi, before) =>
  s ? barsOf(uiHistogram([...places, ...shapes], s[0], s[1], FT_STEPS), s, lo, hi, before) : [];

/** Everything the footer shows. */
function ftModel() {
  const s = ftDataSpan(),
    time = AHM.state.get('time'),
    moment = time.at !== null,
    zero = s ? daysFromCivil(0, 1, 1) * DAY_SECONDS : 0, // the year 0, not the 1970 epoch
    m = {
      moment,
      span: !!s,
      canMoment: !!s || moment, // nothing to travel through until an object has a date
      first: s ? ftYearText(s[0]) : '',
      last: s ? ftYearText(s[1] - 1) : '',
      zero: s && s[0] < zero && s[1] > zero ? (100 * (zero - s[0])) / (s[1] - s[0]) : null,
      playing: !!time.playing,
      speed: time.speed,
      undated: !!time.undated,
    };
  if (moment) {
    const at = isoToSec(time.at);
    return {
      ...m,
      date: dateText({ fmt: 'y', ts: time.at, mode: 'exact', ts_to: null }),
      at: s ? toPos(s, at) : 500,
      bars: ftHistogram(s, 0, at, true),
    };
  }
  const [lo, hi] = periodBounds(),
    any = lo === null && hi === null;
  return {
    ...m,
    any,
    range: any
      ? 'Any'
      : spanText(fields.dateSafe(periodNode('from')), fields.dateSafe(periodNode('to'))).replace(/^(from|until) /, ''),
    from: s && lo !== null ? toPos(s, lo) : 0,
    to: s && hi !== null ? toPos(s, hi) : 1000,
    bars: ftHistogram(s, lo === null ? -Infinity : lo, hi === null ? Infinity : hi, false),
  };
}

export const legacy = {
  model: ftModel,
  span: ftDataSpan,
  shell: () => typeof shellSync === 'function' && shellSync(),
  /** Writes one end of the Period into its Filters field (an open end is Any) and lets the lists refilter. */
  setEnd(which, s, position) {
    const open = which === 'from' ? position <= 0 : position >= 1000;
    periodSetField(which, open ? null : ftWholeYear(toSec(s, position)));
    $(which === 'from' ? '#fFrom' : '#fTo').dispatchEvent(new Event('change', { bubbles: true }));
  },
  resetPeriod() {
    initPeriod();
    $('#fFrom').dispatchEvent(new Event('change', { bubbles: true }));
  },
  moveTo(s, position) {
    tbStop();
    tbPatch({ at: secToIso(Math.round(toSec(s, position))), playing: false });
  },
  setUndated: (undated) => tbPatch({ undated }),
  setSpeed: (speed) => tbPatch({ speed }),
  moment: (on) => (on ? tbOpen() : tbOff()),
  play: () => tbPlay(!AHM.state.get('time').playing),
  /** `redraw` on every change of the Period fields: typed, reset, or cleared by a chip. */
  watchPeriod(redraw) {
    for (const id of ['#fFrom', '#fTo']) {
      for (const type of ['input', 'change']) $(id).addEventListener(type, redraw);
      new MutationObserver(redraw).observe($(id), { childList: true }); // a reset replaces the field without an event
    }
  },
};
