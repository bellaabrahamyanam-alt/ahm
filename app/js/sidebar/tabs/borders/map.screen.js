// What the map draws for borders, rivers and routes, with each look resolved (the map knows nothing about types).
import { showShapes } from '../../effects.borders.js';
import { haloOf } from './legacy.js';
import { mapFeatures } from './logic/features.mjs';

function item(s, l) {
  const t = shapeType(s.type),
    kind = shapeKind(s.geometry);
  return {
    geometry: s.geometry,
    labelPoint: () => s._lp || (s._lp = geomLabelPoint(s.geometry)),
    props: {
      id: s.id,
      kind,
      name: shapeName(s, l),
      type: t.label,
      dates: shapeWhen(s),
      color: s.color,
      ink: shapeInk(s.color),
      opacity: timeLook(s) === 'faded' ? s.opacity * 0.35 : s.opacity, // only possible at the moment of the time bar (T-040)
      width: s.width || t.width,
      dash: t.dash,
      label: s.label,
      arrows: isRoute(s) && !s.twoway,
      river: isRiver(s), // the map widens rivers with "River size" (T-055)
      halo: haloOf(s.id), // while members are chosen, the members of the layer get a ring
      size: bboxArea(shBox(s)),
    },
  };
}

export function shMapPush() {
  const l = $('#lang').value;
  const shown = [...shVisibleOf('borders'), ...shVisibleOf('rivers').filter((s) => window.rvShows?.(s.id) ?? true)].filter((s) => !sh.hidden.has(s.id)).concat((window.rtVisible?.() ?? []).filter((s) => !rts.hidden.has(s.id))) // borders, rivers and routes (tabs/routes)
    .filter((s) => !(sh.draw && sh.draw.id === s.id) && window.rts?.draw?.id !== s.id) // the shape whose outline is being redrawn is drawn by the tool;
  showShapes({ type: 'FeatureCollection', features: mapFeatures(shown.map((s) => item(s, l))) });
}
