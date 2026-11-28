# 07 The panel kit: reusable parts of the More tab (read before you write markup)

Built by the `more` worker (frames s019-s021, s037-s044, s090-s094) and approved by the owner. **These parts exist so no other agent builds them again.**
Before you write any card, slider, toggle row, thumbnail choice, list, editor sheet, upload bar, state block or icon, look here. If a part fits, use it
as it is; if it almost fits, add one class or one variant to `app/css/more.css` (and one line here) instead of making a second one. A new look that
the frames do not show needs the owner.

Where it lives: `app/css/more.css` (every rule starts with `#side`, the whole panel, so it works in every tab and wins over the old global rules of
`sidebar.css`; classes are prefixed `mr-`), the icon sprite and `<template id="t-mr-...">` elements in the `tab-more` / `tpl-more` regions of
`app/index.html`, and the helpers at the top and bottom of `app/js/sidebar/admin.js`. Working code to copy from: `admin.js` (languages, types,
categories), `app/js/map/overlays.js` (rows, editor sheet, upload), the Maps / Directions cards in `app/index.html`.

## 1. Rules that cost the `more` worker time (do not repeat)

1. **Never put a `<section>` in a template or in markup that `tab()` can reach**: `tab()` hides every `<section>` of `#side` that is not the open tab. Use `<div>`.
2. **`btn btn-neutral btn-soft` is wrong in this theme** (dark blue, grey text). The grey button of the frames is plain `btn btn-neutral`. A primary button is `btn btn-primary`; a dashed add button is `btn btn-dash btn-primary btn-sm rounded-full`.
3. **daisyUI `range` draws a fat pill.** Put a range inside `.mr-slide` (label row + range) or `.mr-ovop` and it becomes the thin 3 px track with a ring thumb that is blue up to the thumb. The blue part is `--mr-fill`, set by the script: `mrFill(input)` after you set `.value` in code (typing is handled by a listener on `#side`; a card that opens refreshes its ranges).
4. **Accordions animate with `::details-content`**, not with daisyUI's grid trick (that one let the content overlap the next card while closing). Use the card markup below unchanged; the chevron is an SVG that rotates.
5. **A `label.input` needs no class on the inner `<input>`** and the old global input rules are already neutralised inside `.mr-card` and `#mr-sheet`.
6. **Template-only rendering**: clone with `kit.tpl`, fill with `kit.fill`, `kit.list`, `kit.show`; no `innerHTML`, no `esc()`. Canvas symbols (type icons) are DOM too: `iconCanvas()`.
7. **Node tests with a stand-in DOM** have no `kit`: guard a render function that runs from shared load code with `if (typeof kit === "undefined") return;` (see `renderLangs`).
8. **Read-only and admin variants**: hide with the `hidden` attribute, never remove; the read-only text is a `.mr-hint`, the empty text is `.mr-empty` (see Languages).
9. **Do not copy daisyUI class names for your own classes** (`list`, `stack`, `badge`...). Use `mr-` classes from here or your own prefix.

## 2. Markup recipes (copy these)

**Accordion card (every card is the same, s019).** Open card = 3 px blue left edge, chevron up.
```html
<details class="collapse mr-card" id="more-x">
<summary class="collapse-title mr-head"><span class="mr-tile"><svg class="mr-i" aria-hidden="true"><use href="#mr-map"/></svg></span><span class="mr-ht"><span class="mr-title">Title</span><span class="mr-sub" id="xSub">One-line subtitle</span></span><svg class="mr-i mr-chev" aria-hidden="true"><use href="#mr-chev"/></svg></summary>
<div class="collapse-content mr-body"><div data-state></div> ...content... </div></details>
```
Cards sit in `<div id="mr-cards" class="mr-cards">` (10 px apart). `data-state` is the slot for `mrState` (loading skeleton / server error).

**Row with an icon tile and a toggle**: `<label class="mr-row mr-tog"><span class="mr-tile"><svg class="mr-i"><use href="#mr-road"/></svg></span><span class="mr-grow">Roads</span><input type="checkbox" class="toggle toggle-primary mr-tg"></label>`

**Slider with a readout**: `<div class="mr-slide"><label class="mr-row" for="id"><span class="mr-tile">icon</span><span class="mr-grow">Tilt</span><output id="id-out" for="id">0°</output></label><input type="range" id="id" class="range range-primary range-xs" min="0" max="85" step="1" value="0"></div>` (no tile: drop the `mr-tile` span).

**Captions and text**: `<h4 class="mr-cap">Base map</h4>` (small caps heading), `<p class="mr-hint">...</p>` (muted help), `<p class="mr-err">...</p>` (red, hidden when empty), `<p class="mr-empty"><svg lock/> No languages yet. (empty list)</p>`.

**Segmented choice with pictures (base map)**: container `.mr-thumbs`, one `t-mr-thumb` per option (`label.mr-thumb[data-kind=plain|sat|relief]`, a hidden radio inside, selected = blue ring, name on one line).
**Pills**: `<div class="mr-pills">` with `btn btn-sm rounded-full btn-primary` (active) / `btn btn-sm rounded-full btn-neutral` (others).
**Select**: `<select class="select select-sm mr-select">` (grey, full width). **Hex + metres field**: `t-mr-stop` (swatch `input[type=color].mr-swatch`, `input.mr-hex`, `label.input.mr-m`).
**Fold inside a card ("Edit colours")**: `<details class="mr-edit">`: closed = dashed pill, open = nested card.
**Table-like list (languages, types, categories)**: `<ul class="list mr-rows">` with `li.list-row.mr-lrow` (code, name, native, pencil), `li.list-row.mr-trow` (symbol tile, name, kind, count badge, pencil) or `li.list-row.mr-crow` (name, pencil). Header row: `.mr-thead`. Edited row gets `.mr-on`. Groups with "+ N more": `t-mr-tgroup`.
**Two buttons side by side (Save / Cancel)**: `.mr-bar2`. **Four add buttons 2 x 2**: `.mr-adds`. **One add button**: `.mr-admin`.
**Directions fields and stats**: `.mr-pt` > `.mr-field` (dot `.mr-dot.mr-a|.mr-b`) + icon button; result = daisyUI `stats.mr-stats`.
**Upload progress and error**: `.mr-up` > `.mr-upbox` > `.mr-uprow` + `progress.progress.progress-primary`; error = `alert alert-error alert-soft` with the `mr-alert` icon.
**Row with checkbox, title, buttons and a slider (overlays)**: `t-mr-ov`.
**Chart box**: `.mr-chart` with a `canvas` that is 2x the CSS size.

## 3. The sheet (a full-width editor that replaces the cards, s020, s040)

`mrSheet.open(node)` hides `#mr-cards` and shows `#mr-sheet` with the node; `mrSheet.close()` goes back. Build the node with the Foundation form: `const f = fields.form("Edit ...")`, append your body to `f.querySelector("[data-body]")`, give the Save / Cancel buttons ids (`f.querySelector('[data-act="save"]').id = "tyAdd"`), add the trash button `kit.tpl("t-mr-trash")` for "delete", put the node in the page first (`mrSheet.open(f)`) and fill it afterwards (parts look each other up by id). Names: `fields.nameList` + `t-mr-names`; style: `fields.styleEditor`; confirm before delete: `dialogs.confirm(kind, vars)` (kinds in `dialogs.js`; add one at run time with `dialogs.texts["my-kind"] = { ... }` as `overlays.js` does for `delete-overlay`).

## 4. JavaScript helpers (global, `admin.js`)

| Name | Use |
|---|---|
| `mrSheet.open(node)` / `mrSheet.close()` | the sheet above |
| `mrState(cardId, "loading"\|"error", text, retry)` / `mrState(cardId, null)` | skeleton or error block in the card's `[data-state]` slot; null clears it |
| `mrCanvas(type, px)` | a type's symbol as a `<canvas>` (no markup string); `mrShapeImg(code)` for line/area types |
| `mrFill(range)` | blue part of a range after you set its value in code (map.js and overlays.js have the same one-line `rangeFill`) |
| `renderLangs()`, `renderTypes()`, `renderCats()` | the three dictionary cards (call after the data changed) |
| `tyOpenEditor(type, geometry)` | the type editor sheet (point, line, area, river) |
| `ovUpload(url, blob, fn)` | POST with upload progress (fn gets 0..1) |

## 5. Tests to copy

`tests/js/ui-more.test.js`: `scenario(name, fn)` starts the dev server, Chromium and a MapLibre stand-in, opens the More tab and gives you `pg` (Playwright page). Use `E(pg, () => ...)` to run code in the page. It also holds the rule test (no markup from strings in your files, no inline style or handler, no `<section>` in templates). Screenshots and comparison of every frame: `node tools/ui.js shot` / `compare` (`06-visual-fidelity.md`); the frame set-ups used by the `more` worker are listed in its report.

## 6. Catalogue (checked by `ui-more.test.js`: every name below exists, and every template, icon and class of the kit is listed here)

Templates: `t-mr-cap`, `t-mr-cat`, `t-mr-catform`, `t-mr-err`, `t-mr-hint`, `t-mr-lang`, `t-mr-lgform`, `t-mr-names`, `t-mr-opt`, `t-mr-ov`, `t-mr-ovedit`, `t-mr-prev`, `t-mr-stop`, `t-mr-svgsym`, `t-mr-svgzone`, `t-mr-tgroup`, `t-mr-thumb`, `t-mr-tick`, `t-mr-trash`, `t-mr-type`, `t-mr-upsym`.

Icons (`<svg class="mr-i"><use href="#NAME"/></svg>`, 16 px, stroke follows `currentColor`): `mr-alert`, `mr-arrow`, `mr-chev`, `mr-compass`, `mr-cube`, `mr-dots`, `mr-drop`, `mr-fit`, `mr-folder`, `mr-hex`, `mr-image`, `mr-lang`, `mr-layers`, `mr-line`, `mr-locate`, `mr-lock`, `mr-map`, `mr-nav`, `mr-palette`, `mr-pencil`, `mr-plus`, `mr-reset`, `mr-road`, `mr-rot`, `mr-sun`, `mr-swap`, `mr-tag`, `mr-tilt`, `mr-trash`, `mr-ud`, `mr-upload`, `mr-x`. Add an icon = one `<symbol>` in the sprite at the top of the `tab-more` region.

Classes: `.mr-a`, `.mr-actions`, `.mr-addic`, `.mr-adds`, `.mr-admin`, `.mr-b`, `.mr-bar`, `.mr-bar2`, `.mr-body`, `.mr-boxin`, `.mr-cap`, `.mr-card`, `.mr-cards`, `.mr-chart`, `.mr-chev`, `.mr-cname`, `.mr-code`, `.mr-crow`, `.mr-del`, `.mr-dot`, `.mr-drop`, `.mr-edbody`, `.mr-edit`, `.mr-edit-add`, `.mr-edit-chev`, `.mr-edit-open`, `.mr-empty`, `.mr-empty-pt`, `.mr-err`, `.mr-field`, `.mr-group`, `.mr-grow`, `.mr-head`, `.mr-hex`, `.mr-hide`, `.mr-hint`, `.mr-ht`, `.mr-i`, `.mr-kind`, `.mr-lgfields`, `.mr-lgform`, `.mr-lname`, `.mr-lrow`, `.mr-m`, `.mr-more`, `.mr-namelist`, `.mr-names`, `.mr-native`, `.mr-ok`, `.mr-ov`, `.mr-ovhead`, `.mr-ovop`, `.mr-ovtitle`, `.mr-path`, `.mr-pills`, `.mr-poly`, `.mr-prevbox`, `.mr-pt`, `.mr-pvic`, `.mr-ramp`, `.mr-row`, `.mr-rows`, `.mr-select`, `.mr-slide`, `.mr-sprite`, `.mr-stats`, `.mr-stop`, `.mr-stops`, `.mr-sub`, `.mr-svgmsg`, `.mr-svgtag`, `.mr-swatch`, `.mr-sym`, `.mr-symhint`, `.mr-tg`, `.mr-thead`, `.mr-thumb`, `.mr-thumb-img`, `.mr-thumb-name`, `.mr-thumbs`, `.mr-ticks`, `.mr-tile`, `.mr-title`, `.mr-tog`, `.mr-trow`, `.mr-two`, `.mr-up`, `.mr-upbox`, `.mr-uprow`, `.mr-upsym`.
