// The tabs, opening and closing the panel, and sizing it (width on a desktop, height on a phone) and the details dock.
import { collapsePage, remember, remembered, resized, rootVar, setVar } from '../effects.shell.js';
import { legacy } from './legacy.js';
import { dockSize, dockStep, panelSize, panelStep } from './logic/size.mjs';
import { change, shell } from './store.js';

/** After every change of the tab, the Period or the data. */
export const sync = () => change(legacy.facts());
export const pickTab = (name) => legacy.tab(name); // layout.js shows the panel of the tab and calls sync
function shellCollapse(closed) {
  change({ collapsed: closed });
  collapsePage(closed);
}
export const toggle = () => shellCollapse(!shell().collapsed);
export const open = () => shellCollapse(false);
/** A rail icon opens the panel on its tab; the clock (no tab) opens it at the footer. */
export function pickRail(name) {
  if (name) pickTab(name);
  shellCollapse(false);
}
export function openTime() {
  shellCollapse(false);
  legacy.openMoment();
}

const phone = () => matchMedia('(max-width:700px)').matches;
const panelKey = () => (phone() ? 'ahm-side-h' : 'ahm-side-w');

export function setPanel(v, save) {
  const size = panelSize(v, { phone: phone(), width: innerWidth });
  rootVar(phone() ? '--side-h' : '--side-w', size + (phone() ? 'vh' : 'px'));
  resized();
  if (save) remember(panelKey(), size);
}

/** Where the pointer is, as a panel size. */
export const dragPanel = (x, y) => setPanel(phone() ? ((innerHeight - y) / innerHeight) * 100 : x);
/** `box`: the panel as it is now. */
const panelNow = (box) => (phone() ? (box.offsetHeight / innerHeight) * 100 : box.offsetWidth);
export const keepPanel = (box) => setPanel(panelNow(box), true);
export function panelKeyDown(key, box) {
  const step = panelStep(key, phone());
  if (step) setPanel(panelNow(box) + step, true);
  return !!step;
}
export function resetPanel() {
  setPanel(phone() ? 52 : 380);
  remember(panelKey(), null);
}

export function setDock(dock, pane, h, save) {
  const size = dockSize(h, pane.clientHeight);
  setVar(dock, '--dock-h', size + 'px');
  if (save) remember('ahm-dock-h', size);
}
export function dockKeyDown(dock, pane, key) {
  const step = dockStep(key);
  if (step) setDock(dock, pane, dock.offsetHeight + step, true);
  return !!step;
}
export function resetDock(dock) {
  setVar(dock, '--dock-h', null);
  remember('ahm-dock-h', null);
}

/** The sizes of the last visit. */
export function restore(dock, pane) {
  const size = remembered(panelKey()),
    height = remembered('ahm-dock-h');
  if (size) setPanel(size);
  if (height) setDock(dock, pane, height);
}
