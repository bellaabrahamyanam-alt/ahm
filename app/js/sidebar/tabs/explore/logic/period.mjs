// The two ends of the Period filter and their one format.
export const start = () => ({ fmt: 'y', from: { date: null }, to: { date: null } });

/** A date (or null = no limit) put into one end. The end is a new object, so its field is drawn again. */
export const withDate = (period, which, date) => ({ ...period, fmt: date ? date.fmt : period.fmt, [which]: { date } });
