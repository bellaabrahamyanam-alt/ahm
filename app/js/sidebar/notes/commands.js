// What a notes list shows, and what its buttons do. o = { key, items, can, managed, fold, edit, del, after } (the callers of noteList).
import { legacy } from './legacy.js';
import { chips, NOTE_PAGE, noteView, pageButtons, range } from './logic/list.mjs';

const chosen = new Map(); // owner key -> what the reader chose: { lang, desc, page, open: Set of note ids }
const noteState = (key) =>
  chosen.get(key) || (chosen.set(key, { lang: '', desc: false, page: 0, open: new Set() }), chosen.get(key));

export function model(o) {
  const st = noteState(o.key),
    size = NOTE_PAGE,
    { langs, list, pages, from, shown } = noteView(o.items, st);
  return {
    shown: shown.map((n) => ({ ...n })), // a new row on every draw, so nothing added to a row (the delete question) stays
    tools: o.items.length > 1,
    chips: chips(o.items, langs, st.lang),
    desc: st.desc,
    fold: o.fold !== false,
    pager:
      list.length > size
        ? {
            range: range(from, list.length, size),
            first: st.page === 0,
            last: st.page === pages - 1,
            buttons: pageButtons(pages, st.page),
          }
        : null,
  };
}

export const node = (item, o) => legacy.node(item, o);

/** `nodes`: the notes on screen. Returns true when the list has to be drawn again. */
export function click(o, button, nodes) {
  const st = noteState(o.key),
    note = button.closest('[data-note]'),
    act = button.dataset.nact;
  if (act === 'edit') return void o.edit(note.dataset.nid);
  if (act === 'del') return void o.del(note.dataset.nid, note);
  if (act === 'lang') Object.assign(st, { lang: button.dataset.nlang, page: 0 });
  else if (act === 'sort') Object.assign(st, { desc: !st.desc, page: 0 });
  else if (act === 'page')
    st.page = Number(button.dataset.page ?? (button.dataset.npg === 'prev' ? st.page - 1 : st.page + 1));
  else if (act === 'more') st.open.has(note.dataset.nid) ? st.open.delete(note.dataset.nid) : st.open.add(note.dataset.nid);
  else if (act === 'fold') {
    const ids = nodes.map((n) => n.dataset.nid),
      all = ids.every((id) => st.open.has(id));
    ids.forEach((id) => (all ? st.open.delete(id) : st.open.add(id)));
  }
  return true;
}

/** Folds or opens the text of every note (not of a managed list: the place card has its own). */
export function fit(o, nodes) {
  if (o.managed) return;
  const st = noteState(o.key);
  nodes.forEach((a) => legacy.fit(a, st.open.has(a.dataset.nid)));
}
