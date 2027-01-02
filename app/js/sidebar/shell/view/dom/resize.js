// The two drag handles: #resizer (the edge of the panel) and #dockResizer (the top of the details dock).
import * as size from '../../commands.js';

/** Drag, double-click and keys of one handle; `busy` is the body class while it is dragged. */
function dragHandle(grip, busy, { start, move, end, reset, key }) {
  let on = false;
  const stop = () => {
    if (!on) return;
    on = false;
    document.body.classList.remove(busy);
    end();
  };
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    on = true;
    start?.(e);
    document.body.classList.add(busy);
  });
  grip.addEventListener('pointermove', (e) => on && move(e));
  grip.addEventListener('pointerup', stop);
  grip.addEventListener('pointercancel', stop);
  grip.addEventListener('dblclick', reset);
  grip.addEventListener('keydown', (e) => key(e.key) && e.preventDefault());
}

export function attachResizers() {
  const panel = document.getElementById('side'),
    dock = document.getElementById('dock'),
    pane = document.querySelector('.pane');
  let from = null;
  size.restore(dock, pane);
  dragHandle(document.getElementById('resizer'), 'resizing', {
    move: (e) => size.dragPanel(e.clientX, e.clientY),
    end: () => size.keepPanel(panel),
    reset: size.resetPanel,
    key: (k) => size.panelKeyDown(k, panel),
  });
  dragHandle(document.getElementById('dockResizer'), 'dock-resizing', {
    start: (e) => (from = { y: e.clientY, h: dock.offsetHeight }),
    move: (e) => size.setDock(dock, pane, from.h + from.y - e.clientY), // dragging up makes the dock taller
    end: () => size.setDock(dock, pane, dock.offsetHeight, true),
    reset: () => size.resetDock(dock),
    key: (k) => size.dockKeyDown(dock, pane, k),
  });
}
