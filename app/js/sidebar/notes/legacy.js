// What the notes list takes from the classic scripts: the shared note builder and the delete question.
export const legacy = {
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
  /** The delete question of a note: a small bar under the note itself (no modal). True on Delete, false on Cancel or Escape. */
  ask(row, text) {
    return new Promise((done) => {
      row.querySelector('.ex-ndel')?.remove();
      const bar = kit.tpl('t-ex-ndel');
      bar.querySelector('[data-t=text]').textContent = text;
      const end = (v) => {
        bar.remove();
        done(v);
      };
      bar.querySelector('[data-ok]').addEventListener('click', () => end(true));
      bar.querySelector('[data-no]').addEventListener('click', () => end(false));
      bar.addEventListener('keydown', (e) => e.key === 'Escape' && (e.stopPropagation(), end(false)));
      row.append(bar);
      bar.querySelector('[data-no]').focus();
    });
  },
};
