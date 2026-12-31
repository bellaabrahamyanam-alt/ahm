// What the notes list takes from the classic scripts: the view of the list (actions.js) and the shared note builder.
export const legacy = {
  view: (items, state) => noteView(items, state),
  state: (key) => noteState(key),
  size: () => NOTE_PAGE,
  /** One note, with the edit and delete buttons for who may use them. A managed list is handled by its caller (data-ex). */
  node(n, o) {
    const a = fields.note({ title: n.title, lang: n.lang, when: n.when, text: n.text }, { managed: true });
    a.dataset.nid = n.id;
    a.lang = n.lang;
    a.querySelector('[data-more]').dataset[o.managed ? 'ex' : 'nact'] = 'more';
    if (o.can) {
      const tools = kit.tpl('t-ex-noteact');
      tools.querySelectorAll('button').forEach((x) => {
        x.dataset.id = n.id;
        if (!o.managed) {
          x.dataset.nact = x.dataset.ex === 'editnote' ? 'edit' : 'del';
          delete x.dataset.ex;
        }
      });
      a.querySelector('[data-actions]').append(tools);
    }
    return a;
  },
  fit: (node, open) => fields.noteFit(node, open),
};
