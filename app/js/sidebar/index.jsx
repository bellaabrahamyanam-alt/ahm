// Composes the sidebar tabs (frozen after T-131). No tab is converted yet: one hidden element shows that the view runs.
import { ui } from './store.js';

export const Sidebar = () => <span hidden data-ahm-ui={ui.tab} />;
