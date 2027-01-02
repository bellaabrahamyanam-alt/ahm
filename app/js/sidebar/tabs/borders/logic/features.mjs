// The GeoJSON features of borders, rivers and routes: what lies on top, and the label points. Pure.

/** `items` are { geometry, props, labelPoint() }. Big shapes come first, so that small ones end on top. */
export function mapFeatures(items) {
  return [...items]
    .sort((a, b) => b.props.size - a.props.size)
    .flatMap(({ geometry, props, labelPoint }) => [
      { type: 'Feature', geometry, properties: props },
      ...(props.kind === 'area' && props.label
        ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: labelPoint() }, properties: { ...props, id: props.id + '#label', kind: 'label' } }]
        : []),
    ]);
}

/** The look of a shape as the map draws it. `faded`: only possible at the moment of the time bar (T-040). */
export const mapLook = (shape, type, { faded, route }) => ({
  type: type.label,
  color: shape.color,
  opacity: faded ? shape.opacity * 0.35 : shape.opacity,
  width: shape.width || type.width,
  dash: type.dash,
  label: shape.label,
  arrows: route && !shape.twoway,
});
