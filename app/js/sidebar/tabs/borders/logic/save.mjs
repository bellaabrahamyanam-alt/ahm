// What is saved after drawing, and what a new version starts from. Pure.

/** A part of a followed river: the clicks only told where to start and stop, so the line keeps the points of the river itself. */
export function riverLine(outline, points, clicks) {
  const clicked = new Set(clicks.map((c) => c.join())),
    kept = points.filter((p) => !clicked.has(p.join()));
  return kept.length >= 2 ? { type: 'LineString', coordinates: kept } : outline;
}

/** The form of a new version of `s` for another time: names, type and look are taken over. */
export const versionOf = (s, kind, newSeries) => ({
  kind,
  prevId: s.id,
  series: s.series || newSeries,
  names: s.names,
  type: s.type,
  source: s.source || '',
  look: { color: s.color, opacity: s.opacity, label: s.label, ...(s.width ? { width: s.width } : {}) },
});

/** The machine event that starts the drawing tool. */
export const drawEvent = (existing, version) => (version ? 'newVersion' : existing ? 'redraw' : 'draw');

/** What the machine is told when a form opens: a new version, an edit or a new object. */
export const formEvent = (f) => ({ id: f.id || f.prevId, mode: f.prevId ? 'version' : f.id ? 'edit' : 'new' });

/** The form that opens after a drawing; null when the drawn line is saved at once. `presetType`: a tab with one type. */
export function formAfterDraw(drawing, geometry, presetType) {
  if (drawing.mode === 'version') return { ...drawing.version, geometry };
  if (drawing.mode === 'new') return { id: null, kind: drawing.kind, geometry, ...(presetType ? { type: presetType } : {}) };
  return null;
}

/** The drawing follows a river: a new line on the Rivers tab, `asked` for by "draw a part" of a found river. */
export const followsRiver = ({ rivers, asked, kind, existing }) => !!(rivers && asked && kind === 'line' && !existing);

/** What a new shape is saved with: the form, the defaults of its type, and what the drawn or copied one brings (`f`). */
export const newShape = (values, defaults, f) => ({
  ...values,
  ...defaults,
  ...(f.look || {}),
  ...(f.series ? { series: f.series } : {}),
  source: f.source || '',
  geometry: f.geometry,
});
