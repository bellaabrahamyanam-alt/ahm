// The only Routes code that talks to the map.
export const showWay = (way) => AHM.map.showFound(way ? { type: 'MultiLineString', coordinates: way.coords } : null);
export const fitWay = (way) => AHM.map.fitTo(way.coords.flat());
