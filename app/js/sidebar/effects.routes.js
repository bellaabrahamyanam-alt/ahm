// The only Routes code that talks to the map.
export const showWay = (way) => AHM.map.showFound(way ? { type: 'MultiLineString', coordinates: way.coords } : null);
export const fitWay = (way) => AHM.map.fitTo(way.coords.flat());
export const highlight = (id) => AHM.map.highlightShape(id);
export const fit = (coords) => AHM.map.fitTo(coords);
export const focus = (place) => AHM.map.focusPoint(place, Math.max(AHM.map.getZoom(), 8));
export const preview = (id, look) => AHM.map.previewShape(id, look);
export const drawLine = (options, changed) => AHM.map.drawShape(options, changed);
/** The address of the open card; without an id, of the page. */
export const setHash = (hash) => history.replaceState(null, '', hash || location.pathname + location.search);
export function onDraw(finish, cancel) {
  AHM.on('draw:finish', finish);
  AHM.on('draw:cancel', cancel);
}
