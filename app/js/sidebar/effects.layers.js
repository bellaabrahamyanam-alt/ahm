// What the Layers tab does to the map and to the app state.
export const announce = () => AHM.state.patch('layers', {}); // the lists and the map follow the filters
export const fit = (corners) => AHM.map.fitTo(corners);
