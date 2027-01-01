// The note form: the frame, its state and Save | Cancel. o = { title, note, layers, checked, save(note, ids), cancel() }.
import { createSignal, flush } from 'solid-js';
import { formLegacy } from './form.legacy.js';
import { checkNote } from './logic/form.mjs';

export function noteForm(o, mount) {
  const frame = formLegacy.frame(o.title),
    model = formLegacy.model(o),
    typed = { title: model.title, lang: model.lang, text: model.text };
  const [state, setState] = createSignal({ errors: {} });
  mount(frame.body, model, state, (part) => Object.assign(typed, part));

  async function save() {
    frame.error('');
    const { note, errors } = checkNote({ ...typed, ...formLegacy.date(frame.body) }, formLegacy.codes());
    setState({ errors });
    flush();
    if (!note) return formLegacy.focusFirstBad(frame.body);
    frame.save.disabled = true;
    try {
      await o.save({ id: o.note && o.note.id, ...note }, formLegacy.ticked(frame.body));
    } catch (e) {
      frame.error(e.message);
      frame.save.disabled = false;
    }
  }
  frame.save.onclick = save;
  frame.cancel.onclick = () => o.cancel();
  frame.node.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation(); // the Escape of the page would close the whole card
    o.cancel();
  });
  return frame.node;
}
