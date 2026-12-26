// The one view of a list tab: the state picks what is shown (logic/view.mjs, docs/15). A tab gives its own state,
// kind and slots; a slot is a function that returns a view.
//   state, kind, data   what viewOf reads; `data` is { canEdit }
//   slots.list          stays in the page and is hidden under the other views, so its fields keep what was typed
//   slots.adding/draw/form, footers.add/card/draw/form   rebuilt each time they come on screen
import { createMemo, Match, Show, Switch } from 'solid-js';
import { viewOf } from '../logic/view.mjs';

export function Tab(props) {
  const view = createMemo(() => viewOf(props.state, props.kind, props.data ?? { canEdit: false }));
  const main = (name) => view().main === name && !!props.slots[name];
  const footer = (name) => view().footer === name && !!props.footers?.[name];
  return (
    <>
      <Show when={props.slots.list}>
        <div class="ahm-contents" style={{ display: 'contents' }} hidden={view().main !== 'list'}>
          {props.slots.list()}
        </div>
      </Show>
      <Switch>
        <Match when={main('adding')}>{props.slots.adding()}</Match>
        <Match when={main('draw')}>{props.slots.draw()}</Match>
        <Match when={main('form')}>{props.slots.form()}</Match>
      </Switch>
      <Switch>
        <Match when={footer('add')}>{props.footers.add()}</Match>
        <Match when={footer('card')}>{props.footers.card()}</Match>
        <Match when={footer('draw')}>{props.footers.draw()}</Match>
        <Match when={footer('form')}>{props.footers.form()}</Match>
      </Switch>
    </>
  );
}
