// What the Layers tab takes from the classic scripts: data, server calls, classic controls. Not reactive: read
// store.version first.
import { dateModes, layerBody } from './logic/form.mjs';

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

function descriptionRow(d) {
  return { pills: fields.pills(languages, d.lang), text: d.text };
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

  /** The values and the classic controls of the form of `layer` (null: a new one). `used`: a colour was chosen. */
  formModel(layer, used) {
    const l = pageLanguage() || 'en',
      names = kit.tpl('t-mr-names');
    kit.fill(names, { codeNote: 'Language missing? Ask an administrator (More › Languages).' });
    fields.nameList(names.querySelector('[data-names]'), languages, layer ? layer.names : [{ lang: l, name: '' }], { period: false });
    return {
      id: layer?.id,
      title: layer ? 'Edit layer' : 'Add layer',
      card: layer ? { title: lyName(layer, l), sub: layer.category ? catName(catById(layer.category), l) : '', color: layer.color || '#cfc9a6' } : null,
      names,
      descriptions: (layer ? layer.descriptions : []).map(descriptionRow),
      categories: categories.map((c) => ({ id: c.id, name: catName(c, l) })),
      category: layer?.category || '',
      from: fields.date(layer && layer.date_from, dateModes(layer && layer.date_from)),
      to: fields.date(layer && layer.date_to, dateModes(layer && layer.date_to)),
      useColor: !!layer?.color,
      colour: colourControl(layer?.color || '', used),
    };
  },
  descriptionRow: () => descriptionRow({ lang: pageLanguage() || 'en', text: '' }),
  addName: (model) => fields.nameAdd(model.names.querySelector('[data-names]')),
  focusName: (model) => model.names.querySelector('[data-value="name"]')?.focus(),
  /** What is in the form now; throws with the message to show. */
  readForm(model, rows) {
    const names = fields.readNames(model.names.querySelector('[data-names]'));
    if (!names.length) throw Error('Give the layer at least one name.');
    const from = fields.dateRead(model.from, 'From'),
      to = fields.dateRead(model.to, 'To');
    dateOrderCheck(from, to);
    return layerBody({
      id: model.id,
      names,
      descriptions: rows.map((r) => ({ lang: r.pills.dataset.value, text: r.text })),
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
