// The shared search field (sidebar domain).
// One search field used everywhere: an input plus a clear (✕) button that shows while there is text.
/** One search field (s1): a clone of <template id="t-ex-searchfield"> with the id, the placeholder and the label set. */
function searchField(id, placeholder, label) {
  const f = kit.tpl('t-ex-searchfield'),
    i = f.querySelector('input');
  i.id = id;
  i.placeholder = placeholder;
  i.setAttribute('aria-label', label || placeholder);
  f.querySelector('.clear').dataset.clearfor = id;
  return f;
}
/** Shows the ✕ only for fields that have text. Call it after changing a field's value from code. */
function searchFieldSync() {
  document.querySelectorAll('.clear[data-clearfor]').forEach((b) => {
    const i = document.getElementById(b.dataset.clearfor);
    b.hidden = !i || i.value === '';
  });
}
// static fields are written in index.html as <div data-searchfield="id" data-placeholder="…"></div>
document.querySelectorAll('[data-searchfield]').forEach((el) => {
  el.replaceWith(searchField(el.dataset.searchfield, el.dataset.placeholder));
});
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
