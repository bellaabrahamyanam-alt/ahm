// One view for each element that holds a notes list. `noteList` draws it, `noteOpenIn` puts its form in.
import { createSignal, flush } from 'solid-js';
import * as cmd from './commands.js';
import { noteForm } from './form.commands.js';
import { legacy } from './legacy.js';

export function bridgeNotes(mount, mountForm) {
  window.noteForm = (o) => noteForm(o, mountForm);
  window.noteAsk = legacy.ask;
  /** Focus goes to the chosen language (the first field), or to the title when that pill is in the "+N" menu. */
  window.noteFocus = (f) => {
    (f.querySelector('.ahm-pill[aria-pressed="true"]:not([hidden])') || f.querySelector('[data-f="title"]')).focus();
    f.scrollIntoView({ block: 'nearest' });
  };
  /** Opens the form inside a notes list: in place of the edited note, or at the end for a new one. o.hide: elements that stay hidden until the view is drawn again. */
  window.noteOpenIn = (host, o) => {
    const f = window.noteForm(o);
    window.noteShow(host, f, o.note && o.note.id);
    (o.hide || []).forEach((el) => el && (el.hidden = true));
    window.noteFocus(f);
    return f;
  };
  const lists = new WeakMap(); // host element → its view
  const pending = new Map(); // host → what noteList asked for and is not drawn yet
  const nodesOf = (host) => [...host.querySelectorAll('[data-note]')];

  function draw(host, list) {
    const o = list.o;
    list.set({ model: cmd.model(o), form: null });
    flush();
    if (o.managed) o.after?.();
    else requestAnimationFrame(() => cmd.fit(o, nodesOf(host)));
  }

  function make(host, o) {
    const [value, set] = createSignal({ model: cmd.model(o), form: null });
    const list = { o, set, value };
    host.textContent = '';
    mount(host, value, (item) => cmd.node(item, list.o));
    list.root = () => !!host.firstChild;
    lists.set(host, list);
    host.addEventListener('click', (e) => {
      const button = e.target.closest('[data-nact]');
      if (button && host.contains(button) && cmd.click(list.o, button, nodesOf(host))) draw(host, list);
    });
    let width = 0;
    if (typeof ResizeObserver === 'function')
      new ResizeObserver(() => {
        if (host.clientWidth !== width && (width = host.clientWidth)) cmd.fit(list.o, nodesOf(host));
      }).observe(host);
    return list;
  }

  function drawPending(host) {
    const o = pending.get(host);
    if (!o) return;
    pending.delete(host);
    const list = lists.get(host) || make(host, o);
    list.o = o;
    draw(host, list);
  }
  // a list is often asked for from another view's effect, where Solid can neither start a view nor apply a change at
  // once: it is drawn right after, in a microtask
  window.noteList = (host, o) => {
    pending.set(host, o);
    queueMicrotask(() => drawPending(host));
  };
  /** Shows `node` (the form) in the list of `host`, in place of the note `id` or after the list. */
  window.noteShow = (host, node, id) => {
    drawPending(host);
    const list = lists.get(host);
    if (!list) return host.append(node);
    list.set((now) => ({ ...now, form: { node, at: id } }));
    flush();
  };
}
