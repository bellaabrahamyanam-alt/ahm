// Sidebar layout: the state the sidebar files share, tabs, collapse, the details dock, the sizes are dragged in sidebar/shell/ (dist/ui.js).
let noteText = {},
  editMk = null,
  cur = null,
  pick = null,
  rt = { a: null, b: null },
  rtInfo = "",
  geoTimer = null,
  geoRes = [],
  dlg = { mode: "place", p: null };
// ---- tabs, collapse ----
// Three tabs: Explore, Layers, More. "More" holds folds: maps, route (directions), lang; tab("route") opens that fold.
let curTab = "explore";
const FOLDS = ["maps", "route", "lang"];
function tab(n) {
  const top = FOLDS.includes(n) ? "more" : n;
  curTab = top;
  document.querySelectorAll(".tabs [data-tab]").forEach((b) => {
    b.classList.toggle("tab-active", b.dataset.tab === top);
    b.setAttribute("aria-selected", String(b.dataset.tab === top));
  });
  if (typeof shellSync === "function") shellSync();
  document
    .querySelectorAll("#side section")
    .forEach((s) => (s.hidden = s.id !== "tab-" + (top === "rivers" ? "shapes" : top))); // the Rivers tab shows the panel of the Borders tab, in its own mode
  if (FOLDS.includes(n)) {
    FOLDS.forEach((f) => ($("#more-" + f).open = f === n));
    $("#more-" + n).scrollIntoView({ block: "nearest" });
  }
  lyRenderDetail(); // the layer sheet belongs to the Layers tab
  window.shSetMode?.(top === "rivers" ? "rivers" : "borders");
  window.shRenderView?.(); // and the border card to the Borders tab
  window.rtRenderView?.(); // and the route card to the Routes tab
}
document.querySelector(".tabs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tab]"); // the click may land on the icon or the label inside the button
  if (b) tab(b.dataset.tab);
});
// the handle on the right edge of the sidebar: one button, the icon and the label say what it does now
function sideHandle(h) {
  const b = $("#collapse"),
    t = h ? "Show panel" : "Hide panel";
  b.title = t;
  b.setAttribute("aria-label", t);
  $("#ahmLogo").setAttribute("aria-label", t);
  $("#ahmLogo").setAttribute("aria-expanded", String(!h));
}
const toggleSide = (h) => {
  document.body.classList.toggle("collapsed", h);
  sideHandle(h);
  setTimeout(() => AHM.emit("sidebar:resized"), 250);
};
$("#collapse").onclick = () => toggleSide(!document.body.classList.contains("collapsed"));
sideHandle(false);
// ---- the details dock: a pane under the lists; the place details (#detail) and the layer details (#lyDetail) live in it ----
$("#foot").before($("#dock")); // the Period / Moment footer stays the last thing of the panel, under the list and the dock
function dockSync() {
  $("#dock").hidden = $("#detail").hidden && $("#lyDetail").hidden && $("#shDetail").hidden && $("#rtDetail").hidden;
}
// The dock covers the lower half of the panel: if a row is hidden behind it, scroll the list just enough to centre the row.
function revealRow(li) {
  const box = li.closest(".body");
  requestAnimationFrame(() => {
    const b = box.getBoundingClientRect(),
      r = li.getBoundingClientRect();
    if (r.top >= b.top && r.bottom <= b.bottom) return;
    box.scrollTop += r.top + r.height / 2 - (b.top + b.height / 2);
  });
}
