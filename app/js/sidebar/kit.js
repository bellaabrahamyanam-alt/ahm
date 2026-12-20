// Template kit (foundation v2, docs/design-migration/02): the only way shared code touches markup.
// Markup lives in <template> elements of index.html; these functions clone them and fill them with text, values and attributes.
// Nothing here builds HTML from strings.
const kit = {
  /** A clone of the first element of <template id="id">. */
  tpl(id) {
    const t = document.getElementById(id);
    if (!t || !t.content) throw new Error('template not found: ' + id);
    return t.content.firstElementChild.cloneNode(true);
  },
  /** Sets [data-bind] by textContent and [data-value] by .value inside `el` (and on `el` itself). */
  fill(el, map) {
    for (const k of Object.keys(map)) {
      const v = map[k] === null || map[k] === undefined ? '' : String(map[k]);
      const hit = (attr, fn) => [...(el.matches(`[${attr}="${k}"]`) ? [el] : []), ...el.querySelectorAll(`[${attr}="${k}"]`)].forEach(fn);
      hit('data-bind', (n) => (n.textContent = v));
      hit('data-value', (n) => (n.value = v));
    }
    return el;
  },
  show(el, on) {
    el.hidden = !on;
    return el;
  },
  /** Delegated event: fn(event, matchedElement) when `selector` matches the target or an ancestor inside `root`. */
  on(root, event, selector, fn) {
    root.addEventListener(event, (e) => {
      const t = e.target.closest && e.target.closest(selector);
      if (t && root.contains(t)) fn(e, t);
    });
  },
  /** Makes the children of `container` match `items` (each { id, ... }): rows are cloned from template `tplId`, kept by data-id, reordered, and filled by fn(node, item). */
  list(container, items, tplId, fn) {
    const old = new Map([...container.children].filter((c) => c.dataset.id !== undefined).map((c) => [c.dataset.id, c]));
    const keep = new Set();
    for (const it of items) {
      const id = String(it.id);
      const node = old.get(id) || kit.tpl(tplId);
      node.dataset.id = id;
      fn(node, it);
      container.append(node); // appending an attached node moves it: the order follows `items`
      keep.add(id);
    }
    for (const [id, node] of old) if (!keep.has(id)) node.remove();
    return container;
  },
  /** The state block of a list or sheet: kind = empty | loading | error | down | readonly. retry (a function) adds the Retry button. */
  state(container, kind, text, retry) {
    const node = kit.tpl('t-state-' + kind);
    kit.fill(node, { text });
    const btn = node.querySelector('[data-retry]');
    if (btn) {
      btn.hidden = typeof retry !== 'function';
      if (typeof retry === 'function') btn.addEventListener('click', retry);
    }
    container.replaceChildren(node);
    return node;
  },
  /** Marks a field invalid with a message under it. */
  invalid(el, msg) {
    kit.clearField(el);
    el.classList.add(el.tagName === 'SELECT' ? 'select-error' : el.tagName === 'TEXTAREA' ? 'textarea-error' : 'input-error');
    el.setAttribute('aria-invalid', 'true');
    const p = kit.tpl('t-field-error');
    kit.fill(p, { msg });
    (el.closest('label.input, label.select') || el).after(p);
    return p;
  },
  clearField(el) {
    el.classList.remove('input-error', 'select-error', 'textarea-error');
    el.removeAttribute('aria-invalid');
    const n = (el.closest('label.input, label.select') || el).nextElementSibling;
    if (n && n.hasAttribute('data-field-error')) n.remove();
  },
  /** Removes every inline error inside `form`. */
  clear(form) {
    form.querySelectorAll('[aria-invalid]').forEach((el) => kit.clearField(el));
    form.querySelectorAll('[data-field-error]').forEach((n) => n.remove());
  },
};

// Every dropdown (<details class="dropdown">: year format, "+N" pickers) closes on a click outside it and on Escape; an
// Escape that closed one does nothing else. Capture phase, so a handler that stops a click cannot keep a menu open.
/** Closes the open dropdowns except `except`; returns how many it closed. */
const closeMenus = (except) => {
  const open = [...document.querySelectorAll('details.dropdown[open]')].filter((d) => d !== except);
  open.forEach((d) => (d.open = false));
  return open.length;
};
document.addEventListener('click', (e) => closeMenus(e.target.closest ? e.target.closest('details.dropdown') : null), true);
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenus() && e.stopImmediatePropagation(), true);

/** A dropdown that would be cut at the bottom of its panel opens upward when there is room above, or scrolls inside itself (the panel never moves). */
const fitMenu = (d) => {
  const m = d.querySelector('.ahm-menu');
  if (!m) return;
  d.classList.remove('ahm-up');
  m.style.maxHeight = m.style.overflowY = '';
  const bar = [...document.querySelectorAll('#side .ahm-pin')].find((b) => b.getClientRects().length > 0); // the pinned bar of the tab (it is fixed: no offsetParent)
  // every ancestor that clips (the tab body, the dock, the card) limits where the menu can be seen
  let top = 0,
    bottom = Math.min(window.innerHeight, bar ? bar.getBoundingClientRect().top : window.innerHeight);
  for (let a = d.parentElement; a && a !== document.body; a = a.parentElement) {
    const c = getComputedStyle(a);
    if (c.overflowY === 'visible' || c.display === 'contents' || !a.getClientRects().length) continue;
    const b = a.getBoundingClientRect();
    (top = Math.max(top, b.top)), (bottom = Math.min(bottom, b.bottom));
  }
  const r = m.getBoundingClientRect(),
    dr = d.getBoundingClientRect(),
    below = bottom - 8 - r.top,
    above = dr.top - 4 - (top + 8);
  if (r.bottom <= bottom - 8) return;
  if (above >= r.height) d.classList.add('ahm-up');
  else if (above > below) (d.classList.add('ahm-up'), (m.style.maxHeight = Math.max(120, above) + 'px'), (m.style.overflowY = 'auto'));
  else (m.style.maxHeight = Math.max(120, below) + 'px'), (m.style.overflowY = 'auto'); // no room: the menu scrolls inside itself, the panel does not move
};
document.addEventListener('toggle', (e) => e.target.matches && e.target.matches('details.dropdown[open]') && fitMenu(e.target), true);
// The pinned bar of a form is fixed to the bottom of the panel: it needs the panel's left edge, width and bottom edge.
const side = document.getElementById('side');
if (side && typeof ResizeObserver === 'function') {
  const sync = () => {
    const r = side.getBoundingClientRect(), s = document.documentElement.style;
    s.setProperty('--pin-l', r.left + 'px');
    s.setProperty('--pin-w', r.width + 'px'); // not --side-w: layout.js owns that one (the width the panel asks for)
    s.setProperty('--pin-b', Math.max(0, window.innerHeight - r.bottom) + 'px');
    side.dataset.w = r.width < 330 ? 'xs' : r.width < 440 ? 's' : 'm'; // a narrow panel: tighter tabs and header (CSS [data-w])
  };
  new ResizeObserver(sync).observe(side);
  window.addEventListener('resize', sync);
  sync();
}
