// The first click on a closed row moves the rows, so the second click of a double click lands on another element.
// This takes that second click before anything under the pointer gets it; a click of its own ends the wait.
const EVENTS = ['mousedown', 'click', 'dblclick'];
let stop = null;

export function takeSecondClick(then) {
  stop?.();
  const take = (e) => {
    if (e.detail < 2) return stop();
    e.preventDefault();
    e.stopPropagation();
    if (e.type !== 'dblclick') return;
    stop();
    then();
  };
  EVENTS.forEach((type) => document.addEventListener(type, take, true));
  stop = () => {
    EVENTS.forEach((type) => document.removeEventListener(type, take, true));
    stop = null;
  };
}
