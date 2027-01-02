// What the Borders and Rivers tab takes from the classic scripts: data and shared builders. Not reactive.
import { mapLook } from './logic/features.mjs';
import { borderKind, osmLink, riverKind } from './logic/kind.mjs';
import { borderTab, riverTab } from './logic/tab.mjs';

const lang = () => document.getElementById('lang').value;

const certainty = (s) =>
  [s.certainty ? CERT_LABELS[s.certainty] : '', s.radius_m ? 'about ' + radiusText(s.radius_m) : '']
    .filter(Boolean)
    .join(', ');

/** The open card of one border or river, as plain values and the builders that other tabs share. */
function card(id) {
  const s = shapeById(id),
    kind = isRiver(s) ? riverKind : borderKind,
    l = lang(),
    can = shCan(),
    cert = certainty(s),
    versions = shapeVersions(s),
    inside = layers.filter((ly) => lyMembers[ly.id]?.has(s.id)),
    item = (ly) => ({ id: ly.id, name: lyName(ly, l), color: ly.color }),
    area = shapeKind(s.geometry) === 'area';
  return {
    kind,
    id: s.id,
    can,
    path: !!geomToDraw(s.geometry),
    names: kind.names(s.names, shapeName(s, l)),
    versions: versions.length
      ? [...versions, s]
          .sort((a, b) => dateKey(a.date_from) - dateKey(b.date_from))
          .map((v) => ({ sid: v.id, label: shapeWhen(v) || kind.undated, current: v.id === s.id }))
      : [],
    certainty: cert ? 'Certainty: ' + cert : '',
    sources: (s.sources || [])
      .map(sourceById)
      .filter(Boolean)
      .map((x) => ({ title: x.title, tip: x.citation || '', href: /^https?:\/\//i.test(x.url || '') ? x.url : '' })),
    noteCount: layerNotes.filter((n) => n.layer === s.id && (!l || n.lang === l)).length,
    osm: osmLink(s.source),
    look: {
        prefix: 'sh',
        color: s.color,
        opacity: s.opacity,
        opLabel: area ? 'Fill opacity' : 'Line opacity',
        minOpacity: 0,
        width: area ? null : s.width || shapeType(s.type).width,
        label: s.label,
        disabled: !can,
      },
    membership: {
      items: inside.map(item),
      free: layers.filter((ly) => !inside.includes(ly)).map(item),
        can,
        label: 'In layers',
        onOpen: lyOpen,
        onLeave: (lid) => shLayerChange(s, lid, 'remove'),
        onAdd: (lid) => shLayerChange(s, lid, 'add'),
      },
    fillNotes: (host) => lyNotes(host, s, { can, l }),
  };
}

/** The open form of a shape as a node; `refs` are its shared pickers. `parts` renders the Solid fields. */
function form(f, parts) {
  const l = lang(),
    tabKind = sh.mode === 'rivers' ? riverTab : borderTab,
    prev = f.prevId && shapeById(f.prevId),
    inline = !!f.id && !prev,
    names = f.names && f.names.length ? f.names : [{ lang: l || 'en', name: '' }],
    title = prev
      ? 'New version of “' + shapeName(prev, l) + '”'
      : f.id
        ? 'Edit “' + shapeName(f, l) + '”'
        : tabKind.newTitle(f.kind),
    frame = fields.form(inline ? tabKind.editTitle : title, { save: prev ? 'Save version' : 'Save' }),
    ticked = f.sources || [],
    types = shTypeList(),
    node = Object.assign(document.createElement('div'), { className: 'bd-view bd-form' + (prev ? ' bd-newver' : '') }),
    q = (x) => node.querySelector(x);
  frame.id = 'shForm';
  node.append(frame);
  if (!inline) {
    const sub = prev
      ? `Move the points on the map, then save with the dates when this shape was true. “${shapeWhen(prev) || 'no dates'}” stays as it is.`
      : f.id
        ? 'Names, type, dates and sources. The outline is changed with Edit shape.'
        : 'Name it, choose a type and give the dates it was true.';
    frame.querySelector('.ahm-title').replaceWith(parts.banner(title, sub));
  }
  parts.body(frame.querySelector('[data-body]'), {
    langs: languages.map((x) => ({ code: x.code, name: langName(x.code) })),
    lang,
    names,
    codeNote: prev ? '' : LANG_HINT,
    // the type marker in front of the name, as in s033
    types: types.map((t) => ({ code: t, name: SHAPE_TYPES[t].label, node: shIconNode(t, 'area') })),
    type: f.type || types[0] || 'territory',
    from: f.date_from || null,
    to: f.date_to || null,
    certainty: f.certainty,
    closePrev: !!(prev && !prev.date_to),
    sources: sources.map((x) => ({ id: x.id, title: x.title, ticked: ticked.includes(x.id) })),
  });
  // the frame's Save | Cancel is the shared pinned bar
  frame.querySelectorAll('.ahm-pin > button').forEach((x) => {
    x.dataset.shact = x.dataset.act;
    x.classList.remove('btn-soft');
    x.onclick = () => (x.dataset.act === 'save' ? shSaveForm() : shCancelForm());
  });
  node.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!sh.form) return;
    if (act === 'srcadd') evidenceAddSource(q('#shForm')); // the shared part of the place form (placeform.js)
  });
  return { node, inline };
}

/** What the form says; throws the message to show. */
function readForm(root) {
  const names = fields.readNames(root.querySelector('[data-names]'));
  if (!names.length) throw Error('Give the border at least one name.');
  names.forEach((n) => {
    if (!languages.some((l) => l.code === n.lang))
      throw Error(`The language “${n.lang || '?'}” is not in the list. Ask an administrator to add it.`);
  });
  const type = root.querySelector('[data-type] .ahm-pills').dataset.value;
  if (!type) throw Error('Choose a type. If there is none, an administrator adds one in More > Types.');
  const from = fields.dateRead(root.querySelector('[data-from] .ahm-date'), 'Began'),
    to = fields.dateRead(root.querySelector('[data-to] .ahm-date'), 'Ended');
  dateOrderCheck(from, to);
  return { names, type, date_from: from, date_to: to, ...evidenceRead(root, false) };
}

/** What the drawing panel says, from the tool that is on. */
function drawModel(d) {
  const river = sh.river,
    line = d.kind === 'line' && d.mode === 'new',
    loaded = river.lines.length
      ? river.lines.length + ' river lines loaded (blue). Click near the start, then near the end. '
      : '';
  return {
    title:
      d.mode === 'version'
        ? 'New version: move the points'
        : d.mode === 'edit'
          ? 'Editing the shape'
          : d.kind === 'area'
            ? 'Drawing an area'
            : sh.mode === 'rivers'
              ? 'Drawing a river'
              : 'Drawing a line',
    vnote:
      d.mode === 'version'
        ? 'The outline you started from is not changed. Move the points to the outline for the other time, then press Next to give its dates.'
        : '',
    river: line,
    follow: river.on,
    query: river.q,
    message: river.on ? loaded + 'Type the river name and press Find.' : '',
    finish: d.mode === 'version' ? 'Next: dates' : d.mode === 'edit' ? 'Save shape' : 'Finish',
  };
}

/** The import of a file, as the classic code did it: the first type of the tab, one create per outline. */
const fileImport = {
  full: () => ({ label: (SHAPE_TYPES[shTypeList()[0]] || { label: 'Territory or area' }).label }),
  confirm: (count, type) => dialogs.confirm('import', { count, type }),
  nameLang: () => (languages.some((l) => l.code === 'en') ? 'en' : languages[0].code),
  create: (lang, name, geometry) =>
    shCreate({
      names: [{ lang, name }],
      type: shTypeList()[0] || 'territory',
      date_from: null,
      date_to: null,
      source: '',
      geometry: simplifyGeometry(geometry),
    }),
};

/** What the river selection asks of the classic scripts. */
const rivers = {
  get: (id) => shapeById(id),
  name: (id) => shapeName(shapeById(id), lang()),
  canEdit: () => shCan(),
  areas: (text) =>
    areasByName(shapes, text)
      .slice(0, 8)
      .map((a) => ({ id: a.id, name: shapeName(a, lang()), kind: shapeType(a.type).label.toLowerCase() })),
  touching: (area, mode) => riversTouching(shapes.filter(isRiver), area, mode),
  touchingOf: (list, area, mode) => riversTouching(list, area, mode),
  /** A test of a name: no saved river has it yet. */
  unsaved() {
    const own = new Set(shapes.filter(isRiver).flatMap((s) => s.names.map((n) => norm(n.name))));
    return (name) => !own.has(norm(name));
  },
  /** Of a saved river, or of one of the base map (`base`). */
  corners: (river, base) => bboxCorners(base ? geomBBox(river.geometry) : shBox(river)),
  /** One shape per river, the course simplified like an imported file. */
  create: (river) =>
    shCreate({
      names: [{ lang: fileImport.nameLang(), name: river.name.slice(0, 200) }],
      type: RIVER_TYPE_LIST[0],
      date_from: null,
      date_to: null,
      source: '',
      geometry: simplifyGeometry(river.geometry),
    }),
  reload: () => shReload(),
  push: () => shPush(),
  toast: (text, kind) => dialogs.toast(text, kind),
  /** The tool takes the place of the add panel and of an open card. */
  closeViews() {
    shLeaveAdding();
    if (sh.open) shClose();
  },
  renderTab() {
    shRenderList();
    shRenderAdd();
  },
  open: (id) => shOpen(id, true),
};

export const legacy = {
  rivers,
  card,
  drawModel,
  file: fileImport,
  form,
  readForm,
  geocode: (q) => geocodeShapes(q, lang()),
  typeOf: (result) => guessShapeType(result),
  label: (type) => SHAPE_TYPES[type].label,
  languages: () => languages.map((l) => l.code),
  keep: (q) => (sh.geoQ = q),
  search: {
    state: () => sh.river,
    message: (text) => window.bdOver?.riverMessage(text),
    view: () => typeof rvRenderFind === 'function' && rvRenderFind(),
    geocode: (q) => geocodeShapes(q, document.getElementById('lang').value, 0.0005),
    // a very long line is simplified for the draft only; drawing uses the full one
    draft: (lines) => {
      const parts = lines.map((g) => simplifyGeometry(g));
      return parts.length ? { type: 'MultiLineString', coordinates: parts.flatMap(geomLines) } : null;
    },
    section: (geometry, a, b) => riverSection(geometry, a, b),
    drawingLine: () => !!sh.draw && sh.draw.kind === 'line' && sh.draw.mode === 'new',
  },
  query: () => document.getElementById('shGeoQ').value,
  message: (text, info) => shMsg(text, info),
  corners: (geometry) => bboxCorners(geomBBox(geometry)),
  create: (result, names) =>
    shCreate({
      names,
      type: guessShapeType(result),
      date_from: null,
      date_to: null,
      source: 'osm:' + result.osm,
      geometry: simplifyGeometry(result.geometry),
    }),
  async added(id) {
    shLeaveAdding();
    await shReload();
    shRenderAdd();
    shOpen(id, true);
  },
};

/** What the river commands take from the classic scripts. */
export const river = {
  find: () => shRiverFind(document.getElementById('shRvQ').value),
  retry: () => shRiverFind(sh.river.q),
  leave() {
    shLeaveAdding();
    shRenderAdd();
  },
  show(i) {
    shRiverShow(i);
    return bboxCorners(geomBBox(sh.river.lines[i]));
  },
  unshow(i) {
    sh.river.shown.delete(i);
    shRiverPaint();
    rvRenderFind();
  },
  draw(follow) {
    Object.assign(sh.river, { on: follow, part: follow, from: '' });
    shStartDraw('line');
  },
  restart() {
    Object.assign(sh.river, { clicks: [], bad: null });
    rvRestartDraw([]);
  },
  askDelete(on) {
    window.rvScreen.setDeleting(on ? sh.open : null);
    shRenderAdd();
  },
  async remove() {
    const s = shapeById(window.rvScreen.deleting());
    if (!s) return;
    try {
      await postJSON(shUrl().shapeDelete, { id: s.id });
      window.rvScreen.setDeleting(null);
      shClose();
      await window.shReload();
      await window.lyReload();
    } catch (e) {
      shErr(e.message);
    }
  },
};

/** What the commands of the add and drawing panels take from the classic scripts. */
export const panel = {
  open() {
    shSend('add');
    shRenderAdd();
  },
  close() {
    shLeaveAdding();
    shRenderAdd();
  },
  search: () => window.bdSearch.run(document.getElementById('shGeoQ').value),
  searchRiver: () => shRiverFind(document.getElementById('shRiverQ').value),
  follow(on) {
    sh.river.on = on;
    shRenderAdd();
  },
  drawArea: () => shStartDraw('area'),
  drawLine: () => shStartDraw('line'),
  pickFile: () => document.getElementById('shFile').click(),
  takeFile(input) {
    if (input.files[0]) window.bdImport(input.files[0]);
    input.value = '';
  },
  undo: () => sh.draw.ctl.undo(),
  finish: () => shFinishDraw(),
  discard: () => shDiscard(),
};

/** The classic actions behind the commands of a card (card.commands.js). Each takes the id of the shape. */
export const shape = {
  fit: (id) => shFit(id),
  addnote: (id, target) => lyNoteForm(shapeById(id), null, lyNoteHost(target)),
  edit(id) {
    const s = shapeById(id);
    shOpenForm({ id, kind: shapeKind(s.geometry), ...s });
  },
  editshape: (id) => shStartDraw(shapeKind(shapeById(id).geometry), shapeById(id)),
  addversion: (id) => shStartVersion(shapeById(id)),
  isRiver: (id) => isRiver(shapeById(id)),
  delete: (id) => shAskDelete(shapeById(id)),
  editing: () => !!sh.form,
  preview: (id, look) => shPreview(id, look),
  style: (id, patch) => shStyle(shapeById(id), patch),
};

/** The classic side of a row of the list. */
export const row = {
  // a target without a row was removed by its own handler (a note's edit button): the click was not for the row
  notForIt: (e) => !e.target.closest('li[data-sid]') || !!e.target.closest('.ahm-tri') || !!e.target.closest('.bd-body'),
  isHeading: (e) => e.target.classList.contains('bd-ht'),
  isOpen: (id) => sh.open === id && !sh.form,
  toggle: (id) => (row.isOpen(id) ? shClose() : shOpen(id)),
  open: (id) => shOpen(id, true),
  focus: (id) => document.querySelector(`#shList li[data-sid="${id}"] .bd-ht`)?.focus(),
  setVisible(id, visible) {
    visible ? sh.hidden.delete(id) : sh.hidden.add(id);
    shPush();
  },
};

/** What the map draws now: borders, rivers and routes, without the hidden ones and the one whose outline is being redrawn. */
export function mapItems() {
  const lang = document.getElementById('lang').value;
  const borders = [...shVisibleOf('borders'), ...shVisibleOf('rivers').filter((s) => window.rvShows?.(s.id) ?? true)];
  return borders
    .filter((s) => !sh.hidden.has(s.id))
    .concat((window.rtVisible?.() ?? []).filter((s) => !rts.hidden.has(s.id)))
    .filter((s) => !(sh.draw && sh.draw.id === s.id) && window.rts?.draw?.id !== s.id)
    .map((s) => {
      const kind = shapeKind(s.geometry);
      return {
        geometry: s.geometry,
        labelPoint: () => s._lp || (s._lp = geomLabelPoint(s.geometry)),
        props: {
          id: s.id,
          kind,
          name: shapeName(s, lang),
          dates: shapeWhen(s),
          ink: shapeInk(s.color),
          ...mapLook(s, shapeType(s.type), { faded: timeLook(s) === 'faded', route: isRoute(s) }),
          river: isRiver(s), // the map widens rivers with "River size" (T-055)
          halo: lyState.editing ? lyHalo(s.id) : '', // while members of a layer are chosen, they get a ring
          size: bboxArea(shBox(s)),
        },
      };
    });
}

/** All borders, or all rivers. */
export const inGroup = (group) => shapes.filter((s) => shapeGroup(s) === group);

export const setData = (list) => (shapes = list);
/** A click on a shape of the map opens it, or toggles it while the members of a layer are chosen. */
export const mapClick = (id) => (lyState.editing ? lyToggleMember(id) : shOpen(id));

/** The page, for the commands of the form. */
export const dom = {
  revealRow: (id) => document.querySelector(`#shList li[data-sid="${id}"]`)?.scrollIntoView({ block: 'start' }),
  focusName: () => document.querySelector('#shForm [data-value="name"]')?.focus({ preventScroll: true }),
};

/** The page, for the save commands. */
export const page = {
  lang: () => document.getElementById('lang').value,
  readForm: () => window.bdForm.read(document.getElementById('shForm')),
  closePrevious: () => !!document.getElementById('shClosePrev')?.checked,
  clearHash: () => history.replaceState(null, '', location.pathname + location.search),
  alert: (message) => alert(message),
  /** The card shows the saved colour at once: the ring goes on the swatch, or on the custom circle when no swatch has it. */
  markColour(color) {
    const radios = [...document.querySelectorAll('#shList [name="shSw"]')];
    radios.forEach((r) => (r.checked = r.value.toLowerCase() === String(color).toLowerCase()));
    const custom = document.getElementById('shColor');
    if (custom) {
      custom.value = color;
      custom.parentElement.classList.toggle('ahm-on', !radios.some((r) => r.checked));
    }
  },
};
