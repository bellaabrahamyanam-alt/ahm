// What Directions does on the map.
export const showEnds = (ends) => AHM.map.setRouteMarkers(ends);
export const showRoute = (geometry) => AHM.map.setRoute(geometry);
export const fitRoute = (coordinates) => AHM.map.fitRoute(coordinates);
