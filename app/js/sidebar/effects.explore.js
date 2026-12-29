// What the Explore tab does to the map and to the app state.
export const draw = (features) => AHM.map.setFeatures(features);
export const fit = (points) => AHM.map.fitTo(points);
export const focus = (id) => AHM.map.focusPlace(id);
export const select = (id) => AHM.state.set('selected', id);
export const hideMenu = () => AHM.map.hideMenu();

// ---- the point of a click and its menu ----
export const showMenu = (point, actions, title, hint) => AHM.map.showMenu(point, actions, title, hint);
export const pin = (point) => AHM.map.setPick(point);
export const flyTo = (point) => AHM.map.focusPoint(point, 11);

// ---- the pin of the edit form ----
let editMarker = null;
/** The place gets a pin to drag; `moved` hears where it is put. */
export function editPin(place, moved) {
  AHM.map.hidePlace(place.id); // hide the old symbol so the pin does not leave a ghost behind
  editMarker = AHM.map.editPin(place, moved);
}
export function dropPin() {
  if (!editMarker) return false;
  editMarker.remove();
  editMarker = null;
  AHM.map.hidePlace(null);
  return true;
}
export const movePin = (lon, lat) => editMarker?.setPosition({ lon, lat });
