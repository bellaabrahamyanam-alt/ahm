// The list of layers with the search, the category and the count; the Add button.
import { createMemo, For } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { SearchField } from '../../../view/SearchField.jsx';
import { openForm } from '../commands.js';
import { categoryOptions, listView } from '../model.js';
import { setCategory, setQuery } from '../store.js';
import { LayerCard } from './LayerCard.jsx';

export function LayerList() {
  const list = createMemo(listView);
  const categories = createMemo(categoryOptions);
  return (
    <div id="ly-list-view" class="ly-view">
      <div id="lyInfo" class="alert alert-soft ly-info" role="note" hidden={list().open}>
        <Icon class="mr-i" href="#ly-info" />
        <span>
          A layer is a subset of the main map, for example one campaign. Places stay on the main map; use <b>Only</b> to
          isolate a layer or <b>Hide</b> to remove it.
        </span>
      </div>
      <div class="ly-find" onInput={(e) => e.target.id === 'lyQ' && setQuery(e.target.value)}>
        <SearchField id="lyQ" placeholder="Search layers…" label="Search layers" />
        <select id="lyCat" class="select ly-cat" aria-label="Category" onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          <For each={categories()}>
            {(c) => (
              <option value={c.id} selected={c.selected}>
                {c.name}
              </option>
            )}
          </For>
        </select>
      </div>
      <div data-state>{list().block}</div>
      <p id="lyCountLine" class="ly-count">
        <b id="lyCountN">{list().count}</b> <span id="lyCountT">{list().countText}</span>
      </p>
      {/* a double click must not select the name under the pointer (dragging still selects text) */}
      <ul id="lyList" class="ly-cards" onMouseDown={(e) => e.detail > 1 && e.preventDefault()}>
        <For each={list().rows}>{(id) => <LayerCard id={id} />}</For>
      </ul>
      <p id="lyEmpty" class="mr-empty" hidden={!list().empty}>
        <span id="lyEmptyT">{list().empty}</span>
      </p>
    </div>
  );
}

export const AddBar = () => (
  <div id="ly-add" class="ahm-pin">
    <button type="button" id="lyNew" class="btn btn-primary" onClick={() => openForm(null)}>
      <Icon class="mr-i" href="#mr-plus" />
      <span>Add layer</span>
    </button>
  </div>
);
