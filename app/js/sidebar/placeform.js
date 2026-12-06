// The place form: names, type, dates (or height for a mountain) and position.
// Used twice: in the "new place" dialog and in the sidebar when an existing place is edited.
const MAX_HEIGHT_M = 9000;

// ahm:legacy-start
// layers.js (another tab, finished) still writes <option>s of the language dictionary as a string; delete this block when it stops.
/** <option>s of the language dictionary (sorted by name). A code that is not in the dictionary is kept visible, not lost. */
const langOptions = (cur) => {
  const list = languages.slice().sort((a, b) => a.name.localeCompare(b.name));
  return (
    (!cur || list.some((l) => l.code === cur) ? '' : `<option value="${esc(cur)}" selected>${esc(cur)} (not in the list)</option>`) +
    list.map((l) => `<option value="${esc(l.code)}"${l.code === cur ? ' selected' : ''}>${esc(l.name)} (${esc(l.code)})</option>`).join('')
  );
};
// ahm:legacy-end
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
// ---- certainty, radius and sources of a place or a border (T-046 phase 1) ----
const CERT_LABELS = { exact: 'Exact', approximate: 'Approximate', disputed: 'Disputed' };
const MAX_RADIUS_M = 1000000;
const radiusText = (m) => (m < 1000 ? `${m} m` : `${Math.round(m / 100) / 10} km`);
/** The sources of a form as checkbox rows (t-ex-srcrow) in `box`; `ticked` = the ids that are on. Also used by the Borders form (evidenceAddSource). */
function evidenceSourcesFill(box, ticked) {
  box.replaceChildren(
    ...sources.map((x) => {
      const r = kit.tpl('t-ex-srcrow');
      kit.fill(r, { title: x.title, cite: x.citation || x.url || '' });
      const i = r.querySelector('input');
      i.value = x.id;
      i.checked = ticked.includes(x.id);
      return r;
    })
  );
  if (!sources.length) box.append(Object.assign(document.createElement('p'), { className: 'mr-hint', textContent: 'No sources yet. Add the first one below.' }));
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
    evidenceSourcesFill(root.querySelector('.pf-srcs'), ticked);
    box.querySelectorAll('input').forEach((i) => (i.value = ''));
    box.open = false;
  } catch (e) {
    err.textContent = e.message;
  }
}

// ---- the place form (s064, s065, s066): one scrolling panel form built from the kit (name editor, pills, date field) ----
const pfLangs = () => languages.map((l) => ({ code: l.code, name: l.name })).sort((a, b) => a.name.localeCompare(b.name));
const pfTypes = (l) => types.filter((t) => t.geometry === 'point').map((t) => ({ code: t.code, name: typeLabel(t.code, l) })).sort((a, b) => a.name.localeCompare(b.name));
const pfShow = (el, text) => ((el.hidden = !text), (el.textContent = text || ''));
/** Fills a layers box with checkbox rows; `ids` = the layers to list, `on` = ticked. */
function pfLayerRows(box, ids, on) {
  const l = $('#lang').value;
  box.replaceChildren(
    ...ids.map((id) => {
      const r = kit.tpl('t-ex-lyrow'),
        i = r.querySelector('input');
      kit.fill(r, { name: lyName(lyById(id), l) });
      i.value = id;
      i.checked = on.includes(id);
      return r;
    })
  );
}
/** p: { names, type, date_from, date_to, height_m, certainty, radius_m, sources, lat, lon }. mode: 'new' (layers box) or 'edit'. */
function placeFormNode(p, mode) {
  const n = kit.tpl('t-ex-pform'),
    q = (s) => n.querySelector(s),
    l = $('#lang').value,
    mountain = p.type === 'mountain';
  kit.fill(n, { hint: 'Drag the red pin on the map to ' + (mode === 'new' ? 'place it' : 'move the place') + ', or type the coordinates below.' });
  fields.nameList(q('[data-names]'), pfLangs(), p.names && p.names.length ? p.names : [{ lang: l || 'en', name: '' }]);
  q('[data-addname]').addEventListener('click', () => {
    const rows = q('[data-names]').querySelectorAll('.ahm-name'),
      last = rows[rows.length - 1];
    fields.nameAdd(q('[data-names]'), last ? last._pills.dataset.value : l || 'en').querySelector('[data-value="name"]').focus();
  });
  const tp = q('[data-types]'),
    tlist = pfTypes(l);
  if (p.type && !tlist.some((x) => x.code === p.type)) tlist.push({ code: p.type, name: p.type }); // an unknown current type stays visible
  tp.dataset.value = p.type || '';
  const drawTypes = () =>
    kit.list(tp, tlist.map((x) => ({ id: x.code, name: x.name })), 't-ex-chip', (b, it) => {
      kit.fill(b, { label: it.name, count: '' });
      b.dataset.v = it.id;
      b.classList.toggle('on', tp.dataset.value === it.id);
      const ic = b.querySelector('[data-icon]');
      if (typeof mrCanvas === 'function' && ic.dataset.t !== it.id) {
        ic.replaceChildren(mrCanvas(it.id, 12));
        ic.dataset.t = it.id;
        ic.hidden = false;
      }
    });
  tp.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    tp.dataset.value = b.dataset.v;
    drawTypes();
    q('[data-when]').hidden = b.dataset.v === 'mountain'; // a mountain has a height instead of dates
    q('[data-height]').hidden = b.dataset.v !== 'mountain';
  });
  drawTypes();
  q('[data-when]').hidden = mountain;
  q('[data-height]').hidden = !mountain;
  q('[data-from]').append(fields.date(p.date_from || null, { label: 'Began' }));
  q('[data-to]').append(fields.date(p.date_to || null, { label: 'Ended' }));
  q('.pf-h').value = p.height_m ?? '';
  q('.pf-cert').value = p.certainty || '';
  const cert = q('[data-cert]'),
    certItems = [{ id: 'none', v: '', label: 'Not stated' }, ...Object.keys(CERT_LABELS).map((k) => ({ id: k, v: k, label: CERT_LABELS[k] }))];
  const drawCert = () =>
    kit.list(cert, certItems, 't-ex-chip', (b, it) => {
      kit.fill(b, { label: it.label, count: '' });
      b.dataset.v = it.v;
      b.classList.toggle('on', q('.pf-cert').value === it.v);
    });
  cert.addEventListener('click', (e) => {
    const b = e.target.closest('[data-chip]');
    if (!b) return;
    q('.pf-cert').value = b.dataset.v;
    drawCert();
  });
  drawCert();
  q('.pf-rad').value = p.radius_m ?? '';
  evidenceSourcesFill(q('.pf-srcs'), p.sources || []);
  q('.pf-lat').value = p.lat;
  q('.pf-lon').value = p.lon;
  if (mode === 'new' && layers.length) {
    q('[data-layersbox]').hidden = false;
    pfLayerRows(q('[data-layers]'), layers.map((x) => x.id).sort((a, b) => lyName(lyById(a), l).localeCompare(lyName(lyById(b), l))), lyState.open ? [lyState.open] : []);
  }
  if (mode === 'new') {
    // a first note may be written with the new place (it is tied to the same layers)
    const nf = noteFormNode(null, null);
    nf.classList.add('ex-fnote');
    nf.querySelector('[data-err="form"]').remove(); // its date error is shown with the form's
    q('[data-firstnote-body]').append(nf);
    q('[data-firstnote]').hidden = false;
  }
  n.addEventListener('click', (e) => e.target.closest('.pf-srcadd') && evidenceAddSource(n)); // T-046
  return n;
}
/** Checks the whole form: { value, errors }; errors = { names, from, to, height, radius, pos } (a readable text each). Shows nothing. */
function placeFormCheck(root) {
  const q = (s) => root.querySelector(s),
    err = {},
    v = {},
    t = (k, f) => {
      try {
        return f();
      } catch (e) {
        err[k] = e.message;
      }
    };
  v.names = t('names', () => {
    const names = fields.readNames(q('[data-names]'));
    if (!names.length) throw Error('Give the place at least one name.');
    names.forEach((x) => {
      if (!languages.some((l) => l.code === x.lang)) throw Error(`The language “${x.lang || '?'}” is not in the list. Ask an administrator to add it.`);
    });
    return names;
  });
  v.type = q('[data-types]').dataset.value || '';
  const mountain = v.type === 'mountain';
  v.from = v.to = v.height = null;
  if (mountain) {
    t('height', () => {
      const h = q('.pf-h').value.trim();
      if (h === '') return;
      v.height = Number(h);
      if (!Number.isInteger(v.height) || v.height < 0 || v.height > MAX_HEIGHT_M) throw Error(`Height must be a whole number of metres from 0 to ${MAX_HEIGHT_M}.`);
    });
  } else {
    v.from = t('from', () => fields.dateRead(q('[data-from] .ahm-date'), 'Began')) || null;
    v.to = t('to', () => fields.dateRead(q('[data-to] .ahm-date'), 'Ended')) || null;
    if (!err.from && !err.to) t('to', () => dateOrderCheck(v.from, v.to));
  }
  const lat = parseFloat(q('.pf-lat').value),
    lon = parseFloat(q('.pf-lon').value);
  if (!(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180)) err.pos = 'Latitude must be between −90 and 90, longitude between −180 and 180.';
  const ev = t('radius', () => evidenceRead(root, true)) || {};
  return { errors: err, value: { lat, lon, type: v.type, names: v.names, date_from: v.from, date_to: v.to, height_m: v.height, ...ev } };
}
/** Shows each error under its field (and marks the field); '' clears. */
function placeFormShowErrors(root, errors) {
  root.querySelectorAll('[data-err]').forEach((el) => pfShow(el, errors[el.dataset.err]));
  root.querySelectorAll('[data-field]').forEach((el) => el.classList.toggle('input-error', !!errors[el.dataset.field]));
}
/** Reads and checks the form inside root. Returns the fields the server expects, or throws the first readable error. */
function readPlaceForm(root) {
  const r = placeFormCheck(root),
    first = Object.values(r.errors)[0];
  if (first) throw Error(first);
  return r.value;
}
// ---- the note form (s046, s067) ----
function noteFormNode(p, note) {
  const n = kit.tpl('t-ex-nform'),
    q = (s) => n.querySelector(s),
    l = $('#lang').value;
  q('[data-lang]').append(fields.pills(pfLangs(), note ? note.lang : l || 'en'));
  q('[data-date]').append(fields.date(note ? note.date || null : null, { label: 'Note date' }));
  q('.n-title').value = note ? note.title : '';
  q('.n-text').value = note ? (noteText[note.id] || note.text).trim() : '';
  const mine = p ? layers.filter((x) => lyMembers[x.id].has(p.id)).map((x) => x.id) : [];
  if (mine.length) {
    q('[data-layersbox]').hidden = false;
    pfLayerRows(q('[data-layers]'), mine, note ? note.layers || [] : [...(lyState.open ? [lyState.open] : []), ...lyState.only].filter((id) => mine.includes(id)));
  }
  return n;
}
/** The note of a note form, or null when it is empty; throws the readable error. `required`: the text must be written. */
function readNoteForm(root, required) {
  const q = (s) => root.querySelector(s),
    text = q('.n-text').value.trim(),
    err = {};
  if (!text) {
    if (required) err.text = 'Write the note text.';
  } else if (!q('.n-title').value.trim()) err.title = 'A note needs a title.';
  let date = null;
  if (!Object.keys(err).length && text) {
    try {
      date = fields.dateRead(q('[data-date] .ahm-date'), 'Note date');
    } catch (e) {
      err.form = e.message;
    }
  }
  const layersOn = [...root.querySelectorAll('[data-layers] input:checked')].map((i) => i.value);
  return { err, note: text ? { lang: q('[data-lang] > *').dataset.value, title: q('.n-title').value.trim(), date, text } : null, layers: layersOn };
}
