// Sidebar actions: the actions of the point card and the delete question of a note. The note list and form are notes/ (dist/ui.js).
// ---- directions: the card is tabs/more/ (dist/ui.js); its result lives here, with rt and rtInfo of layout.js ----
let rtRes = null; // { km, min } of the route that is drawn, or null
// ---- actions from the point card and the detail view ----
function act(a, p) {
  if (a === "from") window.setPt("a", p);
  else if (a === "to") window.setPt("b", p);
  else if (a === "add") newPlace(p);
  else if (a === "note") exNoteForm(null);
  else if (a === "editplace") editPlace(p);
}
// ---- the note form (s046, s067) and the notes list (s045): one of each for places, layers, borders, routes and rivers ----
const NOTE_PAGE = 3; // notes per page
const noteUi = new Map(); // owner key -> what the reader chose: { lang, desc, page, open: Set of note ids }
const noteState = (key) => noteUi.get(key) || (noteUi.set(key, { lang: "", desc: false, page: 0, open: new Set() }), noteUi.get(key));

/** Focus goes to the chosen language (the first field), or to the title when that pill is in the "+N" menu. */
function noteFocus(f) {
  (f.querySelector('.ahm-pill[aria-pressed="true"]:not([hidden])') || f.querySelector('[data-f="title"]')).focus();
  f.scrollIntoView({ block: "nearest" });
}
/** Opens the form inside a notes list: in place of the note that is edited, or at the end for a new one. o.hide = elements that stay hidden until the view is drawn again. */
function noteOpenIn(host, o) {
  const f = window.noteForm(o); // notes/form.commands.js
  window.noteShow(host, f, o.note && o.note.id); // notes/ (dist/ui.js)
  (o.hide || []).forEach((el) => el && (el.hidden = true));
  noteFocus(f);
  return f;
}

/** What the list shows (pure, tested in node): the notes of the chosen language, in the chosen order, and the ones of the chosen page. st is corrected when it points outside. */
function noteView(items, st, size = NOTE_PAGE) {
  const langs = [...new Set(items.map((n) => n.lang))];
  if (st.lang && !langs.includes(st.lang)) st.lang = "";
  const list = items.filter((n) => !st.lang || n.lang === st.lang);
  if (st.desc) list.reverse();
  const pages = Math.max(1, Math.ceil(list.length / size)),
    from = (st.page = Math.max(0, Math.min(st.page, pages - 1))) * size;
  return { langs, list, pages, from, shown: list.slice(from, from + size) };
}
/**
 * The notes of one owner (s045): language chips, sort, fold all, the notes of one page, the pager.
 * o = { key, items: [{ id, title, lang, when, text }] (oldest first), can, managed, fold, edit(id), del(id), after() }.
 * managed: the caller handles "Show more", edit and delete itself (the place card); otherwise this list does.
 */
/** The delete question of a note: a small bar under the note itself (no modal). Resolves true on Delete, false on Cancel or Escape. */
function noteAsk(row, text) {
  return new Promise((done) => {
    row.querySelector(".ex-ndel")?.remove();
    const bar = kit.tpl("t-ex-ndel");
    bar.querySelector("[data-t=text]").textContent = text;
    const end = (v) => {
      bar.remove();
      done(v);
    };
    bar.querySelector("[data-ok]").addEventListener("click", () => end(true));
    bar.querySelector("[data-no]").addEventListener("click", () => end(false));
    bar.addEventListener("keydown", (e) => e.key === "Escape" && (e.stopPropagation(), end(false)));
    row.append(bar);
    bar.querySelector("[data-no]").focus();
  });
}
