// The place form of Explore (static markup #exForm, kit parts) and the note form (#exNForm); the v1 helpers at the top are marked legacy.
// ahm:legacy-start
// v1 helpers that routes.js, shapes.js and node tests still call (pfRow, pfRowDated, pfReadNames, placeFormWire, uiLanguagePills, uiTypePills,
// langOptions, typeOptions, evidence*): they build markup from strings and go when their last user is converted. The Explore forms below use none of them.
const MAX_HEIGHT_M = 9000;

/** <option>s of the language dictionary (sorted by name). A code that is not in the dictionary is kept visible, not lost. */
const langOptions = (cur) => {
  const list = languages.slice().sort((a, b) => a.name.localeCompare(b.name));
  return (
    (!cur || list.some((l) => l.code === cur) ? '' : `<option value="${esc(cur)}" selected>${esc(cur)} (not in the list)</option>`) +
    list.map((l) => `<option value="${esc(l.code)}"${l.code === cur ? ' selected' : ''}>${esc(l.name)} (${esc(l.code)})</option>`).join('')
  );
};
/**
 * Language pills (F6, prototype s7 s20 s33 s41): one pill per dictionary language, one active. The <select class="nl"> stays as the
 * value holder (visually hidden), so every reader (`.nl`.value) and every test keeps working; a click on a pill sets it.
 * A code that is not in the dictionary stays visible as an extra pill, never lost.
 */
function uiLanguagePills(cur) {
  const list = languages.slice().sort((a, b) => a.name.localeCompare(b.name)),
    codes = list.map((l) => l.code);
  if (cur && !codes.includes(cur)) codes.push(cur);
  return `<div class="lang-pills" role="group" aria-label="Language">${codes
    .map((c) => `<button type="button" class="lang-pill${c === cur ? ' on' : ''}" data-lang="${esc(c)}" aria-pressed="${c === cur}" title="${esc((list.find((l) => l.code === c) || { name: c }).name)}">${esc(c)}</button>`)
    .join('')}</div>`;
}
if (typeof document !== 'undefined' && document.addEventListener)
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.lang-pill');
    if (!b) return;
    const box = b.closest('.lang-pills'),
      sel = box.parentElement.querySelector('select.nl, select[data-lang-select]');
    if (!sel) return;
    sel.value = b.dataset.lang;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    box.querySelectorAll('.lang-pill').forEach((x) => {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
  });
/**
 * Type pills (F6, prototype s7 s20 s33 s34): `items` = [{ code, label, icon }] (icon = HTML or ''), one active. The select next to them
 * (class `pf-type`, or whatever the caller keeps) holds the value; a click sets it and sends `change`, as the select did.
 */
function uiTypePills(items, cur) {
  return `<div class="type-pills" role="group" aria-label="Type">${items
    .map((t) => `<button type="button" class="type-pill${t.code === cur ? ' on' : ''}" data-type="${esc(t.code)}" aria-pressed="${t.code === cur}">${t.icon || ''}<span>${esc(t.label)}</span></button>`)
    .join('')}</div>`;
}
if (typeof document !== 'undefined' && document.addEventListener)
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.type-pill');
    if (!b) return;
    const box = b.closest('.type-pills'),
      sel = box.parentElement.querySelector('select.pf-type, select[data-type-select]');
    if (!sel) return;
    sel.value = b.dataset.type;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    box.querySelectorAll('.type-pill').forEach((x) => {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
  });
/** <option>s of the point types of the dictionary (sorted by name in language l). A type that is not in the dictionary is kept visible. */
const typeOptions = (cur, l) => {
  const list = types.filter((t) => t.geometry === 'point').map((t) => t.code);
  if (cur && !list.includes(cur)) list.push(cur);
  return list
    .sort((a, b) => typeLabel(a, l).localeCompare(typeLabel(b, l)))
    .map((t) => `<option value="${esc(t)}"${t === cur ? ' selected' : ''}>${esc(typeLabel(t, l))}</option>`)
    .join('');
};
/**
 * Turns the text of an SVG file into one path and the size of its box: the paths, rectangles, circles, ellipses and
 * polygons of the file are joined (colours and everything else are ignored). `path` is '' when there is nothing to draw or the
 * file cannot be used; `why` is then 'transform' or 'origin'.
 */
function svgToPath(text) {
  const attr = (tag, n) => {
    const m = new RegExp('(?:^|\\s)' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(tag);
    return m ? (m[1] !== undefined ? m[1] : m[2]) : null;
  };
  const num = (tag, n) => {
    const v = parseFloat(attr(tag, n));
    return Number.isFinite(v) ? v : 0;
  };
  const f = (x) => String(Math.round(x * 1000) / 1000);
  const parts = [];
  let box = 0;
  // Not supported, so refused instead of drawn wrong: a viewBox that does not start at 0 0, and any transform.
  if (/\stransform\s*=/i.test(text)) return { path: '', box: 24, why: 'transform' };
  for (const tag of String(text).match(/<(?:svg|path|rect|circle|ellipse|polygon)\b[^>]*>/gi) || []) {
    const name = /^<(\w+)/.exec(tag)[1].toLowerCase();
    if (name === 'svg') {
      const vb = /([-\d.]+)[\s,]+([-\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(attr(tag, 'viewBox') || '');
      if (vb && (Number(vb[1]) !== 0 || Number(vb[2]) !== 0)) return { path: '', box: 24, why: 'origin' };
      box = vb ? Math.max(Number(vb[3]), Number(vb[4])) : Math.max(num(tag, 'width'), num(tag, 'height'));
    } else if (name === 'path') {
      if (attr(tag, 'd')) parts.push(attr(tag, 'd').trim());
    } else if (name === 'rect') {
      const x = num(tag, 'x'), y = num(tag, 'y'), w = num(tag, 'width'), h = num(tag, 'height');
      if (w > 0 && h > 0) parts.push(`M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`);
    } else if (name === 'circle' || name === 'ellipse') {
      const cx = num(tag, 'cx'), cy = num(tag, 'cy'), rx = name === 'circle' ? num(tag, 'r') : num(tag, 'rx'), ry = name === 'circle' ? rx : num(tag, 'ry');
      if (rx > 0 && ry > 0) parts.push(`M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`);
    } else if (name === 'polygon') {
      const n = (attr(tag, 'points') || '').trim().split(/[\s,]+/).map(Number);
      if (n.length >= 6 && n.length % 2 === 0 && n.every(Number.isFinite)) {
        parts.push('M' + n.map((v, i) => (i && i % 2 === 0 ? 'L' : i ? ' ' : '') + f(v)).join('') + 'Z');
      }
    }
  }
  return { path: parts.join(' '), box: box >= 8 && box <= 2048 ? box : 24 };
}
const LANG_HINT = 'Language missing? Ask an administrator to add it (Languages tab).';
const pfRow = (n) =>
  `<div class="pf-name">${uiLanguagePills(n.lang)}<select class="nl sr" tabindex="-1" aria-label="Language" title="${LANG_HINT}">${langOptions(n.lang)}</select>` +
  `<div class="pf-line"><input class="nn" value="${esc(n.name)}" placeholder="name" aria-label="Name">` +
  `<button type="button" class="pf-up" title="Move up: the first name of a language is the one shown on the map" aria-label="Move up">↑</button>` +
  `<button type="button" class="pf-del" title="Remove this name" aria-label="Remove this name">✕</button></div></div>`;

// ---- certainty, radius and sources of a place or a border (T-046 phase 1) ----
const CERT_LABELS = { exact: 'Exact', approximate: 'Approximate', disputed: 'Disputed' };
const MAX_RADIUS_M = 1000000;
const radiusText = (m) => (m < 1000 ? `${m} m` : `${Math.round(m / 100) / 10} km`);
/** What the sheet of a place or border says about certainty, radius and sources; '' when there is nothing. A link is shown only for http(s). */
function evidenceHTML(x) {
  const srcs = (x.sources || []).map(sourceById).filter(Boolean),
    cert = [x.certainty ? CERT_LABELS[x.certainty] : '', x.radius_m ? 'about ' + radiusText(x.radius_m) : ''].filter(Boolean).join(', ');
  const link = (s) =>
    /^https?:\/\//i.test(s.url || '')
      ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.citation || '')}">${esc(s.title)}</a>`
      : `<span title="${esc(s.citation || '')}">${esc(s.title)}</span>`;
  return (cert ? `<p class="sn">Certainty: ${esc(cert)}</p>` : '') + (srcs.length ? `<p class="sn">Sources: ${srcs.map(link).join('; ')}</p>` : '');
}
const evidenceSources = (ticked) =>
  sources.map((s) => `<label class="pf-src"><input type="checkbox" value="${esc(s.id)}"${ticked.includes(s.id) ? ' checked' : ''}> ${esc(s.title)}</label>`).join('') ||
  '<div class="sn">No sources yet. Add the first one below.</div>';
/** The form part: certainty, (places) radius, sources with "New source". x = the place or border being edited, or {}. */
function evidenceFormHTML(x, withRadius) {
  return (
    `<div class="pf-ev"><div class="label">Certainty (optional)</div><select class="pf-cert"><option value="">Not stated</option>` +
    Object.keys(CERT_LABELS).map((k) => `<option value="${k}"${x.certainty === k ? ' selected' : ''}>${CERT_LABELS[k]}</option>`).join('') +
    `</select>` +
    (withRadius
      ? `<div class="label">Radius (optional)</div><input class="pf-rad" type="number" min="1" max="${MAX_RADIUS_M}" step="1" value="${x.radius_m ?? ''}" placeholder="metres: a circle is drawn when approximate or disputed" aria-label="Radius in metres">`
      : '') +
    `<div class="label">Sources (optional)</div><div class="pf-srcs">${evidenceSources(x.sources || [])}</div>` +
    `<details class="pf-newsrc"><summary>New source</summary><input class="pf-st" placeholder="Title" aria-label="Source title"><input class="pf-sc" placeholder="Citation (optional)" aria-label="Source citation">` +
    `<input class="pf-su" placeholder="Link, https://… (optional)" aria-label="Source link"><button type="button" class="pf-srcadd">Add source</button><div class="sn pf-srcerr" role="alert"></div></details></div>`
  );
}
/** certainty, sources and (places) radius from the form. null / [] mean "none": a save with them removes what was there. */
function evidenceRead(root, withRadius) {
  const out = {
    certainty: root.querySelector('.pf-cert').value || null,
    sources: [...root.querySelectorAll('.pf-srcs input')].filter((i) => i.checked).map((i) => i.value),
  };
  if (withRadius) {
    const r = root.querySelector('.pf-rad').value.trim();
    if (r === '') out.radius_m = null;
    else {
      const n = Number(r);
      if (!Number.isInteger(n) || n < 1 || n > MAX_RADIUS_M) throw Error(`Radius must be a whole number of metres from 1 to ${MAX_RADIUS_M}.`);
      out.radius_m = n;
    }
  }
  return out;
}
/** "Add source" inside a form: saves it, lists it ticked, keeps the other ticks. */
async function evidenceAddSource(root) {
  const box = root.querySelector('.pf-newsrc'),
    err = box.querySelector('.pf-srcerr'),
    title = box.querySelector('.pf-st').value.trim();
  err.textContent = '';
  try {
    if (!title) throw Error('Give the source a title.');
    const r = await postJSON(AHM_CONFIG.url.sourceSave, { title, citation: box.querySelector('.pf-sc').value.trim(), url: box.querySelector('.pf-su').value.trim() });
    sources = (await loadSources()).slice();
    const ticked = [...root.querySelectorAll('.pf-srcs input')].filter((i) => i.checked).map((i) => i.value).concat(r.id);
    root.querySelector('.pf-srcs').innerHTML = evidenceSources(ticked);
    box.querySelectorAll('input').forEach((i) => (i.value = ''));
    box.open = false;
  } catch (e) {
    err.textContent = e.message;
  }
}

// Names over time (T-043, places and shapes): every name row has an optional period, with the date field of the period filter.
const NAME_PERIOD = { modes: ['none', 'exact'], names: { none: 'Any' } };
const PF_CLOCK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
/** The one-line period of a name for the row (prototype s7, s28): "unknown" or the span text. */
const pfPeriodText = (a, b) => (a || b ? spanText(a || null, b || null) : 'unknown');
// the row keeps its text up to date while the dates are edited ("Set" / "Edit" / "Done" are drawn by CSS from the open state)
if (typeof document !== 'undefined' && document.addEventListener)
  ['input', 'change'].forEach((ev) =>
    document.addEventListener(ev, (e) => {
      const d = e.target.closest && e.target.closest('details.pf-period');
      if (!d) return;
      const a = typeof dfSafe === 'function' ? dfSafe(d.querySelector('.pf-nfrom')) : null,
        b = typeof dfSafe === 'function' ? dfSafe(d.querySelector('.pf-nto')) : null;
      d.querySelector('.pp-t').textContent = pfPeriodText(a, b);
      d.classList.toggle('has', !!(a || b));
    })
  );
const pfRowDated = (n) =>
  pfRow(n).replace(
    /<\/div>$/,
    `<details class="pf-period"${n.date_from || n.date_to ? ' open' : ''}><summary>${PF_CLOCK}<span class="pp-lbl">Period: <b class="pp-t">${esc(pfPeriodText(n.date_from, n.date_to))}</b></span><span class="pp-act" aria-hidden="true"></span></summary><div class="pf-sub">From</div>${dfHTML('pf-nfrom', n.date_from || null, NAME_PERIOD)}<div class="pf-sub">To</div>${dfHTML('pf-nto', n.date_to || null, NAME_PERIOD)}</details></div>`
  );
/** The names of a form with their periods; throws the readable error of a bad date. */
function pfReadNames(root) {
  return [...root.querySelectorAll('.pf-name')]
    .map((r) => {
      const n = { lang: r.querySelector('.nl').value, name: r.querySelector('.nn').value.trim() },
        f = r.querySelector('.pf-nfrom'),
        t = r.querySelector('.pf-nto');
      if (f && t && n.name) {
        const a = dfRead(f, 'Name from'),
          b = dfRead(t, 'Name to');
        dateOrderCheck(a, b);
        if (a) n.date_from = a;
        if (b) n.date_to = b;
      }
      return n;
    })
    .filter((n) => n.name);
}

/** Makes the add / move up / remove buttons, the type switch and the date fields inside root work. Call once per container. */
function placeFormWire(root) {
  dfWire(root);
  root.addEventListener('change', (e) => {
    if (!e.target.matches('.pf-type')) return;
    const mountain = e.target.value === 'mountain'; // a mountain has a height instead of dates
    root.querySelector('.pf-when').hidden = mountain;
    root.querySelector('.pf-height').hidden = !mountain;
  });
  root.addEventListener('click', (e) => {
    if (e.target.closest('.pf-srcadd')) return evidenceAddSource(root); // T-046
    const b = e.target.closest('.pf-add, .pf-del, .pf-up');
    if (!b) return;
    const box = root.querySelector('.pf-names');
    if (b.classList.contains('pf-add')) {
      const last = box.lastElementChild;
      box.insertAdjacentHTML('beforeend', (box.dataset.dated ? pfRowDated : pfRow)({ lang: last ? last.querySelector('.nl').value : 'en', name: '' }));
      box.lastElementChild.querySelector('.nn').focus();
      return;
    }
    const row = b.closest('.pf-name');
    if (b.classList.contains('pf-del')) {
      if (box.children.length > 1) row.remove();
      else row.querySelector('.nn').value = '';
    } else if (row.previousElementSibling) box.insertBefore(row, row.previousElementSibling);
  });
}

// ahm:legacy-end
// ---- the place form of Explore (s064-s066, s007, s028, s056-s058) ----
// Static markup: #exForm in index.html. The kit gives the name editor with language pills and periods, the date fields and the chips.
// This part fills it, checks it and reads it; it builds no markup.
let pfState = null; // { mode: 'new' | 'edit', id } while the form is open
const pfCertItems = [{ code: '', name: 'Not stated' }, ...Object.entries(CERT_LABELS).map(([code, name]) => ({ code, name }))];
/** One-of chips (type, certainty): `box.dataset.value` holds the chosen code. */
function pfChips(box, items, cur, icons) {
  box.dataset.value = cur;
  kit.list(box, items.map((i) => ({ id: i.code || '*', i })), 't-ex-chip', (n, it) => {
    exChip(n, it.i.name, '', it.i.code === box.dataset.value, icons ? it.i.code : '');
    n.dataset.code = it.i.code;
    n.querySelector('.ex-n').hidden = true;
  });
}
/** A mountain has a height instead of dates. */
function pfWhenSync() {
  const m = $('#pfTypes').dataset.value === 'mountain';
  $('#pfWhen').hidden = m;
  $('#pfHeightBox').hidden = !m;
}
/** The sources as checkboxes (`ticked` = ids that stay ticked). */
function pfSources(ticked) {
  $('#pfNoSrc').hidden = sources.length > 0;
  kit.list($('#pfSrcs'), sources.map((s) => ({ id: s.id, s })), 't-ex-src', (n, it) => {
    kit.fill(n, { title: it.s.title, sub: it.s.citation || it.s.url || '' });
    const c = n.querySelector('input');
    c.value = it.id;
    c.checked = ticked.includes(it.id);
    n.querySelector('small').hidden = !(it.s.citation || it.s.url);
  });
}
const pfTicked = (box) => [...box.querySelectorAll('input:checked')].map((i) => i.value);
function pfShowErr(id, msg) {
  const e = $('#' + id);
  e.hidden = !msg;
  const t = e.querySelector('span');
  if (t) t.textContent = msg || '';
  else e.textContent = msg || '';
}
function pfClearErrors() {
  ['pfNamesErr', 'pfWhenErr', 'pfSrcErr', 'pfErr'].forEach((id) => pfShowErr(id, ''));
  $('#pf').classList.remove('ex-touched');
  $('#pf').querySelectorAll('.input-error').forEach((i) => i.classList.remove('input-error'));
}
/** Opens the form: mode 'new' (p = { lat, lon, name? }) or 'edit' (p = the place). The red pin on the map follows lat / lon. */
function pfOpen(mode, p) {
  if (typeof kit === 'undefined') return;
  if (curTab !== 'explore') tab('explore'); // the form is a screen of the Explore tab
  stopEditPlace();
  pfClearErrors();
  pfState = { mode, id: p.id };
  const l = $('#lang').value || 'en',
    names = p.names && p.names.length ? p.names : [{ lang: l, name: p.name || '' }];
  $('#pfTitle').textContent = mode === 'new' ? 'New place' : 'Edit place';
  fields.nameList($('#pfNames'), languages, names);
  const list = types.filter((t) => t.geometry === 'point').map((t) => t.code),
    cur = p.type || 'settlement';
  if (!list.includes(cur)) list.push(cur);
  pfChips($('#pfTypes'), list.sort((a, b) => typeLabel(a, l).localeCompare(typeLabel(b, l))).map((c) => ({ code: c, name: typeLabel(c, l) })), cur, true);
  $('#pfFrom').replaceChildren(fields.date(p.date_from || null));
  $('#pfTo').replaceChildren(fields.date(p.date_to || null));
  $('#pfHeight').value = p.height_m ?? '';
  pfChips($('#pfCert'), pfCertItems, p.certainty || '', false);
  $('#pfRadius').value = p.radius_m ?? '';
  pfSources(p.sources || []);
  $('#pfLat').value = Number(p.lat).toFixed(6);
  $('#pfLon').value = Number(p.lon).toFixed(6);
  const ctx = [...(lyState.open ? [lyState.open] : []), ...lyState.only];
  $('#pfLayersBox').hidden = !(mode === 'new' && layers.length);
  kit.list($('#pfLayers'), layers.slice().sort((a, b) => lyName(a, l).localeCompare(lyName(b, l))).map((x) => ({ id: x.id, x })), 't-ex-lcheck', (n, it) => {
    kit.fill(n, { name: lyName(it.x, l) });
    const c = n.querySelector('input');
    c.value = it.id;
    c.checked = ctx.includes(it.id);
  });
  pfWhenSync();
  $('#pfDelete').hidden = mode !== 'edit' || !AHM_CONFIG.canEdit;
  $('#exForm').hidden = false;
  $('#tab-explore').classList.add('ex-forming');
  AHM.map.setPick(null);
  if (mode === 'edit') AHM.map.hidePlace(p.id); // hide the old symbol so the pin does not leave a ghost behind
  editMk = AHM.map.editPin(p, (q) => {
    $('#pfLat').value = q.lat.toFixed(6);
    $('#pfLon').value = q.lon.toFixed(6);
  });
  $('#exForm').scrollTop = 0;
}
/** Hides the form and the pin (does not touch the card). */
function pfHide() {
  if (!pfState) return;
  pfState = null;
  $('#exForm').hidden = true;
  $('#tab-explore').classList.remove('ex-forming');
  stopEditPlace();
  pickBusy = false;
  pick = null;
  AHM.map.setPick(null);
}
/** Checks the form field by field (the messages of s066); returns what the server expects, or null when something is wrong. */
function pfCheck() {
  const f = $('#pf');
  pfClearErrors();
  f.classList.add('ex-touched'); // the native hints of height, radius and position show now, also in fields never touched
  let bad = false;
  let names = [];
  try {
    names = fields.readNames($('#pfNames'));
    const unknown = names.find((n) => !languages.some((l) => l.code === n.lang));
    if (!names.length) {
      pfShowErr('pfNamesErr', 'Give the place at least one name.');
      $('#pfNames').querySelector('[data-value="name"]').classList.add('input-error');
      bad = true;
    } else if (unknown) {
      pfShowErr('pfNamesErr', `The language “${unknown.lang || '?'}” is not in the list. Ask an administrator to add it.`);
      bad = true;
    }
  } catch (e) {
    pfShowErr('pfNamesErr', e.message);
    bad = true;
  }
  const type = $('#pfTypes').dataset.value,
    mountain = type === 'mountain';
  let from = null,
    to = null;
  if (!mountain) {
    try {
      from = fields.dateRead($('#pfFrom .ahm-date'), 'Began');
      to = fields.dateRead($('#pfTo .ahm-date'), 'Ended');
      dateOrderCheck(from, to);
    } catch (e) {
      pfShowErr('pfWhenErr', e.message);
      bad = true;
    }
  }
  const num = (id, optional) => {
    const i = $('#' + id);
    if (i.value.trim() === '' && optional) return null;
    if (!i.checkValidity()) {
      i.classList.add('input-error');
      bad = true;
      return null;
    }
    return Number(i.value);
  };
  const height = mountain ? num('pfHeight', true) : null,
    radius = num('pfRadius', true),
    lat = num('pfLat', false),
    lon = num('pfLon', false);
  if (bad) return null;
  return { lat, lon, type, names, date_from: from, date_to: to, height_m: height, certainty: $('#pfCert').dataset.value || null, radius_m: radius, sources: pfTicked($('#pfSrcs')) };
}
async function pfSave() {
  const v = pfCheck();
  if (!v) return;
  const s = pfState;
  pfShowErr('pfErr', 'Saving…');
  try {
    if (s.mode === 'edit') await saveAndShow({ place_update: { id: s.id, ...v } });
    else {
      const body = { place: v },
        tagged = pfTicked($('#pfLayers'));
      if (tagged.length) body.layer_ids = tagged;
      await saveAndShow(body);
    }
  } catch (e) {
    pfShowErr('pfErr', e.message);
  }
}
/** "Add source" of the form: saves it, lists it ticked, keeps the other ticks. */
async function pfAddSource() {
  const title = $('#pfSrcT').value.trim();
  pfShowErr('pfSrcErr', '');
  try {
    if (!title) throw Error('Give the source a title.');
    const r = await postJSON(AHM_CONFIG.url.sourceSave, { title, citation: $('#pfSrcC').value.trim(), url: $('#pfSrcU').value.trim() });
    sources = (await loadSources()).slice();
    pfSources([...pfTicked($('#pfSrcs')), r.id]);
    ['pfSrcT', 'pfSrcC', 'pfSrcU'].forEach((id) => ($('#' + id).value = ''));
    $('#pfNewSrc').open = false;
  } catch (e) {
    pfShowErr('pfSrcErr', e.message);
  }
}
/** Delete the place of the form after the confirm dialog (the server action `place_delete` is a request to the server team). */
async function pfDelete() {
  const p = pfState && places.find((x) => x.id === pfState.id);
  if (!p || !(await dialogs.confirm('delete', { name: label(p, $('#lang').value) }))) return;
  try {
    const r = await fetch(AHM_CONFIG.url.save, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ place_delete: { id: p.id } }) }),
      j = await r.json().catch(() => ({}));
    if (!r.ok) throw Error('Delete failed: ' + (j.error || 'HTTP ' + r.status));
    pfHide();
    const [pl, n] = await Promise.all([loadPlaces(), loadNotesIndex()]);
    setData(pl, n);
    await lyReload();
    closeDetail();
    dialogs.toast('Place deleted', 'ok');
  } catch (e) {
    pfShowErr('pfErr', e.message);
  }
}
if (typeof kit !== 'undefined') {
  $('#pfDelete').addEventListener('click', pfDelete);
  $('#pf').addEventListener('submit', (e) => {
    e.preventDefault();
    pfSave();
  });
  $('#pfCancel').addEventListener('click', () => {
    const id = pfState && pfState.id;
    pfHide();
    if (id) show(id); // back to the card of the place
  });
  $('#pfAddName').addEventListener('click', () => {
    const last = $('#pfNames').lastElementChild,
      r = fields.nameAdd($('#pfNames'), last && last._pills ? last._pills.dataset.value : $('#lang').value || 'en');
    r.querySelector('[data-value="name"]').focus();
  });
  $('#pfSrcAdd').addEventListener('click', pfAddSource);
  kit.on($('#pfTypes'), 'click', '[data-code]', (e, b) => {
    pfChips($('#pfTypes'), [...$('#pfTypes').children].map((c) => ({ code: c.dataset.code, name: c.querySelector('[data-bind="text"]').textContent })), b.dataset.code, true);
    pfWhenSync();
  });
  kit.on($('#pfCert'), 'click', '[data-code]', (e, b) => pfChips($('#pfCert'), pfCertItems, b.dataset.code, false));
  ['pfLat', 'pfLon'].forEach((id) =>
    $('#' + id).addEventListener('input', () => {
      const lat = parseFloat($('#pfLat').value),
        lon = parseFloat($('#pfLon').value);
      if (editMk && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) editMk.setPosition({ lon, lat }); // typing coordinates moves the pin
    }),
  );
}

// ---- the note form of Explore (s046, s067): a note of a place; the notes of layers keep the dialog of the Layers tab ----
let nfState = null; // { place, note } while the form is open
/** Opens the form for a new note (note = null) or an edit of `note`, both of the place p. */
function nfOpen(p, note) {
  if (typeof kit === 'undefined') return;
  if (curTab !== 'explore') tab('explore');
  pfHide();
  nfState = { place: p, note };
  const l = $('#lang').value || 'en',
    ctx = note ? note.layers || [] : [...(lyState.open ? [lyState.open] : []), ...lyState.only];
  $('#nf').classList.remove('ex-touched');
  ['nfDateErr', 'nfTitleErr', 'nfTextErr', 'nfErr'].forEach((id) => pfShowErr(id, ''));
  $('#nf').querySelectorAll('.input-error').forEach((i) => i.classList.remove('input-error'));
  $('#nfHead').textContent = (note ? 'Edit note' : 'New note') + ' · ' + label(p, l);
  $('#nfLang').replaceChildren(fields.pills(languages, note ? note.lang : l));
  $('#nfDate').replaceChildren(fields.date((note && note.date) || null));
  $('#nfTitle').value = note ? note.title : '';
  $('#nfText').value = note ? (noteText[note.id] || note.text || '').trim() : '';
  $('#nfLayersBox').hidden = !layers.length;
  kit.list($('#nfLayers'), layers.slice().sort((a, b) => lyName(a, l).localeCompare(lyName(b, l))).map((x) => ({ id: x.id, x })), 't-ex-lcheck', (n, it) => {
    kit.fill(n, { name: lyName(it.x, l) });
    const c = n.querySelector('input');
    c.value = it.id;
    c.checked = ctx.includes(it.id);
  });
  $('#exNForm').hidden = false;
  $('#tab-explore').classList.add('ex-forming');
  $('#nfTitle').focus();
}
function nfHide() {
  if (!nfState) return;
  nfState = null;
  $('#exNForm').hidden = true;
  $('#tab-explore').classList.remove('ex-forming');
}
/** Checks the note form; returns the `note` body for the server or null (the messages show under the fields). */
function nfCheck() {
  $('#nf').classList.add('ex-touched');
  ['nfDateErr', 'nfTitleErr', 'nfTextErr', 'nfErr'].forEach((id) => pfShowErr(id, ''));
  $('#nf').querySelectorAll('.input-error').forEach((i) => i.classList.remove('input-error'));
  let bad = false,
    date = null;
  const lang = $('#nfLang [data-value], #nfLang').dataset.value || $('#nfLang').firstElementChild.dataset.value,
    title = $('#nfTitle').value.trim(),
    text = $('#nfText').value.trim();
  const fail = (id, msg, field) => {
    pfShowErr(id, msg);
    if (field) $('#' + field).classList.add('input-error');
    bad = true;
  };
  if (!title) fail('nfTitleErr', 'A note needs a title.', 'nfTitle');
  if (!text) fail('nfTextErr', 'Write the note text.', 'nfText');
  try {
    date = fields.dateRead($('#nfDate .ahm-date'), 'Note date');
  } catch (e) {
    fail('nfDateErr', e.message);
  }
  return bad ? null : { id: nfState.note && nfState.note.id, lang, title, date, text, layers: [...$('#nfLayers').querySelectorAll('input:checked')].map((i) => i.value) };
}
async function nfSave() {
  const note = nfCheck();
  if (!note) return;
  pfShowErr('nfErr', 'Saving…');
  try {
    await saveAndShow({ place_id: nfState.place.id, note }, nfState.place.id);
  } catch (e) {
    pfShowErr('nfErr', e.message);
  }
}
if (typeof kit !== 'undefined') {
  $('#nf').addEventListener('submit', (e) => {
    e.preventDefault();
    nfSave();
  });
  $('#nfCancel').addEventListener('click', () => {
    const id = nfState && nfState.place.id;
    nfHide();
    if (id) show(id);
  });
}
