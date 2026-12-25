// What the Routes view still takes from the classic scripts. Not reactive: commands read it and store plain values.
import { chain } from './logic/card.mjs';
import { kmText, vertexIds } from './logic/route.mjs';

const lang = () => document.getElementById('lang').value;
const routeChip = (r, label, current = false) => ({ sid: r.id, label, current });

/** The open card of one route, as plain values and the builders that other tabs share. */
function card(s, l) {
  const can = rtCan(),
    name = shapeName(s, l),
    versions = shapeVersions(s),
    inside = layers.filter((ly) => lyMembers[ly.id]?.has(s.id)),
    item = (ly) => ({ id: ly.id, name: lyName(ly, l), color: ly.color }),
    stops = rtStops(s),
    onPlace = vertexIds(geomLines(s.geometry)[0] || [], places).filter(Boolean).length,
    free = Math.max(0, geomPoints(s.geometry).length - onPlace), // the points that are not on a place
    all = shapes.filter(isRoute),
    joins = [...new Set(stops.flatMap((id) => routesThrough(all, id).filter((r) => r.id !== s.id).map((r) => r.id)))];
  return {
    can,
    path: !!geomToDraw(s.geometry),
    names: s.names.filter((x) => x.name !== name).map((x) => ({ name: x.name, lang: x.lang.toUpperCase() })),
    versions: versions.length
      ? [...versions, s]
          .sort((a, b) => dateKey(a.date_from) - dateKey(b.date_from))
          .map((v) => routeChip(v, shapeWhen(v) || 'no dates', v.id === s.id))
      : [],
    chain: chain(stops, routeSegments(s, placeById), rtName),
    free: free ? `and ${free} free waypoint${free > 1 ? 's' : ''} that only give the line its course.` : '',
    joins: joins.slice(0, 12).map((id) => routeChip(shapeById(id), shapeName(shapeById(id), l))),
    osm: /^osrm:/.test(s.source || ''),
    noNotes: !layerNotes.some((n) => n.layer === s.id && (!l || n.lang === l)),
    look: () =>
      fields.look({
        prefix: 'rt',
        color: s.color,
        opacity: s.opacity,
        width: s.width || shapeType(s.type).width,
        label: s.label,
        disabled: !can,
      }),
    membership: () =>
      fields.layerSection(inside.map(item), layers.filter((ly) => !inside.includes(ly)).map(item), {
        can,
        label: 'In layers',
        onOpen: lyOpen,
        onLeave: (id) => rtLayerChange(s, id, 'remove'),
        onAdd: (id) => rtLayerChange(s, id, 'add'),
      }),
    fillNotes: (host) => lyNotes(host, s, { can, l }),
  };
}

/** One row of the list. */
function row(s, open) {
  const l = lang(),
    type = shapeType(s.type),
    stops = rtStops(s),
    km = open ? kmText(geomLengthKm(s.geometry)) : '',
    ends = !open && stops.length > 1 ? `${rtName(stops[0])} → ${rtName(stops.at(-1))}` : '';
  return {
    id: s.id,
    name: shapeName(s, l),
    sub: [type.label, !open && !s.twoway ? 'one way' : '', km, ends, shapeWhen(s)].filter(Boolean).join(' · '),
    color: s.color,
    visible: rts.hidden.has(s.id) ? 'hide' : 'show',
    open,
    cards: open ? [card(s, l)] : [],
  };
}
export const legacy = {
  row,
  keys: () => rtKeys(),
  norm: (text) => norm(text),
  name: (id) => rtName(id),
  routeName: (route) => shapeName(route, lang()),
  paths: (a, b) => findRoutePaths(shapesRun({ period: periodBounds(), group: 'route' }), placeById, a, b),
  dated: () => periodBounds()[0] !== null,
  open: (id) => rtOpen(id, true),
  render: () => rtRenderList(),
};
