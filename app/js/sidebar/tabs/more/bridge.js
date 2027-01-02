// The mounts of the two dictionary cards and the names classic scripts call when the data changes.
import { renderRoute, setPoint } from './directions.commands.js';
import { renderCategories, renderLanguages, renderTypes } from './commands.js';

export function bridgeMore(mounts) {
  // the body and the sub line of one fold of More: the fold itself is markup of index.html
  const parts = (id, line) => ({
    body: document.getElementById(id).querySelector('.collapse-content'),
    line: document.getElementById(line),
  });
  window.renderLangs = renderLanguages;
  window.renderCats = renderCategories;
  window.renderTypes = renderTypes;
  window.renderRoute = renderRoute;
  window.setPt = setPoint;
  window.act = (action, point) => setPoint(action === 'from' ? 'a' : 'b', point); // the point card: 'from' | 'to'
  mounts.languages(parts('more-lang', 'lgSub'));
  mounts.categories(parts('more-cat', 'catSub'));
  mounts.types(parts('more-types', 'tySub'));
  mounts.directions(document.getElementById('more-route').querySelector('.collapse-content'));
  renderRoute();
}
