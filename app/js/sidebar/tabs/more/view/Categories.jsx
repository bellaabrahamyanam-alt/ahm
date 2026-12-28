// The Categories card of More: what the layers are grouped by. Administrators add and rename (frames s021, s041, s093).
import { For, Show } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { addName, checkNames, closeCategory, fillNames, openCategory, saveCategory } from '../commands.js';
import { categoryLine } from '../logic/dictionary.mjs';
import { categoryForm, categoryList } from '../store.js';

export const CategoryLine = () => (
  <>
    {categoryList() ? categoryLine({ can: categoryList().can, open: categoryForm()?.open }) : 'Groups for layers'}
  </>
);

/** One opening of the editor: the name rows are the shared builder's. */
function Form(props) {
  let names;
  return (
    <div class="mr-catform">
      <h4 class="mr-cap">{props.form.caption}</h4>
      <div
        id="catForm"
        class="mr-namelist"
        data-names
        ref={(el) => {
          names = el;
          queueMicrotask(() => {
            fillNames(el, props.form.names);
            checkNames(el);
          });
        }}
        onInput={() => checkNames(names)}
        onClick={() => setTimeout(() => names.isConnected && checkNames(names))}
      />
      <button type="button" class="btn btn-sm btn-outline ex-addname" data-act="addname" onClick={() => addName(names)}>
        <Icon class="mr-i" href="#mr-plus" />
        <span>Add another name</span>
      </button>
      <div class="mr-bar2">
        <button
          type="button"
          id="catSave"
          class="btn btn-primary"
          disabled={!categoryForm()?.valid}
          onClick={() => saveCategory(names)}
        >
          Save
        </button>
        <button type="button" id="catCancel" class="btn btn-neutral" onClick={closeCategory}>
          Cancel
        </button>
      </div>
      <p id="catErr" class="mr-err" role="alert">
        {categoryForm()?.message}
      </p>
    </div>
  );
}

export function Categories() {
  const can = () => !!categoryList()?.can;
  const rows = () => categoryList()?.rows ?? [];
  // the editor is built anew only when another category (or a new one) is opened
  return (
    <>
      <ul id="catList" class="list mr-rows">
        <For each={rows()}>
          {(row) => (
            <li class={['list-row mr-crow', { 'mr-on': categoryForm()?.open === row.id }]}>
              <span class="mr-cname">
                <span class="mr-lname">{row.name}</span>
                <span class="mr-hint" hidden={can()}>
                  {row.all}
                </span>
              </span>
              <button
                type="button"
                class="ex-ib"
                data-lyact="editcat"
                data-cid={row.id}
                title={'Rename ' + row.name}
                aria-label={'Rename ' + row.name}
                hidden={!can()}
                onClick={() => openCategory(row.id)}
              >
                <Icon class="ex-i" href="#mr-pencil" />
              </button>
            </li>
          )}
        </For>
      </ul>
      <p id="catEmpty" class="mr-empty" hidden={!categoryList() || !!rows().length}>
        <span>No categories yet. (empty list)</span>
      </p>
      <div id="catAdmin" class="mr-admin" hidden={!can()}>
        <Show
          when={categoryForm()?.open}
          keyed
          fallback={
            <button type="button" id="catAdd" class="btn btn-sm btn-outline ex-addname" onClick={() => openCategory()}>
              <Icon class="mr-i" href="#mr-plus" />
              <span>Add category</span>
            </button>
          }
        >
          <Form form={categoryForm()} />
        </Show>
      </div>
      <p id="catRO" class="mr-hint" hidden={can()}>
        Only administrators can add a category. Missing one? Ask an administrator.
      </p>
    </>
  );
}
