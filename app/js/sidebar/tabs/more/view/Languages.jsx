// The Languages card of More: the list every name and note language is chosen from. Only administrators add or edit.
import { For, Show } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { closeLanguage, openLanguage, saveLanguage, typeLanguage } from '../commands.js';
import { languageLine } from '../logic/dictionary.mjs';
import { languageForm, languageList } from '../store.js';
import { Loading } from './Loading.jsx';

export const LanguageLine = () => (
  <>
    {languageList()
      ? languageLine({ can: languageList().can, form: languageForm(), count: languageList().rows.length })
      : ''}
  </>
);

function Form() {
  let name;
  const form = () => languageForm();
  const open = (element) => queueMicrotask(() => (form()?.editing ? name : element)?.focus());
  return (
    <div class="mr-lgform">
      <h4 class="mr-cap">{form()?.editing ? 'Edit language' : 'New language'}</h4>
      <div class="mr-lgfields">
        {/* the code is what names and notes refer to, so it never changes */}
        <input
          id="lgCode"
          class="input input-sm"
          maxlength="8"
          placeholder="hy"
          aria-label="Language code"
          ref={open}
          value={form()?.code}
          readOnly={!!form()?.editing}
          onInput={(e) => typeLanguage({ code: e.target.value })}
        />
        <input
          id="lgName"
          class="input input-sm"
          placeholder="Name in English"
          aria-label="Name in English"
          ref={(el) => (name = el)}
          value={form()?.name}
          onInput={(e) => typeLanguage({ name: e.target.value })}
        />
        <input
          id="lgNative"
          class="input input-sm"
          placeholder="Name in the language itself"
          aria-label="Name in the language itself"
          value={form()?.native}
          onInput={(e) => typeLanguage({ native: e.target.value })}
        />
      </div>
      <div class="mr-bar2">
        <button
          type="button"
          id="lgAdd"
          class="btn btn-primary"
          disabled={!(form()?.code.trim() && form()?.name.trim())}
          onClick={saveLanguage}
        >
          Save
        </button>
        <button type="button" id="lgCancel" class="btn btn-neutral" onClick={closeLanguage}>
          Cancel
        </button>
      </div>
      <p id="lgErr" class="mr-err" role="alert">
        {form()?.message}
      </p>
    </div>
  );
}

export function Languages() {
  const can = () => !!languageList()?.can;
  const rows = () => languageList()?.rows ?? [];
  return (
    <Show when={languageList()} fallback={<Loading />}>
      <p id="lgIntro" class="mr-hint" hidden={!can()}>
        Every name and note uses one of these languages. Missing one? Ask an administrator.
      </p>
      <div id="lgHead" class="mr-thead" hidden={!rows().length}>
        <span>Code</span>
        <span>Name</span>
        <span>In the language</span>
      </div>
      <ul id="langList" class="list mr-rows">
        <For each={rows()}>
          {(row) => (
            <li class={['list-row mr-lrow', { 'mr-on': languageForm()?.editing === row.code }]}>
              <span class="mr-code">{row.code}</span>
              <span class="mr-lname">{row.name}</span>
              <span class="mr-native">{row.native}</span>
              <button
                type="button"
                class="ex-ib"
                data-lgedit={row.code}
                title={'Edit ' + row.name}
                aria-label={'Edit ' + row.name}
                hidden={!can()}
                onClick={() => openLanguage(row)}
              >
                <Icon class="ex-i" href="#mr-pencil" />
              </button>
            </li>
          )}
        </For>
      </ul>
      <p id="lgEmpty" class="mr-empty" hidden={!!rows().length}>
        <Show when={!can()}>
          <Icon class="mr-i" href="#mr-lock" />
        </Show>
        <span>No languages yet. (empty list)</span>
      </p>
      <div id="langAdmin" class="mr-admin" hidden={!can()}>
        <Show
          when={languageForm()}
          fallback={
            <button type="button" id="lgNew" class="btn btn-sm btn-outline ex-addname" onClick={() => openLanguage(null)}>
              <Icon class="mr-i" href="#mr-plus" />
              <span>Add language</span>
            </button>
          }
        >
          <Form />
        </Show>
      </div>
      <p id="lgRO" class="mr-hint" hidden={can()}>
        Only administrators can add a language. Missing one? Ask an administrator.
      </p>
    </Show>
  );
}
