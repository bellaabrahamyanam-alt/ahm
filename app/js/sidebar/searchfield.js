// The shared search field (sidebar domain).
// One search field used everywhere: an input plus a clear (✕) button that shows while there is text.
// Static fields are written in index.html as <div data-searchfield="id" data-placeholder="…"></div> and are replaced by a clone of <template id="t-ex-sfield">.
// The Explore search (#q) is static markup of its own (a label.ex-search with a [data-clearfor] button).
/** Shows the ✕ only for fields that have text. Call it after changing a field's value from code. */
function searchFieldSync() {
  document.querySelectorAll('[data-clearfor]').forEach((b) => {
    const i = document.getElementById(b.dataset.clearfor);
    b.hidden = !i || i.value === '';
  });
}
if (typeof kit !== 'undefined') {
  document.querySelectorAll('[data-searchfield]').forEach((el) => {
    const f = kit.tpl('t-ex-sfield'),
      i = f.querySelector('input');
    i.id = el.dataset.searchfield;
    i.placeholder = el.dataset.placeholder || '';
    i.setAttribute('aria-label', el.dataset.placeholder || 'Search');
    f.querySelector('[data-clearfor]').dataset.clearfor = i.id;
    el.replaceWith(f);
  });
}
document.addEventListener('input', (e) => {
  if (e.target.matches && e.target.matches('.field input[type="search"], .ex-search input[type="search"]')) searchFieldSync();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-clearfor]'),
    i = b && document.getElementById(b.dataset.clearfor);
  if (!i) return;
  i.value = '';
  i.dispatchEvent(new Event('input', { bubbles: true })); // the field's own handlers refilter
  i.focus();
});
