// The map calls of the Borders search and of the river selection.
export const previewOutline = (geometry) => AHM.map.showPreview(geometry);
export const fitOutline = (corners) => AHM.map.fitTo(corners);
export const selectBox = (on) => AHM.map.selectBox(on);
export const highlightRivers = (ids) => AHM.map.highlightRivers(ids);
export const baseRivers = () => AHM.map.baseRivers();
export const onBox = (selected, cancelled) => {
  AHM.on('box:select', ({ bbox }) => selected(bbox));
  AHM.on('box:cancel', cancelled);
};
export const previewLook = (id, look) => AHM.map.previewShape(id, look);
export const riverNameAt = (point) => AHM.map.riverNameAt(point);
export const drawRiver = (coords, expand, changed) => AHM.map.drawShape({ kind: 'line', coords, expand }, changed);
export const onDrawCancel = (run) => AHM.on('draw:cancel', run);
export const showShapes = (collection) => AHM.map.setShapes(collection);
export const drawOutline = (options, changed) => AHM.map.drawShape(options, changed);
export const highlightShape = (id) => AHM.map.highlightShape(id);
export const onMap = (event, run) => AHM.on(event, run);
