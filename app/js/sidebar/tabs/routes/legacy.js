// What the Routes view still takes from the classic scripts. Not reactive: commands read it and store plain values.
export const legacy = {
  keys: () => rtKeys(),
  norm: (text) => norm(text),
  name: (id) => rtName(id),
  routeName: (route) => shapeName(route, document.getElementById('lang').value),
  paths: (a, b) => findRoutePaths(shapesRun({ period: periodBounds(), group: 'route' }), placeById, a, b),
  dated: () => periodBounds()[0] !== null,
  open: (id) => rtOpen(id, true),
  render: () => rtRenderList(),
};
