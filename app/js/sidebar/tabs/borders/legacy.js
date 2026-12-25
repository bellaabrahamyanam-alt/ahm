// What the Borders search takes from the classic scripts. Not reactive.
export const legacy = {
  geocode: (q) => geocodeShapes(q, document.getElementById('lang').value),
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
    sh.adding = false;
    await shReload();
    shRenderAdd();
    shOpen(id, true);
  },
};
