// The type markers: small canvas pictures of the line pattern and the fill of a type (sidebar domain).
// A classic script: the admin pages and the lists may ask for a marker before dist/ui.js has run.
const shIcons = {}; // one cache: admin.js empties it when a type colour changes
/** The marker of a type as a data URL (the canvas picture). */
function shIconSrc(type) {
  if (shIcons['src:' + type]) return shIcons['src:' + type];
  const t = shapeType(type),
    c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  x.scale(2, 2);
  x.fillStyle = t.color + '40';
  x.strokeStyle = t.color;
  x.lineWidth = Math.max(1.3, t.width * 0.6);
  x.setLineDash({ solid: [], dashed: [3, 2], dotted: [0.1, 2.4], dashdot: [4, 1.6, 1, 1.6] }[t.dash]);
  x.lineCap = t.dash === 'dotted' ? 'round' : 'butt';
  x.beginPath();
  if (t.route) {
    // a route: a line from one end to the other, with an arrowhead
    x.moveTo(2, 13);
    x.lineTo(13, 4);
    x.stroke();
    x.setLineDash([]);
    x.beginPath();
    x.moveTo(14, 3);
    x.lineTo(8.5, 4.2);
    x.lineTo(12.8, 8.5);
    x.fillStyle = t.color;
    x.fill();
  } else {
    x.roundRect(2, 3, 12, 10, 2);
    x.fill();
    x.stroke();
  }
  return (shIcons['src:' + type] = c.toDataURL());
}
/** The same marker as an <img> string (admin.js still builds markup from strings). */
function shIcon(type) {
  return shIcons[type] || (shIcons[type] = `<img class="ti" alt="" width="16" height="16" src="${shIconSrc(type)}">`);
}

/** The marker of a type as an <img> element. With a kind ("area" or "line") it is the tile picture of the list rows: a hexagon with the pale fill of the type, or a wavy line. */
function shIconNode(type, kind) {
  const i = document.createElement('img');
  i.className = 'ti';
  i.alt = '';
  i.width = i.height = 16;
  if (!kind) {
    i.src = shIconSrc(type);
    return i;
  }
  const key = type + ':' + kind;
  if (!shIcons[key]) {
    const t = shapeType(type),
      c = document.createElement('canvas');
    c.width = c.height = 44;
    const x = c.getContext('2d');
    x.scale(2, 2);
    x.strokeStyle = t.color;
    x.fillStyle = t.color + '40';
    x.lineWidth = 1.6;
    x.lineJoin = x.lineCap = 'round';
    x.beginPath();
    if (kind === 'line') {
      x.moveTo(3, 16);
      x.bezierCurveTo(7, 17, 9, 5, 13, 8);
      x.bezierCurveTo(16, 10, 17, 6, 19, 5);
      x.stroke();
    } else {
      [[11, 2.5], [18.5, 6.8], [18.5, 15.2], [11, 19.5], [3.5, 15.2], [3.5, 6.8]].forEach(([px, py], k) => (k ? x.lineTo(px, py) : x.moveTo(px, py)));
      x.closePath();
      x.fill();
      x.stroke();
    }
    shIcons[key] = c.toDataURL();
  }
  i.src = shIcons[key];
  i.width = i.height = 22;
  return i;
}
