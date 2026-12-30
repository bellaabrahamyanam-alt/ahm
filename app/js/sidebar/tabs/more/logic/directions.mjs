// What the Directions card shows: two points, a message or the distance and time.
const point = (p) => ({
  name: p ? p.name || p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) : '— choose on the map',
  empty: !p,
});

/** `ends`: { a, b }, `result`: { km, min } of the drawn route or null, `message`: shown while there is no result. */
export function directions(ends, result, message) {
  const minutes = result && Math.round(result.min);
  return {
    from: point(ends.a),
    to: point(ends.b),
    info: result ? '' : message,
    error: message.startsWith('No route found'),
    stats: result && {
      km: result.km >= 100 ? String(Math.round(result.km)) : result.km.toFixed(1),
      hours: Math.floor(minutes / 60),
      minutes: minutes % 60,
    },
  };
}
