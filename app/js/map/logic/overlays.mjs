// What the Maps fold of More says about the image overlays.
const zoomText = (z) => Math.round(z * 10) / 10;

/** `own`: the viewer's opacity by id, `hidden`: ids switched off, `zoom`: of the map. */
export function overlayList(list, { own, hidden, zoom, can }) {
  const rows = list
    .filter((o) => !o.tmpUrl)
    .map((o) => {
      const opacity = own[o.id] ?? o.opacity;
      return {
        id: o.id,
        title: o.title,
        opacity,
        percent: Math.round(opacity * 100) + '%',
        on: !hidden.has(o.id),
        // only a map that is not drawn at this zoom needs a line of explanation
        hint:
          zoom >= o.minzoom && zoom < o.maxzoom
            ? ''
            : `Hidden at this zoom (shown for zoom ${zoomText(o.minzoom)}–${zoomText(o.maxzoom)})`,
      };
    });
  const n = rows.length;
  return { can, rows, line: n ? n + (n === 1 ? ' image overlay' : ' image overlays') : 'Image overlays' };
}
