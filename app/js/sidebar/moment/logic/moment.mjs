// The numbers of the Moment (T-040, F5): the map at one moment, with play. Pure; the dates are core's (timeSpan, timeAdvance).

export const TICK_MS = 200; // between two steps of play

/** The middle of the data span [start, end), in seconds. */
export const middle = (span) => Math.round(span[0] + (span[1] - 1 - span[0]) / 2);
