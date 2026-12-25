// The view state of the sidebar. Written only by sidebar/commands.js.
import { createStore } from 'solid-js';

export const [ui, setUi] = createStore({
  tab: 'explore',
  draw: null, // { ref, mode: 'new' | 'edit' | 'version', kind }
  version: 0, // bumped after every reload of data
  filters: { q: '', lang: '', sort: 'name', period: [null, null], types: {} },
});
