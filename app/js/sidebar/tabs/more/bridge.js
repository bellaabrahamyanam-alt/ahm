// The mounts of the two dictionary cards and the names classic scripts call when the data changes.
import { renderCategories, renderLanguages } from './commands.js';

/** The body and the sub line of one fold of More: the fold itself is markup of index.html. */
const parts = (id, line) => {
  const card = document.getElementById(id);
  return { body: card.querySelector('.collapse-content'), line: document.getElementById(line) };
};

export function bridgeMore(mounts) {
  window.renderLangs = renderLanguages;
  window.renderCats = renderCategories;
  mounts.languages(parts('more-lang', 'lgSub'));
  mounts.categories(parts('more-cat', 'catSub'));
}
