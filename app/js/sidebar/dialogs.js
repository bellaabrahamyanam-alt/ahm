// Confirm bar and toast (foundation v2). Markup: <template id="t-confirmbar"> and #ahm-toasts in the dialogs region of index.html.
// dialogs.confirm(kind, vars) -> Promise<boolean>; dialogs.toast(message, kind)
const DIALOG_TEXTS = {
  // the texts of frames s068 and s069; vars = { name, count, type }
  delete: { title: (v) => `Delete “${v.name}”?`, body: () => 'It also leaves its layers. A copy of the old file stays in the archive on the server.', ok: 'Delete', danger: true },
  'remove-type': { title: (v) => `Remove the type “${v.name}”?`, body: () => 'Only possible when no place or shape uses it.', ok: 'Remove', danger: true },
  'delete-layer': { title: (v) => `Delete the layer “${v.name}”?`, body: () => 'Its places and their notes stay on the map. A copy is archived.', ok: 'Delete', danger: true },
  import: { title: (v) => `Import ${v.count} shapes as borders?`, body: (v) => `They get the type “${v.type}”. You can change the type afterwards.`, ok: 'Import', danger: false },
  'discard-route': { title: () => 'Discard this route?', body: () => 'The points you clicked are lost.', ok: 'Discard', danger: true },
};
const dialogs = {
  texts: DIALOG_TEXTS,
  /** The question is a bar at the bottom of the panel (as "Delete this river?"): text, the action button and Cancel. Resolves true / false. */
  confirm(kind, vars = {}) {
    const t = DIALOG_TEXTS[kind];
    if (!t) return Promise.reject(new Error('unknown confirm kind: ' + kind));
    document.querySelectorAll('.ahm-cbar-float').forEach((o) => o._done && o._done(false)); // one question at a time
    const bar = kit.tpl('t-confirmbar'),
      ok = bar.querySelector('[data-ok]');
    kit.fill(bar, { title: t.title(vars), body: t.body(vars), ok: t.ok });
    ok.classList.toggle('btn-error', !!t.danger);
    ok.classList.toggle('btn-primary', !t.danger);
    bar.classList.toggle('ahm-cbar-calm', !t.danger);
    document.getElementById('side').append(bar);
    return new Promise((resolve) => {
      const done = (v) => {
        document.removeEventListener('keydown', onKey, true);
        bar.remove();
        resolve(v);
      };
      const onKey = (e) => e.key === 'Escape' && (e.stopImmediatePropagation(), done(false));
      bar._done = done;
      ok.addEventListener('click', () => done(true));
      bar.querySelector('[data-cancel]').addEventListener('click', () => done(false));
      document.addEventListener('keydown', onKey, true);
      (t.danger ? bar.querySelector('[data-cancel]') : ok).focus(); // a destructive question starts on Cancel
    });
  },
  /** A short message that goes away by itself; kind = info | ok | error (an error stays 3 times longer). */
  toast(message, kind = 'info', ms = 4000) {
    const box = document.getElementById('ahm-toasts'),
      n = kit.tpl('t-toast');
    kit.fill(n, { text: message });
    n.classList.add({ ok: 'alert-success', error: 'alert-error', info: 'alert-info' }[kind] || 'alert-info');
    box.append(n);
    setTimeout(() => n.remove(), kind === 'error' ? ms * 3 : ms);
    return n;
  },
};
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('offline', () => dialogs.toast('You are offline: changes cannot be saved.', 'error'));
  window.addEventListener('online', () => dialogs.toast('Back online.', 'ok'));
}

// ---- the sheet: a full-width editor that replaces the cards of the More tab (type editor, overlay editor; frames s020, s040) ----
const mrSheet = {
  open(node) {
    $("#mr-cards").hidden = true;
    $("#mr-sheet").hidden = false;
    $("#mr-sheet").replaceChildren(node);
    $("#tab-more").scrollTop = 0;
  },
  close() {
    $("#mr-sheet").replaceChildren();
    $("#mr-sheet").hidden = true;
    $("#mr-cards").hidden = false;
  },
};
