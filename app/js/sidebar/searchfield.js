// The shared search field (sidebar domain).
// One search field used everywhere: a magnifier, an input and a clear (✕) button that shows while there is text.
/** One search field: the box of the Explore filter bar with the id, the placeholder and the label set; opts.required for a field in a form. */
function searchField(id, placeholder, label, opts = {}) {
  const box = kit.tpl('t-search'),
    f = kit.tpl('t-ex-searchfield'),
    i = f.querySelector('input');
  i.id = id;
  i.placeholder = placeholder;
  i.required = !!opts.required;
  i.setAttribute('aria-label', label || placeholder);
  f.querySelector('.clear').dataset.clearfor = id;
  box.append(f);
  return box;
}
/** Shows the ✕ only for fields that have text. Call it after changing a field's value from code. */
function searchFieldSync() {
  document.querySelectorAll('.clear[data-clearfor]').forEach((b) => {
    const i = document.getElementById(b.dataset.clearfor);
    b.hidden = !i || i.value === '';
  });
}
// fields are written in index.html (in a template too) as <div data-searchfield="id" data-placeholder="…" data-label="…" data-required></div>
/** Turns every such placeholder inside root (a page, or a clone of a template) into a search field; returns root. */
function searchFieldsIn(root) {
  root.querySelectorAll('[data-searchfield]').forEach((el) => {
    el.replaceWith(searchField(el.dataset.searchfield, el.dataset.placeholder, el.dataset.label, { required: 'required' in el.dataset }));
  });
  return root;
}
searchFieldsIn(document);
document.addEventListener('input', (e) => {
  if (e.target.matches && e.target.matches('.field input[type="search"]')) searchFieldSync();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.clear[data-clearfor]'),
    i = b && document.getElementById(b.dataset.clearfor);
  if (!i) return;
  i.value = '';
  i.dispatchEvent(new Event('input', { bubbles: true })); // the field's own handlers refilter
  i.focus();
});
