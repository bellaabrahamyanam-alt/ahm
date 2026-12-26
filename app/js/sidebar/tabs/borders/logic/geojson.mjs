// What is taken from a GeoJSON file: its areas and lines.
const OUTLINE = /^(Multi)?(Polygon|LineString)$/;

export function outlines(json) {
  const list =
    json.type === 'FeatureCollection'
      ? json.features
      : json.type === 'Feature'
        ? [json]
        : [{ geometry: json, properties: {} }];
  return list.filter((f) => f && f.geometry && OUTLINE.test(f.geometry.type));
}

export const outlineName = (props = {}, number) =>
  String((props && (props.name || props.NAME || props['name:en'] || props.title || props.admin)) || '')
    .trim()
    .slice(0, 200) || 'Imported border ' + number;
