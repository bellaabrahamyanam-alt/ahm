// Puts the list, its head, the panel over it and the footer on screen. Uses the classic scripts.
// bridge.js puts the names on window; shapes.js asks for them once dist/ui.js has run.
import { inGroup } from './legacy.js';

/** The chips and the count: ready chip nodes and two values (view/ListHead.jsx draws them). */
export function shRenderHead(shown, all) {
  const tab = window.shTabs?.[sh.mode];
  if (!tab) return; // dist/ui.js has not run yet: its bridge renders the list again
  const used = inGroup(tab.group).map((s) => s.type),
    mark = (t) => exSqMark(SHAPE_TYPES[t].color || UI_SWATCHES[0]);
  $('#shTypes').hidden = shTypeList().length < tab.hideChipsUnder;
  window.shCounts({
    chips: window.shChips(shTypeList(), used, sh.types).map((c) =>
      Object.assign(exChip(SHAPE_TYPES[c.type].label, c.count, c.on, 't', c.type, mark(c.type)), {
        onclick: () => {
          sh.types.has(c.type) ? sh.types.delete(c.type) : sh.types.add(c.type);
          shRefresh();
        },
      })
    ),
    n: shown,
    rest: 'of ' + all + ' ' + tab.texts.word,
  });
}
export function shRenderList() {
  if (typeof kit === 'undefined') return; // the node test pages (layers.test.js uiPage) load no templates
  const l = $('#lang').value,
    typed = $('#shQ') ? $('#shQ').value : sh.modes[sh.mode].q, // the field is the truth: modes[].q is only written when the tab is left
    rows = shVisible(),
    all = inGroup(SH_GROUP[sh.mode]).length,
    rv = sh.mode === 'rivers' && typeof rvListState === 'function';
  shRenderHead(rows.length, all);
  if (rv) rvListState(rows.length, all); // tabs/borders/river.screen.js: its own empty, loading, error and no-result states
  if (!sh.loaded || !rows.length) {
    const text = !sh.loaded ? 'Loading…' : all ? `No ${shWord()} match. Try fewer filters.` : `No ${shWord()} yet.`;
    window.shRowsView?.render({ rows: [], status: rv ? null : { kind: sh.loaded ? 'empty' : 'loading', text } });
    return;
  }
  window.shRowsView?.render({ rows: rows.map((r) => shRow(r, typed, l)), status: null });
}
/** What one row shows. An expanded row gets its card in dist/ui.js; `body` is the form that takes its place. */
export function shRow(s, typed, l) {
  const t = shapeType(s.type),
    when = shapeWhen(s),
    also = nameMatch(s, typed, l), // an old name found by the search (T-043)
    kind = shapeKind(s.geometry) === 'area' ? 'area' : 'line',
    open = sh.open === s.id && shOnTab() && !sh.form,
    nv = isRiver(s) && open ? shapeVersions(s).length : 0;
  return {
    id: s.id,
    type: t.label,
    icon: shIconNode(s.type, kind),
    title: shapeName(s, l),
    sub: `${t.label} · ${kind}${nv ? ' · ' + (nv + 1) + ' versions' : when ? ' · ' + when : ''}`,
    alias: also ? 'also called ' + also : '',
    visible: sh.hidden.has(s.id) ? 'hide' : 'show',
    expanded: open,
    body: !open && sh.form && sh.formNode && sh.form.id === s.id ? sh.formNode : null,
  };
}
/** The words of the tab that is shown (tabs/borders/logic/tab.mjs). */
export function shTexts() {
  const t = window.shTabs?.[sh.mode].texts;
  if (!t) return; // dist/ui.js has not run yet: its bridge calls this again
  window.shHead(t);
  $('#shQ').placeholder = t.placeholder;
  $('#shQ')?.setAttribute('aria-label', t.search);
  $('#shFit').title = t.fit;
}
/** The tab shows the list (null) or one full view (add, drawing, form) in #bdPanel. */
export function shView(node) {
  $('#bdMain').hidden = !!node;
  $('#bdPanel').hidden = !node;
  $('#bdPanel').textContent = '';
  if (node) $('#bdPanel').append(node);
}
/** The Rivers tab: its footer and its add panel (tabs/borders). */
export function shRenderRiversAdd() {
  if (typeof rvRenderAdd === 'function') rvRenderAdd();
}
export function shRenderAdd() {
  if (sh.form) return; // the form view is up (shOpenForm)
  if (!shCan() && sh.mode !== 'rivers') return shView(null), window.bdFoot?.clear();
  if (sh.draw && sh.draw.part) {
    window.bdFoot?.clear();
    rvRenderDraw(); // tabs/borders: drawing a river part
  } else if (sh.draw) {
    window.bdFoot?.clear();
    shView(window.bdOver.show(sh.state, window.shTabs.borders, sh.draw)); // tabs/borders
    shDrawSync(sh.draw.ctl.getGeometry());
  } else if (sh.mode === 'rivers') {
    shRenderRiversAdd();
  } else if (sh.adding) {
    window.bdFoot?.clear();
    shView(window.bdOver.show(sh.state, window.shTabs.borders));
    $('#shGeoQ').value = sh.geoQ;
    searchFieldSync();
  } else {
    shView(null);
    window.bdFoot?.add(window.shTabs.borders, { canEdit: true });
  }
}
export function shMsg(m, info) {
  window.bdOver?.message(m, !!info);
}
