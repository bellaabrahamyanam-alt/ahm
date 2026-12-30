// What the Layers tab takes from the classic scripts: data, server calls, classic controls. Not reactive: read
// store.version first.
import { layerBody } from './logic/form.mjs';

const $1 = (selector) => document.querySelector(selector);
const pageLanguage = () => $1('#lang').value;

/** The colour swatches of the form, with the custom colour. `used` is called when a colour is chosen. */
function colourControl(stored, used) {
  const box = document.createElement('div'),
    all = UI_SWATCHES.slice();
  box.className = 'ahm-colours';
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', 'Colour');
  box.dataset.swatches = '';
  if (stored && !all.some((c) => c.toLowerCase() === stored.toLowerCase())) all.push(stored);
  fields.swatches(box, { color: stored, colors: all, name: 'lycol', custom: 'lyCustom' });
  const pick = box.querySelector('input[type="color"]');
  const custom = () => pick.parentElement.classList.contains('ahm-on');
  box.addEventListener('change', used);
  pick.addEventListener('input', () => {
    box.querySelectorAll('input[type="radio"]').forEach((r) => (r.checked = false));
    pick.parentElement.classList.add('ahm-on');
    used();
  });
  box.addEventListener('input', (e) => e.target.type === 'radio' && pick.parentElement.classList.remove('ahm-on'));
  return {
    box,
    custom: () => (custom() ? pick.value : null),
    swatch: () => box.querySelector('input[type="radio"]:checked')?.value,
    /** "Use a colour" was ticked and nothing is chosen: the first swatch. */
    ensure() {
      if (!box.querySelector('input:checked') && !custom()) box.querySelector('input').checked = true;
    },
  };
}

export const legacy = {
  canEdit: () => !!AHM_CONFIG.canEdit,
  canAdmin: () => !!AHM_CONFIG.canLayerAdmin,
  layers: () => layers,
  get: (id) => layers.find((ly) => ly.id === id),
  lyState: () => lyState,
  status: () => ({ loaded: lyLoaded, error: lyError }),
  lang: pageLanguage,
  categories: () => categories,
  notes: () => layerNotes,
  places: () => places,
  shapes: () => shapes,
  norm: (text) => norm(text),
  name: (ly) => lyName(ly, pageLanguage()),
  categoryName: (id) => catName(catById(id), pageLanguage()),
  when: (ly) => lyWhen(ly),
  placeName: (p) => label(p, pageLanguage()),
  shapeName: (s) => shapeName(s, pageLanguage()),
  placeType: (p) => typeLabel(p.type, pageLanguage()),
  shapeType: (s) => shapeType(s.type).label,
  languageName: (code) => langName(code),
  placeIcon: (type) => mrCanvas(type, 20),
  shapeIcon: (type) => mrShapeImg(type),
  swatch: () => UI_SWATCHES[0],
  corners(id) {
    const ps = places.filter((p) => lyMembers[id]?.has(p.id)),
      ss = shapes.filter((s) => lyMembers[id]?.has(s.id));
    return [...ps.map((p) => [p.lon, p.lat]), ...ss.flatMap((s) => bboxCorners(geomBBox(s.geometry)))];
  },

  /** The loading block or the load error, as every tab shows it. */
  stateNode(kind, text, retry) {
    const box = document.createElement('div');
    kit.state(box, kind, text, retry);
    return box.firstElementChild;
  },
  /** The notes of one layer, with their own form (layers-notes.js). */
  drawNotes: (host, layer) => lyNotes(host, layer, { can: !!AHM_CONFIG.canEdit, l: pageLanguage() }),
  addNote: (layer, button) => lyNoteForm(layer, null, lyNoteHost(button)),

  /** The values of the form of `layer` (null: a new one), with the classic swatches. `used`: a colour was chosen. */
  formModel(layer, used) {
    const l = pageLanguage() || 'en';
    return {
      id: layer?.id,
      title: layer ? 'Edit layer' : 'Add layer',
      card: layer ? { title: lyName(layer, l), sub: layer.category ? catName(catById(layer.category), l) : '', color: layer.color || '#cfc9a6' } : null,
      langs: languages,
      names: layer ? layer.names : [{ lang: l, name: '' }],
      descriptions: (layer ? layer.descriptions : []).map((d) => ({ lang: d.lang, text: d.text })),
      categories: categories.map((c) => ({ id: c.id, name: catName(c, l) })),
      category: layer?.category || '',
      from: layer?.date_from || null,
      to: layer?.date_to || null,
      useColor: !!layer?.color,
      colour: colourControl(layer?.color || '', used),
    };
  },
  descriptionRow: () => ({ lang: pageLanguage() || 'en', text: '' }),
  focusName: () => $1('#lyFormBox [data-value="name"]')?.focus(),
  /** What is in the form now; throws with the message to show. */
  readForm(model, rows) {
    const q = (selector) => $1('#lyFormBox ' + selector);
    const names = fields.readNames(q('[data-names]'));
    if (!names.length) throw Error('Give the layer at least one name.');
    const from = fields.dateRead(q('[data-from] .ahm-date'), 'From'),
      to = fields.dateRead(q('[data-to] .ahm-date'), 'To');
    dateOrderCheck(from, to);
    return layerBody({
      id: model.id,
      names,
      descriptions: rows.map((r) => ({ lang: r.lang, text: r.text })),
      category: model.category,
      from,
      to,
      useColor: model.useColor,
      custom: model.colour.custom(),
      swatch: model.colour.swatch(),
      fallback: UI_SWATCHES[0],
    });
  },

  post: (url, body) => postJSON(url, body),
  urls: () => AHM_CONFIG.url,
  confirmDelete: (name) => dialogs.confirm('delete-layer', { name }),
  update: () => update(),
  tab: () => tab('layers'),
  setHash: (hash) => history.replaceState(null, '', hash || location.pathname + location.search),
  toTop: () => ($1('#tab-layers').scrollTop = 0),
  showList: () => $1('#ly-list-view')?.scrollIntoView({ block: 'start' }),
  showPlace: (id) => show(id),
  showShape: (id) => window.shOpen?.(id),
  /** The names that other scripts, and the tests, may replace. */
  published: { reload: () => window.lyReload(), fail: (e) => window.lyFail(e) },
};
