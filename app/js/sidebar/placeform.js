// The place form (prototype s64-s66): names, type, dates (or height for a mountain), certainty, radius, sources and position.
// One body, built from <template id="t-ex-pf"> and the Foundation fields; used in the sidebar (edit) and inside the new-place dialog.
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
const TYPE_HINT = 'Type missing? Ask an administrator to add it (More tab, Place types).';
const LANG_HINT = 'Language missing? Ask an administrator to add it (Languages tab).';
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

// ---- the place form (s64, s65, s66): a clone of t-ex-pf filled with the Foundation fields ----
const pfLangs = () => languages.map((l) => ({ code: l.code, name: langName(l.code) }));
const pfTypes = (cur, l) => {
  const list = types.filter((t) => t.geometry === 'point').map((t) => t.code);
  if (cur && !list.includes(cur)) list.push(cur);
  return list.sort((a, b) => typeLabel(a, l).localeCompare(typeLabel(b, l))).map((c) => ({ code: c, name: typeLabel(c, l) }));
};
/** The source rows of the form: a checkbox with title and citation; ticked = ids that start ticked. */
function pfSources(host, ticked) {
  host.replaceChildren(
    ...(sources.length
      ? sources.map((s) => {
          const r = kit.tpl('t-ex-pfsrc'),
            i = r.querySelector('input');
          i.value = s.id;
          i.checked = ticked.includes(s.id);
          kit.fill(r, { title: s.title, sub: s.citation || s.url || '' });
          r.querySelector('[data-bind=sub]').hidden = !(s.citation || s.url);
          return r;
        })
      : [kit.tpl('t-ex-pfnosrc')]),
  );
}
/** "Add source" of the form: saves it, lists it ticked, keeps the other ticks. */
async function pfAddSource(root) {
  const box = root.querySelector('[data-newsrc]'),
    title = box.querySelector('[data-f=st]');
  kit.clear(box);
  if (!title.value.trim()) return kit.invalid(title, 'Give the source a title.');
  try {
    const r = await postJSON(AHM_CONFIG.url.sourceSave, {
      title: title.value.trim(),
      citation: box.querySelector('[data-f=sc]').value.trim(),
      url: box.querySelector('[data-f=su]').value.trim(),
    });
    sources = (await loadSources()).slice();
    pfSources(root.querySelector('[data-srcs]'), [...root.querySelectorAll('[data-srcs] input:checked')].map((i) => i.value).concat(r.id));
    box.querySelectorAll('input').forEach((i) => (i.value = ''));
    box.open = false;
  } catch (e) {
    kit.invalid(title, e.message);
  }
}
/**
 * The form body for p = { names, type, date_from, date_to, height_m, lat, lon, certainty, radius_m, sources } (dates are date objects or null).
 * o.note = true shows the "drag the pin" line (s64).
 */
function placeFormBody(p, o = {}) {
  const root = kit.tpl('t-ex-pf'),
    L = typeof document !== 'undefined' ? (document.getElementById('lang') || {}).value : 'en',
    q = (s) => root.querySelector(s),
    mountain = p.type === 'mountain';
  kit.show(q('[data-pin]'), !!o.note);
  if (o.layers && typeof layers !== 'undefined' && layers.length) {
    const ctx = [...(lyState.open ? [lyState.open] : []), ...lyState.only];
    kit.show(q('[data-layers]'), true);
    q('[data-lylist]').replaceChildren(
      ...layers
        .map((x) => [lyName(x, L), x.id])
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([name, id]) => {
          const r = kit.tpl('t-ex-pflayer'),
            i = r.querySelector('input');
          i.value = id;
          i.checked = ctx.includes(id);
          kit.fill(r, { title: name });
          return r;
        }),
    );
  }
  fields.nameList(q('[data-names]'), pfLangs(), p.names && p.names.length ? p.names : [{ lang: L || 'en', name: '' }]);
  lyPillNames(q('[data-names]')); // layers.js: language code + name in the +N menu, as in Borders
  const tp = fields.typePills(pfTypes(p.type, L), p.type),
    cert = fields.pills([{ code: '', name: 'Not stated' }, ...Object.keys(CERT_LABELS).map((k) => ({ code: k, name: CERT_LABELS[k] }))], p.certainty || '', {
      label: (i) => i.name,
    });
  if (typeof exIcon === 'function') tp._pills.forEach((b) => b.prepend(exIcon(b.dataset.code))); // the colour marker of the type (s064)
  q('[data-type]').append(tp);
  q('[data-cert]').append(cert);
  q('[data-from]').append(fields.date(p.date_from || null));
  q('[data-to]').append(fields.date(p.date_to || null));
  kit.show(q('[data-when]'), !mountain);
  kit.show(q('[data-height]'), mountain);
  kit.fill(root, { height: p.height_m, radius: p.radius_m, lat: p.lat, lon: p.lon });
  pfSources(q('[data-srcs]'), p.sources || []);
  tp.addEventListener('change', () => {
    const m = tp.dataset.value === 'mountain'; // a mountain has a height instead of dates
    kit.show(q('[data-when]'), !m);
    kit.show(q('[data-height]'), m);
  });
  kit.on(root, 'click', '[data-act]', (e, b) => {
    if (b.dataset.act === 'addname') {
      const row = fields.nameAdd(q('[data-names]'), (q('[data-names]').lastElementChild || { _pills: tp })._pills.dataset.value);
      lyPillNames(row);
      row.querySelector('[data-value=name]').focus();
    }
    else if (b.dataset.act === 'addsrc') pfAddSource(root);
  });
  return root;
}
/**
 * Reads and checks the form. Every problem is shown under its own field (kit.invalid) and the call throws one Error so the caller stops;
 * the values are returned only when everything is right.
 */
function readPlaceForm(root) {
  const q = (s) => root.querySelector(s),
    bad = [],
    flag = (el, msg) => (bad.push(kit.invalid(el, msg)), null);
  kit.clear(root);
  const rows = [...root.querySelectorAll('.ahm-name')];
  let names = [];
  try {
    names = fields.readNames(q('[data-names]'));
  } catch (e) {
    flag(q('[data-names]'), e.message);
  }
  if (!names.length && !bad.length) flag(rows.length ? rows[0].querySelector('[data-value=name]') : q('[data-names]'), 'Give the place at least one name.');
  names.forEach((n) => {
    if (!languages.some((l) => l.code === n.lang)) flag(q('[data-names]'), `The language “${n.lang || '?'}” is not in the list. Ask an administrator to add it.`);
  });
  const type = q('[data-type] .ahm-pills').dataset.value,
    mountain = type === 'mountain';
  let from = null,
    to = null,
    height = null;
  if (mountain) {
    const h = q('[data-f=height]').value.trim();
    if (h !== '') {
      height = Number(h);
      if (!Number.isInteger(height) || height < 0 || height > MAX_HEIGHT_M) flag(q('[data-f=height]').closest('label'), `Height must be a whole number of metres from 0 to ${MAX_HEIGHT_M}.`);
    }
  } else {
    try {
      from = fields.dateRead(q('[data-from] .ahm-date'), 'Began');
      to = fields.dateRead(q('[data-to] .ahm-date'), 'Ended');
      dateOrderCheck(from, to);
    } catch (e) {
      flag(q('[data-when]'), e.message);
    }
  }
  let radius = null;
  const r = q('[data-f=radius]').value.trim();
  if (r !== '') {
    radius = Number(r);
    if (!Number.isInteger(radius) || radius < 1 || radius > MAX_RADIUS_M) flag(q('[data-f=radius]').closest('label'), `Radius must be a whole number of metres from 1 to ${MAX_RADIUS_M}.`);
  }
  const lat = parseFloat(q('[data-f=lat]').value),
    lon = parseFloat(q('[data-f=lon]').value);
  if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180))
    flag(q('[data-f=lat]').closest('.ex-pos'), 'Latitude must be between −90 and 90, longitude between −180 and 180.');
  if (bad.length) throw Object.assign(Error('Check the fields marked in red.'), { invalid: true });
  return {
    lat,
    lon,
    type,
    names,
    date_from: from,
    date_to: to,
    height_m: height,
    certainty: q('[data-cert] .ahm-pills').dataset.value || null,
    sources: [...root.querySelectorAll('[data-srcs] input:checked')].map((i) => i.value),
    radius_m: radius,
  };
}
