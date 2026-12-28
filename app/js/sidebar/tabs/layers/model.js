// What the views of the tab show, worked out from the classic data and the view state. Each function is read inside a
// memo: it reads store.version first, so a change of the data or of the filters works it out again.
import { retry } from './commands.js';
import { legacy } from './legacy.js';
import { triValue } from './logic/filters.mjs';
import { countText, descriptionsFor, listRows, metaText, moreText, noteCount } from './logic/list.mjs';
import { counts, pickRows } from './logic/members.mjs';
import { category, expanded, pickQuery, query, version } from './store.js';

const indexById = (items) => new Map(items.map((x) => [x.id, x]));

/** The list: the ids shown, the count line, the empty line and the loading or error block. */
export function listView() {
  version();
  const { loaded, error } = legacy.status(),
    all = legacy.layers(),
    data = { categories: legacy.categories(), notes: legacy.notes(), norm: legacy.norm, name: legacy.name },
    rows = listRows(all, { query: query(), category: category() }, data);
  return {
    open: !!legacy.lyState().open,
    rows,
    count: loaded ? String(rows.length) : '',
    countText: loaded ? countText(rows.length, all.length) : '',
    empty: !loaded || rows.length ? '' : all.length ? 'No layers match.' : 'No layers yet.',
    block: error ? legacy.stateNode('error', error, retry) : loaded ? null : legacy.stateNode('loading', 'Loading layers…'),
  };
}

export function categoryOptions() {
  version();
  return legacy
    .categories()
    .map((c) => ({ id: c.id, name: legacy.categoryName(c.id), selected: category() === c.id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const NO_CARD = { name: '', category: '', meta: '', tri: 'show', color: '', open: false };

export function cardHead(id) {
  version();
  const ly = legacy.get(id);
  if (!ly) return NO_CARD;
  const layerState = legacy.lyState();
  return {
    name: legacy.name(ly),
    category: legacy.categoryName(ly.category),
    meta: metaText(ly, legacy.when(ly)),
    tri: triValue(layerState, id),
    color: ly.color || undefined,
    open: layerState.open === id,
  };
}

/** The rows of the members of one kind: id -> { name, icon() }. */
function memberRows(layer, key, items, name, icon) {
  const all = indexById(items),
    rows = new Map();
  for (const m of layer.members) {
    const x = all.get(m[key]);
    if (x) rows.set(x.id, { name: name(x), icon: () => icon(x.type) });
  }
  return rows;
}

/** What the open card shows under its head; null when the layer is gone. */
export function detail(id) {
  version();
  const layer = legacy.get(id);
  if (!layer) return null;
  const lang = legacy.lang(),
    texts = descriptionsFor(layer, lang),
    placeRows = memberRows(layer, 'place', legacy.places(), legacy.placeName, legacy.placeIcon),
    shapeRows = memberRows(layer, 'shape', legacy.shapes(), legacy.shapeName, legacy.shapeIcon),
    all = expanded().includes(id),
    placeIds = [...placeRows.keys()];
  return {
    can: legacy.canEdit(),
    admin: legacy.canAdmin(),
    names: layer.names.map((n) => n.name + ' [' + n.lang + ']').join(' · '),
    severalNames: layer.names.length > 1,
    descriptions: texts.map((x) => ({ text: x.text, language: texts.length > 1 ? legacy.languageName(x.lang) : '' })),
    placeRows,
    placeCount: placeIds.length,
    shownPlaces: all ? placeIds : placeIds.slice(0, 3),
    more: moreText(all, placeIds.length),
    shapeRows,
    shapeIds: [...shapeRows.keys()],
    notes: noteCount(legacy.notes(), id, lang),
  };
}

// ---- choosing places and borders ----
export function delta() {
  version();
  const layerState = legacy.lyState(),
    layer = legacy.get(layerState.editing);
  return layer ? counts(layer, layerState.staged) : ['+0', '−0'];
}
export const ticked = (id) => (version(), !!legacy.lyState().staged?.has(id));

function pickList(items, name, tag) {
  version();
  const all = indexById(items),
    ids = pickRows(items, pickQuery(), { norm: legacy.norm, name });
  return { ids, rows: new Map(ids.map((id) => [id, { name: name(all.get(id)), tag: tag(all.get(id)) }])) };
}
export const placePicks = () => pickList(legacy.places(), legacy.placeName, legacy.placeType);
export const shapePicks = () => pickList(legacy.shapes(), legacy.shapeName, legacy.shapeType);

/** The chips of the Explore filters. */
export function chips() {
  version();
  const layerState = legacy.lyState();
  return [...[...layerState.only].map((id) => ['only', 'only', id]), ...[...layerState.hide].map((id) => ['hide', 'not in', id])]
    .filter(([, , id]) => legacy.get(id))
    .map(([kind, word, id]) => ({ kind, id, text: word + ' · ' + legacy.name(legacy.get(id)) }));
}
