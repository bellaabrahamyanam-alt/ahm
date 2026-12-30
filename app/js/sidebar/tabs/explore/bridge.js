// The mounts of the tab, the events it listens to and the names the classic scripts call. It runs before the data is
// loaded (ui.js, startApp) and before the other tabs, which read its fields.
import { flush } from 'solid-js';
import * as cmd from './commands.js';
import { legacy } from './legacy.js';
import { CERT_LABELS, LANG_HINT, radiusText } from './logic/evidence.mjs';
import { svgToPath } from './logic/svg.mjs';
import { evidenceAddSource, evidenceRead, exChip, exSqMark } from './shared/legacy.js';

const exById = (id) => document.getElementById(id);

/** Every name a classic script (or another tab) calls Explore by. */
function exPublish(dialogFields) {
  Object.assign(window, {
    update: cmd.update,
    show: cmd.show,
    closeDetail: cmd.closeDetail,
    setData: cmd.setData,
    fillLangs: cmd.changed,
    fillTypes: cmd.typesChanged,
    pickPoint: cmd.pickPoint,
    newPlace: cmd.newPlace,
    periodSetField: cmd.setPeriodEnd, // the footer writes the Period
    initPeriod: cmd.clearPeriod,
    editPlace: cmd.editPlace,
    exNoteForm: cmd.openNoteForm,
    openDlg: (mode, at) => cmd.openDialog(at, dialogFields),
    searchOptions: legacy.searchOptions,
    // shared with the Borders and Routes tabs and with More
    svgToPath,
    CERT_LABELS,
    LANG_HINT,
    radiusText,
    exChip,
    exSqMark,
    evidenceRead,
    evidenceAddSource,
  });
}

function exListen() {
  AHM.on('map:menu', ({ action }) => cmd.menuAction(action));
  AHM.on('map:menu-close', cmd.menuClosed);
  exById('dlg').addEventListener('close', cmd.dialogClosed);
  exById('dCancel').addEventListener('click', () => exById('dlg').close());
  exById('dSave').addEventListener('click', cmd.saveDialog);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && legacy.current() && !exById('dlg').open && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) cmd.closeDetail();
  });
  // a narrower or wider sidebar re-wraps the text: measure the notes again (only when the width really changed)
  let width = 0,
    frame = 0;
  new ResizeObserver(() => {
    const next = exById('side').clientWidth;
    if (!next || next === width) return;
    width = next;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(cmd.fit);
  }).observe(exById('side'));
}

/** mounts = { head, list, geo, dock, fields }: each renders a part into its host. */
export function bridge(mounts) {
  let drop = null;
  exPublish((host, model) => {
    drop?.(); // the dialog is filled again: the old fields go
    host.replaceChildren();
    drop = mounts.fields(host, model);
    flush();
  });
  mounts.head(exById('exHead'));
  const list = exById('list'),
    loading = [...list.childNodes]; // what ui.js shows until the data is there
  list.replaceChildren();
  mounts.list(list, loading);
  mounts.geo(exById('geo'));
  mounts.dock(exById('detail'));
  flush();
  exListen();
}
