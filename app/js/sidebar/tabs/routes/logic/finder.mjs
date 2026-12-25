// What the path finder shows. `name` and `routeName` give the words for a place id and a route.
import { kmText } from './route.mjs';

const count = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

export function findView(a, b, paths, pick, { name, routeName, dated }) {
  const ways = paths.map((p) => ({
    title: p.stops.map(name).join(' → '),
    sum: `${kmText(p.km) || '< 1 km'} · ${count(p.legs.length, 'route')}`,
    coords: p.legs.map((g) => g.coords),
    legs: p.legs.map((g) => {
      const via = g.stops.length > 2 ? 'via ' + g.stops.slice(1, -1).map(name).join(', ') : '';
      return {
        sid: g.route.id,
        route: routeName(g.route),
        ends: `${name(g.from)} → ${name(g.to)}`,
        km: [kmText(g.km), via].filter(Boolean).join(' · '),
      };
    }),
  }));
  const noPath = ways.length
    ? ''
    : `No chain of routes leads from ${name(a)} to ${name(b)}${dated ? ' in this period' : ''}. ` +
      'A route joins another one only at a place that both pass, and a one-way route only runs in its own direction.';
  return {
    sub: ways.length ? `${name(a)} → ${name(b)}` : 'No path',
    noPath,
    count: ways.length ? `${count(ways.length, 'way')}, shortest first.` : '',
    ways,
    pick: Math.min(pick, Math.max(0, ways.length - 1)),
  };
}
