// Choosing the two points of Directions and asking for the car route between them.
import { fitRoute, showEnds, showRoute } from '../../effects.directions.js';
import { data } from './directions.legacy.js';
import { directions } from './logic/directions.mjs';
import { set, setWay } from './store.js';

export const renderRoute = () => set(setWay, directions(data.ends(), data.result(), data.message()));

function change(part) {
  data.set(part);
  renderRoute();
}

async function ask() {
  change({ result: null, message: 'Routing…' });
  try {
    const found = await data.route(data.ends().a, data.ends().b);
    showRoute(found.geometry);
    change({
      result: { km: found.km, min: found.min },
      message: `${found.km.toFixed(1)} km · ${Math.round(found.min)} min by car`,
    });
    fitRoute(found.geometry.coordinates);
  } catch (e) {
    change({ message: 'No route found (' + e.message + ').' });
  }
}

/** `end`: 'a' the start, 'b' the destination. */
export function setPoint(end, point) {
  data.ends()[end] = point;
  data.set({ result: null });
  showEnds(data.ends());
  data.openCard();
  if (data.ends().a && data.ends().b) ask();
  else change({ message: `Now choose the ${end === 'a' ? 'destination' : 'start'} on the map.` });
}

export function swap() {
  const { a, b } = data.ends();
  data.set({ ends: { a: b, b: a }, result: null });
  showEnds(data.ends());
  if (a && b) ask();
  else renderRoute();
}

export function clear() {
  data.set({ ends: { a: null, b: null }, result: null, message: '' });
  showEnds(data.ends());
  showRoute(null);
  renderRoute();
}
