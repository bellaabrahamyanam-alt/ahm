// The mount of the tab and what the classic scripts reach it by. It runs before the data is loaded (ui.js, startApp).
import { flush } from 'solid-js';
import * as cmd from './commands.js';

export function bridge(mount, mountChips) {
  window.lyTab = { changed: cmd.changed, open: cmd.open, toggleMember: cmd.toggleMember };
  mount(document.getElementById('tab-layers'));
  mountChips(document.getElementById('lyActive'));
  document.getElementById('lang').addEventListener('input', () => window.lyRender());
  flush();
}
