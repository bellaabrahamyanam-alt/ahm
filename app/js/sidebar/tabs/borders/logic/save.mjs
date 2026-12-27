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
