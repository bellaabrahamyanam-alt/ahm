// The sizes a person can give the panel and the details dock.
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

/** Desktop: width in px. Phone: height in vh. `width`: of the window. */
export const panelSize = (v, { phone, width }) => (phone ? clamp(v, 25, 85) : clamp(v, 280, Math.min(720, width - 240)));
export const panelStep = (key, phone) =>
  ({ ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, ArrowUp: 1 }[key] ?? 0) * (phone ? 3 : 20);
/** Height of the dock in px; `pane`: the height of the list and the dock together. */
export const dockSize = (h, pane) => clamp(h, 120, Math.max(160, pane - 120));
export const dockStep = (key) => ({ ArrowUp: 24, ArrowDown: -24 }[key] ?? 0);
