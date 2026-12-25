// The only file of the new sidebar that reads the data globals of the classic scripts. They are not reactive: read ui.version first.
export const legacy = {
  places: () => places,
  shapes: () => shapes,
  layers: () => layers,
  filters: () => state,
  lyState: () => lyState,
};
