// What a note must have before it is saved. The errors are listed in the order of the fields.
export function checkNote({ title, lang, text, date, dateError }, languages) {
  const errors = {};
  if (!languages.includes(lang))
    errors.lang = `The language “${lang || '?'}” is not in the list. Ask an administrator to add it.`;
  if (!title.trim()) errors.title = 'A note needs a title.';
  if (dateError) errors.date = dateError; // the date is optional: null when it is unknown
  if (!text.trim()) errors.text = 'Write the note text.';
  return {
    errors,
    note: Object.keys(errors).length ? null : { lang, title: title.trim(), date, text: text.trim() },
  };
}
