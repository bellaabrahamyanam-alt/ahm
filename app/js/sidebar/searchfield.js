// The shared search field (sidebar domain).
// One search field used everywhere: an input plus a clear (✕) button that shows while there is text.
/** A search field cloned from t-ex-search: an input plus a clear (✕) button that shows while there is text. */
function searchField(id, placeholder, label) {
  const n = kit.tpl('t-ex-search'),
    i = n.querySelector('input'),
    b = n.querySelector('button');
  i.id = id;
  i.placeholder = placeholder;
  i.setAttribute('aria-label', label || placeholder);
  b.dataset.clearfor = id;
  return n;
}
/** Shows the ✕ only for fields that have text. Call it after changing a field's value from code. */
function searchFieldSync() {
  document.querySelectorAll('[data-clearfor]').forEach((b) => {
    const i = document.getElementById(b.dataset.clearfor);
    b.hidden = !i || i.value === '';
  });
}
// static fields are written in index.html as <div data-searchfield="id" data-placeholder="…"></div>
if (typeof kit !== 'undefined')
  document.querySelectorAll('[data-searchfield]').forEach((el) => el.replaceWith(searchField(el.dataset.searchfield, el.dataset.placeholder)));
document.addEventListener('input', (e) => {
  if (e.target.matches && e.target.matches('input[type="search"]')) searchFieldSync();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-clearfor]'),
    i = b && document.getElementById(b.dataset.clearfor);
  if (!i) return;
  i.value = '';
  i.dispatchEvent(new Event('input', { bubbles: true })); // the field's own handlers refilter
  i.focus();
});
