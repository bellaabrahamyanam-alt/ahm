// What the note form takes from the classic scripts: the shared form frame, the languages and the date reader.
export const formLegacy = {
  codes: () => languages.map((l) => l.code),
  /** What the fields start with. o = { note, layers, checked } (actions.js). */
  model(o) {
    const note = o.note,
      lang = note ? note.lang : document.getElementById('lang').value || 'en',
      langs = languages.map((l) => ({ code: l.code, name: langName(l.code), label: l.code }));
    if (lang && !langs.some((l) => l.code === lang)) langs.push({ code: lang, name: lang, label: lang });
    return {
      editing: !!note,
      lang,
      langs,
      title: note ? note.title : '',
      text: note ? (noteText[note.id] || note.text).trim() : '',
      date: note ? note.date : null,
      layers: (o.layers || []).map((l) => ({ id: l.id, name: l.name, checked: (o.checked || []).includes(l.id) })),
    };
  },
  /** The form with its pinned Save | Cancel bar and the error line under the fields. */
  frame(title) {
    const node = fields.form(title),
      body = node.querySelector('[data-body]'),
      error = kit.tpl('t-ex-pferr');
    body.after(error);
    return {
      node,
      body,
      error: (text) => (error.textContent = text),
      save: node.querySelector('[data-act="save"]'),
      cancel: node.querySelector('[data-act="cancel"]'),
    };
  },
  date(body) {
    try {
      return { date: fields.dateRead(body.querySelector('.ahm-date'), 'Note date'), dateError: '' };
    } catch (e) {
      return { date: null, dateError: e.message };
    }
  },
  ticked: (body) => [...body.querySelectorAll('[data-lylist] input:checked')].map((i) => i.value),
  focusFirstBad(body) {
    const bad = body.querySelector('[aria-invalid]');
    if (bad && bad.focus) bad.focus();
  },
};
