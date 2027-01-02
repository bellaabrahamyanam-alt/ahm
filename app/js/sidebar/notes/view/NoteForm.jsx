// The fields of the note form (s046, s067). An edit starts with the title, a new note with the language.
import { For, Show } from 'solid-js';
import { DateField } from '../../view/DateField.jsx';
import { TypePills } from '../../view/TypePills.jsx';

const Problem = (props) => (
  <Show when={props.text}>
    <p class="text-error ahm-hint" role="alert" data-field-error>
      {props.text}
    </p>
  </Show>
);
const bad = (error) => (error ? 'true' : undefined);

export function NoteForm(props) {
  const m = props.model;
  const errors = () => props.state().errors;
  const title = () => (
    <div data-g="title">
      <div class="ex-sec">Title</div>
      <input
        class={['input w-full', { 'input-error': !!errors().title }]}
        data-f="title"
        placeholder="Title"
        aria-label="Note title"
        aria-invalid={bad(errors().title)}
        value={m.title}
        onInput={(e) => props.type({ title: e.target.value })}
      />
      <Problem text={errors().title} />
    </div>
  );
  return (
    <div class="ex-nf">
      {m.editing ? title() : null}
      <div data-g="lang">
        <div class="ex-sec">Language</div>
        <div data-lang class={{ 'input-error': !!errors().lang }} aria-invalid={bad(errors().lang)}>
          <TypePills items={m.langs} value={m.lang} onPick={(lang) => props.type({ lang })} />
        </div>
        <Problem text={errors().lang} />
        <p class="ahm-hint">Language missing? Ask an administrator to add it (More › Languages).</p>
      </div>
      <div data-g="layers" hidden={!m.layers.length}>
        <div class="ex-sec">{'This note belongs to layers'}</div>
        <p class="ahm-hint">It is always visible in the general layer too.</p>
        <div class="ex-srcs" data-lylist>
          <For each={m.layers}>
            {(layer) => (
              <label class="ex-srcrow">
                <input
                  type="checkbox"
                  class="checkbox checkbox-sm checkbox-primary"
                  value={layer.id}
                  checked={layer.checked}
                />
                <span>
                  <b>{layer.name}</b>
                </span>
              </label>
            )}
          </For>
        </div>
      </div>
      <div data-g="date">
        <div class="ex-sec">Date (optional)</div>
        <div data-date class={{ 'input-error': !!errors().date }} aria-invalid={bad(errors().date)}>
          <DateField date={m.date} />
        </div>
        <Problem text={errors().date} />
      </div>
      {m.editing ? null : title()}
      <div data-g="text">
        <div class="ex-sec">Text</div>
        <textarea
          class={['textarea w-full', { 'textarea-error': !!errors().text }]}
          data-f="text"
          rows="6"
          placeholder="Note text"
          aria-label="Note text"
          aria-invalid={bad(errors().text)}
          value={m.text}
          onInput={(e) => props.type({ text: e.target.value })}
        />
        <Problem text={errors().text} />
      </div>
    </div>
  );
}
