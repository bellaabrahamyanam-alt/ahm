// The state of the shell.
import { createSignal, flush } from 'solid-js';

const [shell, setShell] = createSignal({ tab: 'explore', collapsed: false, periodOn: false, canTime: false });
export { shell };

export function change(part) {
  setShell((now) => ({ ...now, ...part }));
  flush();
}
