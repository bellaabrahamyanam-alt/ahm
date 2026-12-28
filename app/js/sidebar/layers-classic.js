// The layer data that the classic scripts load and read (core/layer-rules.js holds the globals), and the old names that
// they call. The Layers tab itself is in tabs/layers/; it registers `window.lyTab`, so that nothing here needs it.
// Temporary: it goes when its callers are modules. Below: the notes of a layer, border, route or river.

async function postJSON(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error('Save failed: ' + (j.error || r.status));
  return j;
}

let lyLoaded = false; // lySet has run once; until then the list shows a loading block
let lyError = ''; // a load error, shown with Retry instead of the list

function lySet(ls, ln, cs) {
  layers = ls;
  layerNotes = ln;
  categories = cs;
  lyLoaded = true;
  lyError = '';
  lyMembers = {};
  layers.forEach((l) => (lyMembers[l.id] = new Set(l.members.map((m) => m.place || m.shape))));
  ['only', 'hide'].forEach((k) => [...lyState[k]].forEach((id) => lyById(id) || lyState[k].delete(id))); // deleted by someone
  if (lyState.open && !lyById(lyState.open)) lyState.open = null;
  if (lyState.editing && !lyById(lyState.editing)) lyState.editing = lyState.staged = null;
  AHM.state.patch('layers', {});
  lyRender();
}
async function lyReload() {
  const [a, b, c] = await Promise.all([loadLayers(), loadLayerNotes(), loadCategories()]);
  lySet(a, b, c);
  update();
}
/** A load error: the list shows the message and a Retry button. */
function lyFail(e) {
  lyError = 'Could not load the layers (' + ((e && e.message) || e) + ').';
  lyRenderState();
}
function lyClearFilters() {
  lyState.only.clear();
  lyState.hide.clear();
  lyState.noteAll = false;
  AHM.state.patch('layers', {});
  window.lyTab?.changed();
}

/** Draws the Layers tab again, and the Categories card of More (admin.js). */
function lyRender() {
  window.lyTab?.changed();
  if (typeof renderCats === 'function') renderCats();
}
const lyRenderState = () => window.lyTab?.changed();
const lyRenderDetail = () => window.lyTab?.changed();
const lyOpen = (id) => window.lyTab?.open(id);
const lyToggleMember = (id) => window.lyTab?.toggleMember(id);

// ---- the notes of a layer, a border, a route or a river: one list, one form (actions.js), shared by four tabs ----
// And the layer boxes of the old new-place dialog (T-134).
/** What kind of owner this is, for the texts. */
const lyNoteWhat = (o) => (typeof isRiver === 'function' && isRiver(o) ? 'river' : typeof isRoute === 'function' && isRoute(o) ? 'route' : o.geometry ? 'border' : 'layer');
/** Draws the notes of one owner into `host`; the caller says whether the reader can edit. Returns how many notes there are for the language. */
function lyNotes(host, owner, { can, l }) {
  const ns = layerNotes
    .filter((n) => n.layer === owner.id && (!l || n.lang === l))
    .sort((a, b) => dateKey(a.date) - dateKey(b.date) || a.title.localeCompare(b.title));
  noteList(host, {
    key: owner.id,
    items: ns.map((n) => ({ id: n.id, title: n.title, lang: n.lang, when: n.date ? dateText(n.date) : '', text: n.text })),
    can,
    edit: (id) => lyNoteForm(owner, layerNotes.find((n) => n.id === id), host),
    del: (id, row) => lyDeleteNote(owner, layerNotes.find((n) => n.id === id), row),
  });
  return ns.length;
}
/** Draws every view that shows notes of a layer, border, route or river again. */
function lyNotesRedraw() {
  lyRender();
  update();
  window.shRenderView?.(); // the card of a border or a river shows its notes
  if (typeof rtRenderView === 'function') rtRenderView();
}
/** Opens the note form (s046) in the notes list `host` of the open card: in place of the note, or at the end for a new one. */
function lyNoteForm(owner, note, host) {
  if (host.querySelector('form')) return noteFocus(host.querySelector('form')); // one form at a time
  noteOpenIn(host, {
    title: (note ? 'Edit note' : 'New note') + ' · ' + lyName(owner, $('#lang').value),
    note,
    save: async (n) => {
      await postJSON(AHM_CONFIG.url.layerSave, { layer_note: { layer_id: owner.id, note: n } });
      await lyReload();
      lyNotesRedraw();
    },
    cancel: lyNotesRedraw,
  });
}
/** The notes list of the card that holds the button `b` (the "Add note" button sits next to it). */
const lyNoteHost = (b) => b.closest('[data-detail], .bd-card, .rt-card, .ex-card, li').querySelector('[data-notes]');
/** Delete one note of a layer, border, route or river, after the confirm modal (the text is added here, like overlays.js does for delete-overlay). */
async function lyDeleteNote(owner, note, row) {
  if (!note || !row) return;
  const what = lyNoteWhat(owner);
  if (!(await noteAsk(row, `Delete the note “${note.title}”? It is removed from this ${what}. A copy is archived.`))) return;
  try {
    await postJSON(AHM_CONFIG.url.layerSave, { layer_note_delete: { layer_id: owner.id, id: note.id } });
    await lyReload();
    lyNotesRedraw();
    dialogs.toast('Note deleted.');
  } catch (e) {
    dialogs.toast(e.message, 'error');
  }
}
/** The "add the new place to layers" boxes of the new-place dialog (the layers of the open view start ticked). */
function lyDlgLayers() {
  const l = $('#lang').value,
    ctx = [...(lyState.open ? [lyState.open] : []), ...lyState.only],
    box = $('#dLayersPlace'),
    ids = layers.map((x) => x.id).sort((a, b) => lyName(lyById(a), l).localeCompare(lyName(lyById(b), l)));
  box.hidden = !ids.length;
  box.querySelector('[data-lylist]').replaceChildren(
    ...ids.map((id) => {
      const r = kit.tpl('t-ex-pflayer'),
        i = r.querySelector('input');
      i.value = id;
      i.checked = ctx.includes(id);
      kit.fill(r, { title: lyName(lyById(id), l) });
      return r;
    })
  );
}
const lyDlgChecked = () => [...document.querySelectorAll('#dLayersPlace input:checked')].map((i) => i.value);
