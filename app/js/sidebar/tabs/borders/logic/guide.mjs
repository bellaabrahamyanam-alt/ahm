// What the guide of drawing a river part says, from the facts of the drawing.
const MOVE = 'Drag a point to move it. Right-click removes it. Esc cancels.';

export function riverGuide({ count, follow, bad, snapped, river, msg, complete }) {
  const ended = count > 1 && !bad;
  const start = !count ? MOVE : !follow ? 'Free point.' : snapped ? `Snapped to the ${snapped}.` : 'The river is looked up at your next click.';
  const end = ended ? `${msg ? msg + ' ' : ''}Click again to continue, or Finish.` : count ? MOVE : '';
  const steps = [
    { title: count ? 'Start point set' : 'Click near the start', text: start },
    { title: ended ? 'End point set' : 'Click near the end', text: end },
  ].map((step, i) => {
    const done = count >= i + 1 && !(bad && i === 1); // a point off the river does not set the end
    return { ...step, done, current: !done && (bad ? i === 1 : count === i) };
  });
  return {
    sub: !follow
      ? 'Click the map to add the points of the line.'
      : `${river ? river + ' · the' : 'The'} line follows the river between your points.`,
    steps,
    follow,
    error: bad,
    canUndo: count > 0,
    canFinish: complete && !bad,
  };
}
