// Entry of app/dist/ui.js (tools/build.js): composes and mounts the Solid views. It runs after app.min.js.
import { render } from '@solidjs/web';
import { Sidebar } from './sidebar/index.jsx';

render(() => <Sidebar />, document.body.appendChild(document.createElement('div')));
