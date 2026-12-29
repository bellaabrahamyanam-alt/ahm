// The list of the Types card: groups by geometry.
import { byName } from './dictionary.mjs';

const GROUPS = { point: 'Places', line: 'Routes', area: 'Areas', river: 'Rivers' };
const KINDS = { point: 'Point', line: 'Line', area: 'Area', river: 'River' };
const SHOWN = 3; // rows of a group before "+ N more"

/** `name(code)`, `count[code]`, `open`: the groups shown in full, `editing`: the code in the editor. */
export function typeGroups(types, { name, count, open, editing }) {
  return Object.keys(GROUPS)
    .map((geometry) => {
      const rows = byName(
        types.filter((t) => t.geometry === geometry),
        (t) => name(t.code)
      );
      const long = rows.length > SHOWN + 1,
        all = !long || open.has(geometry);
      return {
        geometry,
        caption: GROUPS[geometry],
        total: rows.length,
        more: !long ? '' : all ? 'Show fewer' : '+ ' + (rows.length - SHOWN) + ' more',
        rows: (all ? rows : rows.slice(0, SHOWN)).map((t) => ({
          code: t.code,
          geometry,
          name: name(t.code),
          kind: KINDS[geometry],
          count: count[t.code] || 0,
          on: t.code === editing,
        })),
      };
    })
    .filter((g) => g.total);
}

export const typeLine = (can, total) => (can ? total + ' place, route, area and river types' : 'Read only');
