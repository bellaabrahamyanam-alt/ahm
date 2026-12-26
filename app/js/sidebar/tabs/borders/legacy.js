// What the Borders and Rivers tab takes from the classic scripts: data and shared builders. Not reactive.
import { borderKind, osmLink, riverKind } from './logic/kind.mjs';

const lang = () => document.getElementById('lang').value;

const certainty = (s) =>
  [s.certainty ? CERT_LABELS[s.certainty] : '', s.radius_m ? 'about ' + radiusText(s.radius_m) : '']
    .filter(Boolean)
    .join(', ');

/** The open card of one border or river, as plain values and the builders that other tabs share. */
function card(id) {
  const s = shapeById(id),
    kind = isRiver(s) ? riverKind : borderKind,
    l = lang(),
    can = shCan(),
    cert = certainty(s),
    versions = shapeVersions(s),
    inside = layers.filter((ly) => lyMembers[ly.id]?.has(s.id)),
    item = (ly) => ({ id: ly.id, name: lyName(ly, l), color: ly.color }),
    area = shapeKind(s.geometry) === 'area';
  return {
    kind,
    can,
    path: !!geomToDraw(s.geometry),
    names: kind.names(s.names, shapeName(s, l)),
    versions: versions.length
      ? [...versions, s]
          .sort((a, b) => dateKey(a.date_from) - dateKey(b.date_from))
          .map((v) => ({ sid: v.id, label: shapeWhen(v) || kind.undated, current: v.id === s.id }))
      : [],
    certainty: cert ? 'Certainty: ' + cert : '',
    sources: (s.sources || [])
      .map(sourceById)
      .filter(Boolean)
      .map((x) => ({ title: x.title, tip: x.citation || '', href: /^https?:\/\//i.test(x.url || '') ? x.url : '' })),
    noteCount: layerNotes.filter((n) => n.layer === s.id && (!l || n.lang === l)).length,
    osm: osmLink(s.source),
    look: () =>
      fields.look({
        prefix: 'sh',
        color: s.color,
        opacity: s.opacity,
        opLabel: area ? 'Fill opacity' : 'Line opacity',
        minOpacity: 0,
        width: area ? null : s.width || shapeType(s.type).width,
        label: s.label,
        disabled: !can,
      }),
    membership: () =>
      fields.layerSection(inside.map(item), layers.filter((ly) => !inside.includes(ly)).map(item), {
        can,
        label: 'In layers',
        onOpen: lyOpen,
        onLeave: (lid) => shLayerChange(s, lid, 'remove'),
        onAdd: (lid) => shLayerChange(s, lid, 'add'),
      }),
    fillNotes: (host) => lyNotes(host, s, { can, l }),
  };
}

export const legacy = {
  card,
  /** A link to a border that was followed before this bundle ran. */
  openFromHash() {
    if (sh.loaded && !sh.open && location.hash.startsWith('#border-')) shOpen(location.hash.slice(8), true);
  },
  geocode: (q) => geocodeShapes(q, lang()),
  typeOf: (result) => guessShapeType(result),
  label: (type) => SHAPE_TYPES[type].label,
  languages: () => languages.map((l) => l.code),
  keep: (q) => (sh.geoQ = q),
  query: () => document.getElementById('shGeoQ').value,
  message: (text, info) => shMsg(text, info),
  corners: (geometry) => bboxCorners(geomBBox(geometry)),
  create: (result, names) =>
    shCreate({
      names,
      type: guessShapeType(result),
      date_from: null,
      date_to: null,
      source: 'osm:' + result.osm,
      geometry: simplifyGeometry(result.geometry),
    }),
  async added(id) {
    shLeaveAdding();
    await shReload();
    shRenderAdd();
    shOpen(id, true);
  },
};
