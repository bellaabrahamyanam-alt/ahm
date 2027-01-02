// Shared form fields (foundation v2, docs/design-migration/02). Markup = <template>s in the templates region of index.html (daisyUI classes);
// this file clones them and fills them with text, values and attributes. It never builds markup from strings.
// Values are the same as before: dates are the date object of core/dates.js, names are [{lang,name,date_from,date_to}], styles are {color, style}.
let fieldsSeq = 0;
const fieldsEl = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

/** Which pills fit in a row. widths = natural width of each pill, avail = row width, plusW = width of the "+N" button, sel = index that must stay visible (or -1).
 *  All fit -> no "+N". Otherwise as many as fit beside "+N"; the selected one replaces the last visible pill. Pure: tested in node. */
function pillFit(widths, avail, plusW, sel, gap = 6) {
  const n = widths.length,
    all = widths.reduce((a, w) => a + w, 0) + gap * Math.max(0, n - 1);
  if (all <= avail) return { shown: widths.map((_, i) => i), more: 0 };
  let used = plusW;
  const shown = [];
  for (let i = 0; i < n; i++) {
    if (used + gap + widths[i] > avail) break;
    used += gap + widths[i];
    shown.push(i);
  }
  if (sel >= 0 && !shown.includes(sel)) {
    while (shown.length && used + gap + widths[sel] > avail) used -= gap + widths[shown.pop()];
    shown.push(sel);
  }
  return { shown, more: n - shown.length };
}

const DF_MODES = { none: 'Unknown', exact: 'Exact', approx: 'Approx.', range: 'Range' };
// the format menu (prototype s47): formats grouped by precision; every DATE_FORMATS id exactly once
const DF_FORMAT_GROUPS = [
  ['Full date', ['ymd', 'dmy', 'mdy', 'dmony']],
  ['Month', ['mony']],
  ['Year and coarser', ['y', 'c', 'm']],
];
let fieldsSwatchSeq = 0;
const fields = {
  // ---------- the layers of an item, one for every tab (the Explore card) ----------
  /** items / free = [{ id, name, color }] the item is in / could join; o = { can, label, onOpen, onLeave, onAdd }. */
  layerSection(items, free, o) {
    const n = kit.tpl('t-lysec'),
      chips = n.querySelector('[data-lychips]');
    kit.fill(n, { label: o.label || 'Layers' });
    for (const ly of items) {
      const c = kit.tpl('t-ex-lychip');
      kit.fill(c, { label: ly.name });
      c.dataset.lid = ly.id;
      c.querySelector('[data-dot]').style.setProperty('--c', ly.color || 'var(--ahm-muted)');
      c.querySelector('[data-ex="golayer"]').addEventListener('click', () => o.onOpen(ly.id));
      const x = c.querySelector('[data-ex="leave"]');
      x.hidden = !o.can;
      x.addEventListener('click', () => o.onLeave(ly.id));
      chips.append(c);
    }
    n.querySelector('[data-nolayer]').hidden = items.length > 0;
    const add = n.querySelector('[data-addto]');
    add.hidden = !o.can; // with no other layer the menu says so
    if (!add.hidden) add.replaceChildren(fields.addToLayer(free, o.onAdd));
    return n;
  },
  // ---------- the visibility control of Layers, one for every tab: Show | Only | Hide (Only where it means something) ----------
  /** o = { name, value, only (offer "Only"), id (put on every radio as data-vis), labels } */
  tri(o) {
    const defs = { show: ['#ly-eye', 'Show on the map'], only: ['#ly-only', 'Only: show on the map only this'], hide: ['#ly-hide', 'Hide: do not show on the map'] },
      host = kit.tpl('t-tri');
    host.setAttribute('aria-label', o.label || 'Show on the map');
    for (const v of o.only ? ['show', 'only', 'hide'] : ['show', 'hide']) {
      const seg = kit.tpl('t-tri-seg'),
        r = seg.querySelector('input');
      Object.assign(r, { name: o.name, value: v, checked: v === o.value });
      r.setAttribute('aria-label', defs[v][1]);
      if (o.id !== undefined) r.dataset.vis = o.id;
      seg.title = (o.titles && o.titles[v]) || defs[v][1];
      seg.querySelector('use').setAttribute('href', defs[v][0]);
      host.append(seg);
    }
    return host;
  },
  // ---------- colour and look, one for every tab (the Routes editor) ----------
  /** Swatch radios into host. o = { color, colors, name, custom (id of a "custom colour" input), disabled }. */
  swatches(host, o = {}) {
    const color = String(o.color || '').toLowerCase(),
      colors = o.colors || UI_SWATCHES,
      name = o.name || `ahm-sw${++fieldsSwatchSeq}`;
    const nodes = colors.map((x) => {
      const w = kit.tpl('t-sw'),
        i = w.querySelector('input');
      w.style.setProperty('--c', x);
      Object.assign(i, { name, value: x, checked: x.toLowerCase() === color, disabled: !!o.disabled });
      i.setAttribute('aria-label', 'Colour ' + x);
      return w;
    });
    if (o.custom) {
      const w = kit.tpl('t-sw-custom'),
        i = w.querySelector('input');
      Object.assign(i, { id: o.custom, value: color || colors[0], disabled: !!o.disabled });
      w.classList.toggle('ahm-on', !!color && !colors.some((x) => x.toLowerCase() === color));
      nodes.push(w);
    }
    host.replaceChildren(...nodes);
  },
  /** The Look block of a card: colour, opacity, width, show name. Ids and the radio name start with o.prefix. */
  look(o) {
    const n = kit.tpl('t-look'),
      q = (k) => n.querySelector(`[data-${k}]`),
      id = (el, name) => (el.id = o.prefix + name),
      op = q('op'),
      wd = q('wd'),
      lb = q('lb');
    fields.swatches(q('swatches'), { color: o.color, name: o.prefix + 'Sw', custom: o.prefix + 'Color', disabled: o.disabled });
    kit.fill(n, { opLabel: o.opLabel || 'Opacity' });
    id(op, 'Op');
    id(q('opout'), 'OpVal');
    id(wd, 'Width');
    id(q('wdout'), 'WidthVal');
    id(lb, 'Label');
    op.min = o.minOpacity ?? 0.1;
    op.value = o.opacity;
    q('opout').value = Math.round(o.opacity * 100) + '%';
    q('widthrow').hidden = o.width === null;
    if (o.width !== null) wd.value = o.width;
    q('wdout').value = Number(wd.value) + ' px';
    lb.checked = !!o.label;
    op.disabled = wd.disabled = lb.disabled = !!o.disabled;
    return n;
  },
  // ---------- "Add to a layer", one for every tab (the Routes button) ----------
  /** layers = [{ id, name, color? }] that do not have the item yet; onPick(id). Returns the <details>. */
  addToLayer(layers, onPick) {
    const d = kit.tpl('t-addly'),
      menu = d.querySelector('[data-menu]');
    d.querySelector('[data-none]').hidden = layers.length > 0;
    for (const ly of layers) {
      const li = kit.tpl('t-addly-item'),
        b = li.querySelector('button');
      kit.fill(li, { label: ly.name });
      b.dataset.lid = ly.id;
      li.querySelector('[data-dot]').style.setProperty('--c', ly.color || 'var(--ahm-muted)'); // a layer without a colour has the grey dot
      b.addEventListener('click', (e) => {
        e.stopPropagation(); // the card's own click handlers must not act on it
        d.open = false;
        onPick(ly.id);
      });
      menu.append(li);
    }
    return d;
  },
  /** Turns a native <select> into the one dropdown of the sidebar: the select stays (value, options and "change" work as before, it is only
   *  hidden), a button and the grey menu are drawn after it and follow it. */
  dropdown(sel) {
    if (sel._dd) return sel._dd;
    const d = kit.tpl('t-select'),
      menu = d.querySelector('[data-menu]'),
      render = () => {
        const cur = sel.options[sel.selectedIndex];
        kit.fill(d, { text: cur ? cur.textContent : '' });
        d.classList.toggle('ahm-select-placeholder', !cur || cur.value === '');
        menu.replaceChildren(
          ...[...sel.options].map((o) => {
            const li = document.createElement('li'),
              b = document.createElement('button');
            b.type = 'button';
            b.textContent = o.textContent;
            b.dataset.v = o.value;
            b.classList.toggle('menu-active', o.selected);
            b.disabled = o.disabled;
            li.append(b);
            return li;
          }),
        );
        d.querySelector('summary').toggleAttribute('aria-disabled', sel.disabled);
      };
    kit.on(menu, 'click', 'button[data-v]', (e, b) => {
      d.open = false;
      if (sel.value !== b.dataset.v) {
        sel.value = b.dataset.v;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      render();
    });
    new MutationObserver(render).observe(sel, { childList: true, subtree: true, attributes: true });
    sel.addEventListener('change', render);
    sel.classList.add('ahm-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    sel.after(d);
    sel._dd = d;
    render();
    return d;
  },
  // ---------- date field (s047, s048) ----------
  /** date = null (unknown) or { fmt, ts, mode, ts_to }; opts { modes, names, fmt, blank }. blank: only one mode is offered and
   *  an empty field means "not set" (the period filter). */
  date(date, opts = {}) {
    const node = kit.tpl('t-date'),
      modes = opts.modes || ['none', 'exact', 'approx', 'range'],
      names = Object.assign({}, DF_MODES, opts.names),
      id = ++fieldsSeq;
    node.dataset.mode = date ? date.mode : opts.blank ? modes[0] : 'none';
    if (opts.blank) node.dataset.blank = '1';
    node.dataset.fmt = date ? date.fmt : opts.fmt || 'y';
    const box = node.querySelector('[data-modes]');
    for (const m of modes) {
      const r = kit.tpl('t-date-mode');
      r.name = 'dm' + id;
      r.value = m;
      r.checked = m === node.dataset.mode;
      r.setAttribute('aria-label', names[m]);
      box.append(r);
    }
    const menu = node.querySelector('[data-menu]');
    for (const [title, ids] of DF_FORMAT_GROUPS) {
      menu.append(kit.fill(kit.tpl('t-menu-title'), { title }));
      for (const f of ids) {
        const li = kit.tpl('t-fmt-item');
        kit.fill(li, { label: dateFormat(f).label, example: dateFormat(f).example });
        li.querySelector('[data-fmt]').dataset.fmt = f;
        menu.append(li);
      }
    }
    fields._dateBody(node, date && date.ts, date && date.ts_to);
    fields._dateSync(node);
    node.addEventListener('change', (e) => {
      if (e.target.name === 'dm' + id) {
        const keep = fields._dateTry(node);
        node.dataset.mode = e.target.value;
        fields._dateBody(node, keep && keep.ts, keep && keep.mode === 'range' ? keep.ts_to : null);
      }
      fields._dateSync(node);
    });
    node.addEventListener('input', () => fields._dateSync(node));
    node.addEventListener('click', (e) => {
      const f = e.target.closest('.ahm-menu [data-fmt]'); // the root carries data-fmt too: only a click on a menu item is a format pick
      if (f) {
        node.querySelector('details').open = false;
        fields.dateSetFmt(node, f.dataset.fmt);
        return;
      }
      const era = e.target.closest('[data-era]');
      if (era) fields._dateSync(node);
    });
    return node;
  },
  /** Switches the format, keeps what was typed, and sends `change`. */
  dateSetFmt(node, fmt) {
    const keep = fields._dateTry(node);
    node.dataset.fmt = fmt;
    fields._dateBody(node, keep && keep.ts, keep && keep.mode === 'range' ? keep.ts_to : null);
    fields._dateSync(node);
    node.dispatchEvent(new Event('change', { bubbles: true }));
  },
  /** What was typed, in the format it was typed in; null when unreadable or Unknown. */
  _dateTry(node) {
    try {
      return fields.dateRead(node, 'Date');
    } catch (e) {
      return null;
    }
  },
  _dateBody(node, ts, tsTo) {
    const body = node.querySelector('[data-body]'),
      mode = node.dataset.mode,
      fmt = node.dataset.fmt,
      F = dateFormat(fmt);
    body.replaceChildren();
    if (mode === 'none') return;
    const one = (t, label) => {
      const g = kit.tpl('t-date-group'),
        f = t === null || t === undefined ? {} : dateFromTs(fmt, t),
        q = (k) => g.querySelector(`[data-f="${k}"]`);
      kit.fill(g, { label: label || '', word: F.word || '' });
      kit.show(g.querySelector('.ahm-hint'), !!label);
      q('d').hidden = !F.fields.includes('d');
      q('y').hidden = !F.fields.includes('y');
      q('n').hidden = !F.fields.includes('n');
      q('m').hidden = !(F.fields.includes('m') && !F.monthName);
      q('mname').hidden = !(F.fields.includes('m') && F.monthName);
      MONTHS.forEach((n, i) => {
        const o = fieldsEl('option', '', n);
        o.value = String(i + 1);
        q('mname').append(o);
      });
      if (F.fields.includes('n')) q('n').max = fmt === 'c' ? 1000 : 100;
      for (const k of ['d', 'y', 'n']) q(k).value = f[k] ?? '';
      q('m').value = f.m ?? '';
      q('mname').value = String(f.m ?? 1);
      const idn = 'era' + ++fieldsSeq;
      g.querySelectorAll('[data-era]').forEach((r) => {
        r.name = idn;
        r.checked = r.dataset.era === (f.era || 'CE');
      });
      return g;
    };
    if (mode === 'range') body.append(one(ts, 'From'), one(tsTo, 'To'));
    else body.append(one(ts));
  },
  /** Mode and format pieces that follow the state: the format label, the ticked format, the preview line (red when unreadable). */
  _dateSync(node) {
    kit.fill(node, { fmt: dateFormat(node.dataset.fmt).label });
    node.querySelectorAll('[data-fmt]').forEach((b) => b.classList.toggle('menu-active', b.dataset.fmt === node.dataset.fmt));
    let text = '',
      bad = false;
    try {
      const d = fields.dateRead(node, 'Date');
      text = d ? dateText(d) : '';
    } catch (e) {
      text = node.querySelector('[data-body] input:not(:placeholder-shown)') ? e.message : '';
      bad = !!text;
    }
    const p = node.querySelector('[data-bind="preview"]');
    p.textContent = text;
    p.classList.toggle('text-error', bad);
  },
  /** The date object, or null when Unknown; throws a readable Error. */
  dateRead(node, what = 'Date') {
    const mode = node.dataset.mode,
      fmt = node.dataset.fmt;
    if (mode === 'none') return null;
    if (node.dataset.blank && ![...node.querySelectorAll('[data-body] input[type="number"]')].some((i) => !i.hidden && (i.value || i.validity?.badInput))) return null;
    const ts = (g) => {
      const v = (k) => {
        const e = g.querySelector(`[data-f="${k}"]`);
        return e && !e.hidden ? e.value : undefined;
      };
      const era = g.querySelector('[data-era]:checked');
      try {
        return dateToTs(fmt, { era: era ? era.dataset.era : 'CE', y: v('y'), m: v('m') ?? v('mname'), d: v('d'), n: v('n') });
      } catch (e) {
        throw Error(`${what}: ${e.message}`);
      }
    };
    const g = node.querySelectorAll('.ahm-date-g');
    return dateClean({ fmt, mode, ts: ts(g[0]), ts_to: mode === 'range' ? ts(g[1]) : null }, what);
  },
  /** Like dateRead, never throws: an unreadable field is marked and counts as Unknown. */
  dateSafe(node) {
    try {
      const d = fields.dateRead(node, 'Date');
      node.classList.remove('ahm-bad');
      return d;
    } catch (e) {
      node.classList.add('ahm-bad');
      return null;
    }
  },

  // ---------- pills: one value, "+N" picker (s056-s058) ----------
  /** items [{code, name}], cur = the chosen code. The node's dataset.value holds the value; a click sends `change`. */
  pills(items, cur, opts = {}) {
    const node = kit.tpl('t-pills'),
      row = node.querySelector('[data-pills]'),
      more = node.querySelector('.ahm-more'),
      menu = node.querySelector('[data-menu]'),
      list = items.slice();
    if (cur && !list.some((i) => i.code === cur)) list.push({ code: cur, name: cur });
    node.dataset.value = cur || '';
    const name = `pl${++fieldsSeq}`;
    const pillEls = list.map((it) => {
      const b = kit.tpl('t-pill');
      kit.fill(b, { code: opts.label ? opts.label(it) : it.code });
      b.dataset.code = it.code;
      b.title = it.name;
      row.append(b);
      return b;
    });
    list.forEach((it) => {
      const li = kit.tpl('t-pill-opt'),
        r = li.querySelector('input');
      r.name = name;
      r.value = it.code;
      kit.fill(li, { pcode: it.code, pname: it.name }); // code and name: the row of a name must not overwrite them (it fills [data-bind=name])
      menu.append(li);
    });
    const set = (code) => {
      node.dataset.value = code;
      pillEls.forEach((b) => {
        b.classList.toggle('btn-primary', b.dataset.code === code);
        b.setAttribute('aria-pressed', String(b.dataset.code === code));
      });
      menu.querySelectorAll('input').forEach((r) => (r.checked = r.value === code));
      fields.fit(node);
    };
    kit.on(row, 'click', '[data-code]', (e, b) => {
      set(b.dataset.code);
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
    menu.addEventListener('change', (e) => {
      e.stopPropagation();
      more.open = false;
      set(e.target.value);
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
    node._set = set;
    node._pills = pillEls;
    set(cur || '');
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => fields.fit(node)).observe(node);
    return node;
  },
  /** Shows as many pills as fit; the "+N" button lists the others. Needs the node to be in the page. */
  /** For view/TypePills.jsx: which pills fit is measured on the first size and on every change of it. */
  watchFit(node, pills) {
    node._pills = pills;
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => fields.fit(node)).observe(node);
  },
  fit(node) {
    const pills = node._pills,
      more = node.querySelector('.ahm-more'),
      avail = node.clientWidth;
    if (!avail) return;
    pills.forEach((b) => (b.hidden = false));
    kit.show(more, true);
    const plusW = (kit.fill(more, { more: '+' + pills.length }), more.offsetWidth);
    const r = pillFit(pills.map((b) => b.offsetWidth), avail, plusW, pills.findIndex((b) => b.dataset.code === node.dataset.value));
    pills.forEach((b, i) => (b.hidden = !r.shown.includes(i)));
    kit.show(more, r.more > 0);
    kit.fill(more, { more: '+' + r.more });
    node.querySelectorAll('[data-menu] li').forEach((li, i) => (li.hidden = r.shown.includes(i)));
  },
  /** Type pills: items [{code, name}] -> the same node as pills. */
  typePills: (items, cur) => fields.pills(items, cur, { label: (i) => i.name }),

  // ---------- language filter (s055) ----------
  /** items [{code, name, count}], selected = array of codes. Top languages are chips, the rest are in a checkbox picker with Clear and Done. Sends `change`; node.selected() gives the codes. */
  langFilter(items, selected, top = 4) {
    const node = kit.tpl('t-lang-filter'),
      row = node.querySelector('[data-pills]'),
      more = node.querySelector('.ahm-more'),
      menu = node.querySelector('[data-menu]'),
      sel = new Set(selected),
      ranked = items.slice().sort((a, b) => b.count - a.count);
    row.classList.remove('ahm-wrap'); // one row only: what does not fit goes to "+N"
    let hiddenCodes = new Set();
    const chips = [],
      lis = [];
    const draw = () => {
      chips.forEach((b) => b.classList.toggle('btn-primary', sel.has(b.dataset.code)));
      menu.querySelectorAll('input').forEach((c) => (c.checked = sel.has(c.value)));
      const hid = hiddenCodes.size,
        on = [...sel].filter((c) => hiddenCodes.has(c)).length;
      kit.fill(more, { more: on ? `+${hid} · ${on}` : '+' + hid });
    };
    const fit = () => {
      const avail = node.clientWidth;
      let shown = ranked.map((_, i) => i);
      if (avail) {
        chips.forEach((b) => (b.hidden = false));
        kit.show(more, true);
        kit.fill(more, { more: '+' + ranked.length });
        shown = pillFit(chips.map((b) => b.offsetWidth), avail - 1, more.offsetWidth, -1).shown;
      } else shown = shown.slice(0, top);
      hiddenCodes = new Set(ranked.filter((_, i) => !shown.includes(i)).map((r) => r.code));
      chips.forEach((b, i) => (b.hidden = !shown.includes(i)));
      lis.forEach((li, i) => (li.hidden = shown.includes(i)));
      kit.show(more, hiddenCodes.size > 0);
      draw();
    };
    for (const it of ranked) {
      const b = kit.tpl('t-pill');
      kit.fill(b, { code: `${it.name} ${it.count}` });
      b.dataset.code = it.code;
      row.append(b);
      chips.push(b);
      const li = kit.tpl('t-pill-check');
      li.querySelector('input').value = it.code;
      kit.fill(li, { name: it.name, count: it.count });
      menu.append(li);
      lis.push(li);
    }
    const fire = () => (draw(), node.dispatchEvent(new Event('change', { bubbles: true })));
    kit.on(row, 'click', '[data-code]', (e, b) => (sel.has(b.dataset.code) ? sel.delete(b.dataset.code) : sel.add(b.dataset.code), fire()));
    menu.addEventListener('change', (e) => {
      e.stopPropagation();
      e.target.checked ? sel.add(e.target.value) : sel.delete(e.target.value);
      fire();
    });
    node.querySelector('[data-act="clear"]').addEventListener('click', () => (sel.clear(), fire()));
    node.querySelector('[data-act="done"]').addEventListener('click', () => (more.open = false));
    node.fit = fit;
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(node);
    fit();
    node.selected = () => [...sel];
    draw();
    return node;
  },

  // ---------- name editor (s007, s028) ----------
  /** langs [{code,name}], names [{lang,name,date_from,date_to}]; fills `root` with one name card per name. */
  /** opts.period = false: names without a Period row (layers, types, categories, languages). */
  nameList(root, langs, names, opts = {}) {
    root.replaceChildren();
    root._langs = langs;
    root._period = opts.period !== false;
    for (const n of names) root.append(fields.nameRow(langs, n, root._period));
    if (!root._wired) {
      root._wired = true;
      kit.on(root, 'click', '[data-act]', (e, b) => {
        const row = b.closest('.ahm-name');
        if (b.dataset.act === 'del') row.remove();
        else if (b.dataset.act === 'up' && row.previousElementSibling) row.previousElementSibling.before(row);
        else if (b.dataset.act === 'period') fields._periodToggle(row);
      });
    }
    return root;
  },
  /** One more empty name (the "Add another name" button). */
  nameAdd(root, lang) {
    const r = fields.nameRow(root._langs, { lang: lang || (root._langs[0] || {}).code || '', name: '' }, root._period);
    root.append(r);
    return r;
  },
  nameRow(langs, n, period = true) {
    const row = kit.tpl('t-name'),
      pills = fields.pills(langs, n.lang);
    if (!period) row.querySelector('[data-period]').remove();
    row.querySelector('[data-lang]').append(pills);
    kit.fill(row, { name: n.name || '' });
    row._pills = pills;
    const has = !!(n.date_from || n.date_to);
    if (period) kit.fill(row, { period: has ? spanText(n.date_from || null, n.date_to || null) : 'unknown', periodBtn: has ? 'Edit' : 'Set' });
    row._period = { from: n.date_from || null, to: n.date_to || null };
    return row;
  },
  _periodToggle(row) {
    const body = row.querySelector('[data-period-body]'),
      open = body.hidden;
    if (open) {
      const o = { modes: ['none', 'exact'], names: { none: 'Any' } };
      body.replaceChildren(fields.date(row._period.from, o), fields.date(row._period.to, o));
      kit.show(body, true);
      kit.fill(row, { periodBtn: 'Done' });
    } else {
      const [a, b] = [...body.children].map((d) => fields.dateRead(d, 'Name period'));
      dateOrderCheck(a, b);
      row._period = { from: a, to: b };
      body.replaceChildren();
      kit.show(body, false);
      kit.fill(row, { period: a || b ? spanText(a, b) : 'unknown', periodBtn: a || b ? 'Edit' : 'Set' });
    }
  },
  /** [{lang, name, date_from?, date_to?}] of the cards in `root`; empty names are dropped; throws the readable error of a bad date. */
  readNames(root) {
    return [...root.querySelectorAll('.ahm-name')]
      .map((r) => {
        const pb = r.querySelector('[data-period-body]');
        if (pb && !pb.hidden) fields._periodToggle(r); // an open Period row counts as Done
        const n = { lang: r._pills.dataset.value, name: r.querySelector('[data-value="name"]').value.trim() };
        if (n.name && r._period.from) n.date_from = r._period.from;
        if (n.name && r._period.to) n.date_to = r._period.to;
        return n;
      })
      .filter((n) => n.name);
  },

  // ---------- style editor (s020, s042-s044) ----------
  /** kind = point | line | area | river; symbols [{name}] for points. */
  styleEditor(kind, color, style, symbols = []) {
    const node = kit.tpl('t-style'),
      st = style || {},
      ol = kind === 'area' ? st.outline || {} : st,
      c = String(color || UI_SWATCHES[0]).toLowerCase(),
      q = (k) => node.querySelector(`[data-st="${k}"]`),
      sec = (k) => node.querySelector(`[data-sec="${k}"]`),
      show = { point: ['point', 'size'], area: ['fill', 'width', 'pattern'], line: ['width', 'opacity', 'pattern', 'arrow'], river: ['width', 'opacity', 'pattern'] }[kind === 'river' ? 'river' : kind];
    node.dataset.kind = kind;
    node.querySelectorAll('[data-sec]').forEach((s) => kit.show(s, show.includes(s.dataset.sec)));
    const sw = node.querySelector('[data-swatches]');
    fields.swatches(sw, { color: c, custom: 'stColor' + ++fieldsSwatchSeq });
    node.querySelector('input[type="color"]').dataset.st = 'color'; // the custom circle is the colour field of the editor
    q('color').value = c;
    const syms = node.querySelector('[data-symbols]');
    for (const y of symbols) {
      const b = kit.tpl('t-sym');
      kit.fill(b, { name: y.name });
      b.dataset.symbol = y.name;
      b.classList.toggle('ahm-on', y.name === st.symbol);
      syms.append(b);
    }
    const pats = node.querySelector('[data-patterns]');
    for (const p of UI_PATTERNS) {
      const r = kit.tpl('t-pattern');
      r.value = p;
      r.setAttribute('aria-label', p);
      r.checked = p === (ol.pattern || 'solid');
      pats.append(r);
    }
    kit.fill(node, { widthLabel: kind === 'area' ? 'Outline width' : 'Width', patternLabel: kind === 'area' ? 'Outline pattern' : 'Pattern' });
    q('size').value = Number(st.size) || 8;
    q('fill_opacity').value = st.fill_opacity == null ? 0.15 : st.fill_opacity;
    q('width').value = Number(ol.width) || (kind === 'area' ? 2 : 2.5);
    q('opacity').value = ol.opacity == null ? 1 : ol.opacity;
    q('arrow').checked = !!st.arrow;
    const out = () => {
      node.querySelectorAll('input[type=range]').forEach((r) => (r.parentElement.querySelector('[data-out]').value = r.value + (r.dataset.st === 'width' ? ' px' : '')));
      const radios = [...sw.querySelectorAll('input[type="radio"]')];
      radios.forEach((r) => (r.checked = r.value === q('color').value.toLowerCase()));
      q('color').parentElement.classList.toggle('ahm-on', !radios.some((r) => r.checked));
    };
    kit.on(node, 'click', '[data-symbol]', (e, b) => {
      syms.querySelectorAll('[data-symbol]').forEach((x) => x.classList.toggle('ahm-on', x === b));
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
    node.addEventListener('input', (e) => {
      if (e.target.type === 'radio' && sw.contains(e.target)) q('color').value = e.target.value; // a swatch writes the colour
      out();
    });
    out();
    return node;
  },
  /** { color, style } as the server stores them; throws a readable Error. */
  readStyle(node) {
    const kind = node.dataset.kind,
      q = (k) => node.querySelector(`[data-st="${k}"]`),
      num = (k) => Number(q(k).value),
      color = q('color').value.toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(color)) throw Error('Choose a colour.');
    if (kind === 'point') {
      const y = node.querySelector('[data-symbol].ahm-on');
      return { color, style: { ...(y ? { symbol: y.dataset.symbol } : {}), size: num('size') } };
    }
    const p = node.querySelector('[data-patterns] :checked'),
      line = { width: num('width'), pattern: p ? p.value : 'solid' };
    if (kind === 'area') return { color, style: { fill_opacity: num('fill_opacity'), outline: { ...line, opacity: 1 } } };
    return { color, style: { ...line, opacity: num('opacity'), ...(kind === 'line' ? { arrow: q('arrow').checked } : {}) } };
  },

  // ---------- form frame, note, list row ----------
  /** The form with a sticky Save / Cancel bar; returns the node, put your fields into node.querySelector('[data-body]'). */
  form(title, o = {}) {
    const f = kit.tpl('t-form');
    kit.fill(f, { title, save: o.save || 'Save', cancel: o.cancel || 'Cancel' });
    if (o.danger) f.querySelector('[data-act="save"]').classList.replace('btn-primary', 'btn-error');
    return f;
  },
  /** One note, the look of the Explore card. n = { title, lang, when, text }; the caller adds its tools to [data-actions].
   *  "Show more" is offered only when the folded text does not fit. o.managed: the caller handles that button itself. */
  note(n, o = {}) {
    const a = kit.tpl('t-note'),
      more = a.querySelector('[data-more]');
    kit.fill(a, { title: n.title, lang: n.lang, when: n.when || 'No date', text: n.text });
    if (!o.managed) {
      let open = false;
      more.addEventListener('click', () => fields.noteFit(a, (open = !open)));
      if (typeof ResizeObserver === 'function') new ResizeObserver(() => fields.noteFit(a, open)).observe(a.querySelector('p'));
    }
    return a;
  },
  /** Folds or opens the text of one note and labels its button; returns true when the note is a long one. */
  noteFit(a, open) {
    const text = a.querySelector('p'),
      btn = a.querySelector('[data-more]');
    text.classList.toggle('ex-clamp', !open);
    const long = open || text.scrollHeight > text.clientHeight + 1;
    btn.hidden = !long;
    btn.querySelector('[data-bind="morelabel"]').textContent = open ? 'Show less' : 'Show more';
    btn.setAttribute('aria-expanded', String(open));
    return long;
  },
  /** One list row: { id, title, sub, count, icon (a node or null) }. */
  row(r) {
    const li = kit.tpl('t-row');
    kit.fill(li, { title: r.title, sub: r.sub || '', count: r.count == null ? '' : r.count });
    li.dataset.id = r.id;
    if (r.icon) li.querySelector('[data-icon]').append(r.icon);
    return li;
  },
};

// every <select> of the side panel and the dialogs is the dropdown (the date block keeps its small native month select)
{
  const upgrade = (root) => {
    const list = root.matches && root.matches('select') ? [root] : [...(root.querySelectorAll ? root.querySelectorAll('select') : [])];
    list.filter((s) => !s.hidden && !s.dataset.f && !s._dd && s.closest('#side, #dlg')).forEach(fields.dropdown);
  };
  if (typeof MutationObserver === 'function') {
    upgrade(document);
    new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach((n) => n.nodeType === 1 && upgrade(n)))).observe(document.documentElement, { childList: true, subtree: true });
  }
}
