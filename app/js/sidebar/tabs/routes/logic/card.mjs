// The chain of a route: its places in order, with the length of each part.
import { kmText } from './route.mjs';

export function chain(stops, parts, name) {
  return stops.flatMap((id, i) => {
    const part = i && parts.find((x) => x.from === stops[i - 1] && x.to === id);
    const km = part ? kmText(part.km) : '';
    return [
      ...(i ? [{ sep: true }] : []),
      { pid: id, label: name(id) },
      ...(km ? [{ km }] : []),
    ];
  });
}
