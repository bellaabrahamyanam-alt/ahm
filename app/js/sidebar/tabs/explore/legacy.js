// What the Explore tab takes from the classic scripts: data, search, server calls, classic controls. Not reactive:
// read store.version first. Temporary, until those parts are modules.
import { checkPlace, pointTypes } from './logic/form.mjs';
import { CERT_LABELS } from './logic/evidence.mjs';

const $1 = (selector) => document.querySelector(selector);
const pageLang = () => $1('#lang')?.value ?? '';
const langChoices = () => languages.map((l) => ({ code: l.code, name: langName(l.code) }));
const symbolUrls = new Map();

/** The symbol of a place type as a data URL (cached). */
function symbolUrl(type) {
  if (!symbolUrls.has(type)) symbolUrls.set(type, iconCanvas(type, 16, 2).toDataURL());
  return symbolUrls.get(type);
}

export const legacy = {
  canEdit: () => !!AHM_CONFIG.canEdit,
  loggedIn: () => !!AHM_CONFIG.loggedIn,
  loginUrl: () => AHM_CONFIG.loginUrl,
  url: () => AHM_CONFIG.url,
  lang: pageLang,
  query: () => $1('#q')?.value ?? '',

  // ---- data ----
  places: () => places,
  place: (id) => places.find((p) => p.id === id),
  notes: () => notes,
  notesOf: (id) => by[id] || [],
  byPlace: () => by,
  sources: () => sources,
  source: (id) => sourceById(id),
  setData(p, n) {
    places = p;
    notes = n;
    by = {};
    n.forEach((x) => (by[x.place] ??= []).push(x));
  },
  async reload() {
    return Promise.all([loadPlaces(), loadNotesIndex()]);
  },

  // ---- words ----
  label: (p) => label(p, pageLang()),
  typeName: (type) => typeLabel(type, pageLang()),
  langName: (code) => langName(code),
  when: (p) => placeWhen(p) || '',
  oldName: (p, query) => nameMatch(p, query, pageLang()),
  momentText: () => (timeActive() ? dateText({ fmt: 'y', ts: timeState.at, mode: 'approx', ts_to: null }) : ''),
  dateText: (d) => (d ? dateText(d) : ''),
  iconUrl: symbolUrl,

  // ---- the filters and the search ----
  filters: () => state,
  layerFilters: () => lyFilterCount(),
  searchOptions: () => ({ q: $1('#q')?.value ?? '', lang: pageLang(), sort: $1('#sort')?.value ?? 'name', period: periodBounds(), certainty: state.certainty, sources: state.sources }),
  run: () => run(legacy.searchOptions()),
  periodActive: () => periodActive(),
  periodText() {
    const [a, b] = ['from', 'to'].map((which) => fields.dateSafe(periodNode(which)));
    return spanText(a && !a.error ? a : null, b && !b.error ? b : null);
  },
  halo: (id) => lyHalo(id),
  look: (p) => timeLook(p),
  clearPeriod: () => initPeriod(),
  stopMoment: () => tbOff(),
  clearLayerFilters: () => lyClearFilters(),
  /** One format for both period fields: the one chosen in `which` is copied to the other. */
  copyFormat(which) {
    const a = periodNode(which),
      b = periodNode(which === 'from' ? 'to' : 'from');
    if (a && b && a.dataset.fmt !== b.dataset.fmt) fields.dateSetFmt(b, a.dataset.fmt);
  },
  /** The language filter: the top languages as chips, the rest in the "+N" picker; it takes one language. */
  langFilter(items, chosen, picked) {
    const node = fields.langFilter(items, chosen ? [chosen] : [], 5);
    node.addEventListener('change', () => picked(node.selected().find((c) => c !== chosen) || ''));
    return node;
  },
  /** Writes the language filter and tells everyone who listens to it. */
  setLang(code) {
    $1('#lang').value = code;
    $1('#lang').dispatchEvent(new Event('input', { bubbles: true }));
  },
  clearSearch() {
    ['#q', '#lang'].forEach((i) => ($1(i).value = ''));
    searchFieldSync();
  },
  clearQuery() {
    $1('#q').value = '';
    searchFieldSync();
  },
  bordersFollow: () => window.shRefresh?.(),
  typeList: () => renderTypes(), // the Place types fold of More shows the same names and counts

  // ---- the open place ----
  current: () => cur,
  setCurrent: (p) => (cur = p),
  setNoteTexts: (texts) => (noteText = texts),
  noteText: (n) => String(noteText[n.id] ?? n.text).trim(),
  setPick: (p) => (pick = p),
  picked: () => pick,
  tabName: () => curTab,
  showTab: (name) => tab(name),
  choosing: () => !!lyState.editing,
  chooseMember: (id) => lyToggleMember(id),
  noteBody: (n) => loadNoteBody(n).catch(() => n.text),
  sortNotes: (list) => list.sort((a, b) => byDateKey({ date_from: a.date }, { date_from: b.date }) || a.title.localeCompare(b.title)),
  /** The open layers that limit the notes of a place (null = no limit) and the test of one note. */
  scope: (id) => lyScope(id, true),
  noteVisible: (n, scope) => lyNoteVisible(n, scope),
  showAllNotes: () => (lyState.noteAll = true),
  layerName: (id) => lyName(lyById(id), pageLang()),
  layersOf(id) {
    const chip = (x, color) => ({ id: x.id, name: lyName(x, pageLang()), color });
    return {
      items: layers.filter((x) => lyMembers[x.id].has(id)).map((x) => chip(x, x.color)),
      free: layers.filter((x) => !lyMembers[x.id].has(id)).map((x) => chip(x, x.color || 'var(--ahm-muted)')),
    };
  },
  openLayer: (id) => lyOpen(id),
  async changeLayer(layerId, op, placeId) {
    await postJSON(AHM_CONFIG.url.layerSave, { layer_members: { id: layerId, [op]: [placeId] } });
    await lyReload();
  },
  reloadLayers: () => lyReload(),
  routesThrough: (id) => (typeof shapes !== 'undefined' ? routesThrough(shapes.filter(isRoute), id) : []).map((r) => ({ id: r.id, label: shapeName(r, pageLang()) })),
  openRoute: (id) => rtOpen(id, true),
  startRoute(id) {
    tab('routes');
    rtStartDraw({ mode: 'new', startPlace: id });
  },
  findRoute: (id) => window.rtFindFrom?.(id),
  directions: (end, point) => act(end, point),
  openBorder: (id) => window.shOpen?.(id),
  borderName: (id) => shapeName(shapeById(id), pageLang()),
  geocode: (query) => geocode(query, pageLang() || 'en'),
  toast: (message) => dialogs.toast(message, 'error'),
  hasDialogs: () => typeof dialogs !== 'undefined',

  // ---- the chrome around the card ----
  /** Where the card is: the dock under the list, the whole panel, or in its row. */
  chrome({ docked, full, editing }) {
    $1('#detail').hidden = !docked;
    $1('#dock').classList.toggle('max', full);
    document.body.classList.toggle('ex-full', full);
    document.body.classList.toggle('ex-form', full && editing);
    dockSync();
  },
  reveal(id) {
    const row = $1(`#list li[data-id="${id}"]`);
    if (row) revealRow(row);
  },
  keepMax: (full) => {
    try {
      localStorage.setItem('ahm-dock-max', full ? '1' : '0');
    } catch (e) {
      /* a browser without storage */
    }
  },
  setHash: (hash) => history.replaceState(null, '', hash || location.pathname + location.search),
  /** The card folds with a transition only where the height can animate and the reader allows motion. */
  animates: () => typeof CSS !== 'undefined' && CSS.supports('interpolate-size: allow-keywords') && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  /** The scroll of the card body in the dock survives a redraw. */
  cardScroll: () => $1('#detail .ex-b')?.scrollTop ?? 0,
  setCardScroll: (top) => {
    const body = $1('#detail .ex-b');
    if (body && top) body.scrollTop = top;
  },
  /** Folds the long notes of the card to 3 lines; → how many are long and how many are folded. */
  fitNotes(root, open) {
    const found = { longs: 0, folded: 0 };
    root.querySelectorAll('.ex-note').forEach((note) => {
      const isOpen = open.has(note.dataset.nid),
        long = fields.noteFit(note, isOpen);
      if (long) found.longs++;
      if (long && !isOpen) found.folded++;
    });
    return found;
  },
  noteIds: (root) => [...root.querySelectorAll('.ex-note')].map((n) => n.dataset.nid),

  // ---- the notes of the card (the classic note list and form, actions.js) ----
  drawNotes: (host, items, after) => noteList(host, { key: 'place', items, can: !!AHM_CONFIG.canEdit, managed: true, after }),
  /** The note form in the notes of the card; `note` is null for a new one. */
  openNoteForm(root, note, place, save, cancel) {
    const l = pageLang(),
      mine = layers.filter((x) => lyMembers[x.id].has(place.id)).sort((a, b) => lyName(a, l).localeCompare(lyName(b, l))),
      context = [...(lyState.open ? [lyState.open] : []), ...lyState.only];
    noteOpenIn(root.querySelector('[data-notes]'), {
      title: (note ? 'Edit note' : 'New note') + ' · ' + label(place, l),
      note,
      layers: mine.map((x) => ({ id: x.id, name: lyName(x, l) })),
      checked: note ? note.layers || [] : context.filter((id) => mine.some((x) => x.id === id)),
      save,
      cancel,
    });
  },
  askDeleteNote: (row, note) => noteAsk(row, `Delete the note “${note.title}”? It is removed from this place.`),

  // ---- the place form: the classic name, pill and date controls ----
  /**
   * The controls and values of the form for p = { names, type, date_from, date_to, height_m, lat, lon, certainty, radius_m,
   * sources } (dates are date objects or null). o.pin shows the "drag the pin" line, o.layers offers the layers.
   */
  formModel(p, o, onType) {
    const l = pageLang(),
      names = document.createElement('div');
    names.className = 'ex-pfnames';
    names.dataset.names = '';
    fields.nameList(names, langChoices(), p.names?.length ? p.names : [{ lang: l || 'en', name: '' }]);
    const type = fields.typePills(pointTypes(types, p.type, (code) => typeLabel(code, l)), p.type),
      cert = fields.pills([{ code: '', name: 'Not stated' }, ...Object.entries(CERT_LABELS).map(([code, name]) => ({ code, name }))], p.certainty || '', { label: (i) => i.name });
    type._pills.forEach((b) => {
      const icon = Object.assign(document.createElement('img'), { className: 'ti', alt: '', src: symbolUrl(b.dataset.code) });
      b.prepend(icon); // the colour marker of the type (s064)
    });
    type.addEventListener('change', () => onType(type.dataset.value));
    const context = [...(lyState.open ? [lyState.open] : []), ...lyState.only];
    return {
      names,
      type,
      cert,
      from: fields.date(p.date_from || null),
      to: fields.date(p.date_to || null),
      mountain: p.type === 'mountain',
      pin: !!o.pin,
      height: p.height_m ?? '',
      radius: p.radius_m ?? '',
      lat: p.lat ?? '',
      lon: p.lon ?? '',
      sources: sources.slice(),
      ticked: p.sources || [],
      layers: o.layers
        ? layers
            .map((x) => ({ id: x.id, name: lyName(x, l), ticked: context.includes(x.id) }))
            .sort((a, b) => a.name.localeCompare(b.name))
        : [],
    };
  },
  addName(root) {
    const list = root.querySelector('[data-names]'),
      row = fields.nameAdd(list, list.lastElementChild?._pills.dataset.value);
    row.querySelector('[data-value=name]').focus();
  },
  /** Reads and checks the form: every problem is shown under its own field, then one Error stops the caller. */
  readForm(root) {
    const q = (s) => root.querySelector(s),
      text = (f) => q(`[data-f=${f}]`).value.trim();
    kit.clear(root);
    const raw = {
      type: q('[data-type] .ahm-pills').dataset.value,
      names: [],
      from: null,
      to: null,
      height: text('height'),
      radius: text('radius'),
      lat: text('lat'),
      lon: text('lon'),
      certainty: q('[data-cert] .ahm-pills').dataset.value,
      sources: [...root.querySelectorAll('[data-srcs] input:checked')].map((i) => i.value),
    };
    try {
      raw.names = fields.readNames(q('[data-names]'));
    } catch (e) {
      raw.nameError = e.message;
    }
    if (raw.type !== 'mountain') {
      try {
        raw.from = fields.dateRead(q('[data-from] .ahm-date'), 'Began');
        raw.to = fields.dateRead(q('[data-to] .ahm-date'), 'Ended');
      } catch (e) {
        raw.dateError = e.message;
      }
    }
    const { errors, value } = checkPlace(raw, { langs: languages.map((x) => x.code), dateOrder: dateOrderCheck });
    const fieldOf = {
      names: () => (raw.names.length || raw.nameError ? q('[data-names]') : q('.ahm-name [data-value=name]') || q('[data-names]')),
      height: () => q('[data-f=height]').closest('label'),
      radius: () => q('[data-f=radius]').closest('label'),
      when: () => q('[data-when]'),
      position: () => q('[data-f=lat]').closest('.ex-pos'),
    };
    errors.forEach(([field, message]) => kit.invalid(fieldOf[field](), message));
    if (errors.length) throw Object.assign(Error('Check the fields marked in red.'), { invalid: true });
    return value;
  },
  ticked: (root, selector) => [...root.querySelectorAll(selector + ' input:checked')].map((i) => i.value),
  /** The "New source" box of the form: saves it and gives the new list; null when it was refused. */
  async addSource(root) {
    const box = root.querySelector('[data-newsrc]'),
      title = box.querySelector('[data-f=st]'),
      value = (f) => box.querySelector(`[data-f=${f}]`).value.trim();
    kit.clear(box);
    if (!title.value.trim()) return void kit.invalid(title, 'Give the source a title.');
    try {
      const saved = await postJSON(AHM_CONFIG.url.sourceSave, { title: value('st'), citation: value('sc'), url: value('su') });
      sources = (await loadSources()).slice();
      const ticked = legacy.ticked(root, '[data-srcs]').concat(saved.id);
      box.querySelectorAll('input').forEach((i) => (i.value = ''));
      box.open = false;
      return { sources: sources.slice(), ticked };
    } catch (e) {
      return void kit.invalid(title, e.message);
    }
  },
  /** Where the pin is dragged to, into the fields of the form. */
  setPosition(root, { lat, lon }) {
    root.querySelector('[data-f=lat]').value = lat.toFixed(6);
    root.querySelector('[data-f=lon]').value = lon.toFixed(6);
  },
  position: (root) => [parseFloat(root.querySelector('[data-f=lon]').value), parseFloat(root.querySelector('[data-f=lat]').value)],

  // ---- the old new-place dialog (#dlg): no page reaches it any more; browser tests open it ----
  openDialog(point, mount) {
    dlg = { mode: 'place', p: point };
    $1('#dErr').textContent = '';
    $1('#dTitle').textContent = 'New place';
    mount($1('#dPlaceForm'));
    lyDlgLayers();
    noteFill($1('#dNote'), null);
    $1('#dlg').showModal();
  },
  async saveDialog(send) {
    const body = {},
      tagged = lyDlgChecked();
    try {
      body.place = legacy.readForm($1('#dPlaceForm'));
      if (tagged.length) body.layer_ids = tagged;
      if ($1('#dNote [data-f="text"]').value.trim()) {
        // a new place may come without a note
        body.note = noteRead($1('#dNote'), null);
        if (tagged.length) body.note.layers = tagged;
      }
      await send(body);
      $1('#dlg').close();
    } catch (e) {
      $1('#dErr').textContent = e.message;
    }
  },
};
