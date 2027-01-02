// What the Languages and Categories cards say about their lists.
export const byName = (list, name) => [...list].sort((a, b) => name(a).localeCompare(name(b)));

export const languageLine = ({ can, form, count }) =>
  !can
    ? 'Read only'
    : form
      ? form.editing
        ? 'Edit a language'
        : 'Add a language'
      : count + (count === 1 ? ' language' : ' languages');

export const categoryLine = ({ can, open }) =>
  !can ? 'Read only' : open ? (open === 'new' ? 'Add a category' : 'Rename a category') : 'Groups for layers';
