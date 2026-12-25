// The words of the drawing panel.
import { kmText } from './route.mjs';

export function drawInfo(count, km) {
  if (!count) return 'Click the map to set the start (A).';
  if (count === 1) return 'Start set. Click the map to add the next point.';
  return `${count} points · ${kmText(km) || '< 1 km'}. The last point is the destination (B): keep clicking to continue.`;
}
