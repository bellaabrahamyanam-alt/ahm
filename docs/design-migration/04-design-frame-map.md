# 04 Design frames (v11, 78 frames) and who builds them

Source: `docs/prototype/png-v11/` (the improved design supplied 2026-12-03, "v11": 78 frames, stored at 1x = CSS pixels; the originals were 2x). It REPLACES v2 (68 frames, removed) and v1. Where they disagree, v11 wins.
**The exact reference is the HTML prototype** `docs/prototype/prototype-standalone.html` (78 screens, plain HTML/CSS with every real size and colour). A frame number `NNN` in a file name is the prototype id `sNNN` and its URL hash. Tools: `node tools/ui.js proto s81 /tmp/x.png [--scale 2]` renders a screen exactly; `node tools/ui.js protocss s81 ".brand h1, .row"` prints the real position, size, font, colours, padding, gap and radius of its elements. Use them instead of guessing from the picture.
Display numbers in the prototype titles (e.g. "73 · Drawing a border area") are NOT the ids; the id is the `sNNN` of the file name (the table below shows both).
Design scale (from the author, v11): icon button 32 · item tile 32 · field 36 (input, select, search, filter button) · in-card button 36 · form action button 44 · chip / pill / add chip 28 · panel title 17 serif · item title 15 serif · sans 11/12/13/14 · radius 4/8/12 (chips: half the height). Serif = Georgia stack, sans = system-ui stack; colours and radii in `01-design-system.md`.

| Frame file | Prototype title | Built by |
|---|---|---|
| `s001-explore-period-footer-with-a-time-travel-button.png` | 1 · Explore: Period footer with a Time-travel button | foundation |
| `s002-explore-filters-period-from-to-use-the-same-date-field.png` | 2 · Explore: filters (Period From / To use the same date field) | explore |
| `s003-place-details-header-and-body-are-one-card-one-continuous-bl.png` | 3 · Place details: header and body are one card, one continuous blue edge | explore |
| `s007-edit-a-place-add-another-name-compact-period-row-new-date-fi.png` | 7 · Edit a place: Add another name, compact Period row, new date field | explore |
| `s019-more-every-section-is-the-same-accordion-card.png` | 19 · More: every section is the same accordion card | more |
| `s020-place-type-editor-add-another-name-symbol-list-uploaded-symb.png` | 20 · Place type editor: Add another name, symbol list, uploaded symbols | more |
| `s021-more-historical-maps-and-categories-same-accordion.png` | 21 · More: historical maps and categories (same accordion) | more |
| `s022-moment-time-travel-same-footer-slot-replaces-period-while-on.png` | 22 · Moment (time travel): same footer slot, replaces Period while on | foundation |
| `s028-period-of-a-name-tap-edit-same-date-field-done-folds-it-back.png` | 28 · Period of a name: tap Edit, same date field, Done folds it back | explore |
| `s033-border-new-version-in-time-add-another-name-new-date-field.png` | 33 · Border: new version in time (Add another name, new date field) | borders |
| `s034-route-form-after-drawing.png` | 34 · Route form after drawing | routes |
| `s037-more-base-map-and-3d-view-same-accordion.png` | 37 · More: base map and 3D view (same accordion) | more |
| `s038-more-show-on-the-map-and-relief-options-icons-for-every-opti.png` | 38 · More: show on the map and relief options (icons for every option) | more |
| `s039-more-directions-same-accordion.png` | 39 · More: directions (same accordion) | more |
| `s040-edit-image-overlay.png` | 40 · Edit image overlay | more |
| `s041-more-add-a-language-rename-a-category-add-another-name.png` | 41 · More: add a language, rename a category (Add another name) | more |
| `s042-symbol-upload-error-state-save-disabled.png` | 42 · Symbol upload: error state, Save disabled | more |
| `s043-route-river-type-editor-add-another-name.png` | 43 · Route / river type editor: Add another name | more |
| `s044-area-type-editor-add-another-name.png` | 44 · Area type editor: Add another name | more |
| `s045-notes-period-footer-is-the-same-component-everywhere.png` | 45 · Notes (Period footer is the same component everywhere) | explore |
| `s046-note-edit-date-uses-the-new-date-field.png` | 46 · Note edit: Date uses the new date field | explore |
| `s047-date-format-menu-grouped-by-precision-current-format-ticked.png` | 47 · Date format menu: grouped by precision, current format ticked | foundation |
| `s048-date-formats-every-layout-ce-bce-as-a-toggle.png` | 48 · Date formats: every layout, CE | BCE as a toggle | foundation |
| `s049-period-vs-moment-two-entities-one-footer-slot.png` | 49 · Period vs Moment: two entities, one footer slot | foundation |
| `s050-closed-sidebar-60px-rail-the-logo-tile-is-the-one-toggle-ope.png` | 50 · Closed sidebar: 60px rail. The logo tile is the one toggle (open and closed) | foundation |
| `s051-closed-hover-shows-what-a-click-does-dot-on-the-clock-period.png` | 51 · Closed: hover shows what a click does. Dot on the clock = Period filter active | foundation |
| `s052-closed-tooltip-on-the-toggle.png` | 52 · Closed: tooltip on the toggle | foundation |
| `s055-language-filter-top-languages-as-chips-the-rest-in-a-separat.png` | 55 · Language filter: top languages as chips, the rest in a separate picker | explore |
| `s056-name-language-pills-stay-on-one-line-5-opens-a-picker.png` | 56 · Name language: pills stay on one line, “+5” opens a picker | foundation |
| `s057-narrow-sidebar-320px-selected-language-replaces-the-last-pil.png` | 57 · Narrow sidebar (320px): selected language replaces the last pill, row never wraps | foundation |
| `s058-few-languages-everything-fits-no-n-button.png` | 58 · Few languages: everything fits, no “+N” button | foundation |
| `s060-explore-states-no-results-loading-load-error.png` | 60 · Explore states: no results, loading, load error | explore |
| `s061-search-places-of-the-atlas-then-other-places-openstreetmap.png` | 61 · Search: places of the atlas, then “Other places (OpenStreetMap)” | explore |
| `s062-other-places-searching-nothing-found-service-down.png` | 62 · Other places: searching, nothing found, service down | explore |
| `s063-map-menu-of-a-clicked-point-with-and-without-edit-rights.png` | 63 · Map: menu of a clicked point (with and without edit rights) | explore |
| `s064-new-place-1-3-position-names-type-dates.png` | 64 · New place (1/3): position, names, type, dates | explore |
| `s065-new-edit-place-2-3-certainty-radius-sources-position-layers.png` | 64b · New / edit place (2/3): certainty, radius, sources, position, layers | explore |
| `s066-place-form-3-3-mountain-type-and-errors.png` | 64c · Place form (3/3): mountain type and errors | explore |
| `s067-new-note-place-layer-or-border-layers-date-errors.png` | 65 · New note (place, layer or border): layers, date, errors | explore |
| `s068-confirm-delete-border-route-layer-type.png` | 66 · Confirm: delete (border, route, layer, type) | foundation |
| `s069-confirm-the-other-four-remove-type-delete-layer-import-disca.png` | 67 · Confirm: the other four (remove type, delete layer, import, discard) | foundation |
| `s070-place-card-without-edit-rights-not-logged-in.png` | 68 · Place card without edit rights (not logged in) | explore |
| `s071-place-card-editor-layers-routes-scoped-notes.png` | 69 · Place card (editor): layers, routes, scoped notes | explore |
| `s073-borders-list-hidden-border-add-border-pinned.png` | 73 · Borders: list, hidden border, Add border pinned | borders |
| `s074-border-card-actions-are-icons-on-top-of-the-card.png` | 74 · Border card: actions are icons on top of the card | borders |
| `s075-add-a-border-search-results-with-draw-or-import.png` | 75 · Add a border: search, results with +, draw or import | borders |
| `s076-drawing-a-border-area-also-editing-the-shape-new-version.png` | 73 · Drawing a border area (also: editing the shape, new version) | borders |
| `s077-drawing-a-line-follow-a-river.png` | 74 · Drawing a line: follow a river | borders |
| `s078-rivers-list-with-eye-buttons-select-tool-in-the-toolbar-add-.png` | 75 · Rivers: list with eye buttons, select tool in the toolbar, Add river pinned | rivers |
| `s079-add-a-river-find-show-then-draw-the-part-you-need.png` | 78 · Add a river: find, show, then draw the part you need | rivers |
| `s080-routes-list-and-path-finder-add-route-pinned.png` | 80 · Routes: list and path finder, Add route pinned | routes |
| `s081-path-finder-ways-found-shortest-first.png` | 78 · Path finder: ways found, shortest first | routes |
| `s082-path-finder-no-path-and-input-errors.png` | 79 · Path finder: no path and input errors | routes |
| `s083-route-card-actions-are-icons-on-top-of-the-card.png` | 83 · Route card: actions are icons on top of the card | routes |
| `s084-drawing-a-route-start-next-point-errors.png` | 81 · Drawing a route: start, next point, errors | routes |
| `s085-layers-three-state-buttons-colour-edge-add-layer-pinned.png` | 85 · Layers: three-state buttons, colour edge, Add layer pinned | layers |
| `s086-layer-card-icons-on-top-places-with-borders-and-routes-add-n.png` | 86 · Layer card: icons on top, places with ✕, borders and routes, Add note | layers |
| `s087-layer-choose-places-and-borders.png` | 84 · Layer: choose places and borders | layers |
| `s088-layer-form-add-edit.png` | 85 · Layer form: add / edit | layers |
| `s090-relief-edit-colours-contour-lines-height-profile.png` | 86 · Relief: edit colours, contour lines, height profile | more |
| `s091-historical-maps-empty-uploading-error.png` | 87 · Historical maps: empty, uploading, error | more |
| `s092-directions-every-state.png` | 88 · Directions: every state | more |
| `s093-languages-types-categories-no-admin-rights-and-empty-lists.png` | 89 · Languages, Types, Categories: no admin rights and empty lists | more |
| `s094-types-full-list-with-usage-and-the-four-add-buttons.png` | 90 · Types: full list with usage and the four “Add” buttons | more |
| `s097-panel-and-dock-drag-the-edge-drag-the-grip-larger-panel.png` | 91 · Panel and dock: drag the edge, drag the grip, larger panel | foundation |
| `s098-larger-panel-the-card-takes-the-whole-panel.png` | 92 · Larger panel: the card takes the whole panel | explore |
| `s099-phone-700px-panel-is-a-bottom-sheet-grab-handle-on-top.png` | 93 · Phone (≤700px): panel is a bottom sheet, grab handle on top | foundation |
| `s100-phone-panel-hidden-only-the-handle-tab-and-the-time-button-s.png` | 94 · Phone: panel hidden, only the handle tab and the Time button stay | foundation |
| `s101-select-rivers-by-area-name-then-add.png` | 77 · Select rivers: by area name, then Add | rivers |
| `s103-add-a-river-searching-nothing-found-service-error.png` | 79 · Add a river: searching, nothing found, service error | rivers |
| `s104-drawing-a-river-part-two-points-along-the-river.png` | 80 · Drawing a river part: two points along the river | rivers |
| `s105-river-card-actions-are-icons-on-top-of-the-card.png` | 76 · River card: actions are icons on top of the card | rivers |
| `s106-river-card-without-edit-rights-not-logged-in.png` | 81 · River card without edit rights (not logged in) | rivers |
| `s107-delete-a-river-confirm-bar.png` | 82 · Delete a river: confirm bar | rivers |
| `s108-rivers-nothing-yet.png` | 83 · Rivers: nothing yet | rivers |
| `s109-borders-nothing-yet-no-results-loading-load-error.png` | 109 · Borders: nothing yet, no results, loading, load error | borders |
| `s110-routes-nothing-yet-no-results-loading-load-error.png` | 110 · Routes: nothing yet, no results, loading, load error | routes |
| `s111-layers-nothing-yet-empty-layer-no-results-load-error.png` | 111 · Layers: nothing yet, empty layer, no results, load error | layers |

## Contradictions and gaps (owner decisions; defaults in brackets)
1. v11 brings serif titles back (panel title 17px, item title 15px, Georgia stack). The tabs already merged (More, Layers, Borders) were built from v2 (sans titles): they need a "v11 pass" (see `03-work-plan.md`).
2. The frames show Period | Moment as a toggle in the footer; the title of s1 still says "Time-travel button" [the toggle].
3. Border type names differ between frames (Kingdom / Province / Territory vs Country) [use the types dictionary].
4. Delete layer: modal (s69) vs inline bar (s85/s86); delete river is an inline bar (s107) [modal for border, route, layer, type; the river bar as drawn in s107 until the owner says one pattern].
5. No frame for: hover popup and point card of a place on the map, GeoJSON import result, loading states of More, desktop-wide panel [extend the same states as s60, s109-s111].
6. Frame numbers skip (s004-s006, ...): not missing frames.
7. Owner decision 2026-12-09: the place card has no expand / collapse / larger-panel buttons; frames s97 (dock) and s98 (whole panel) are not built as switchable states (the dock card opened from the map keeps only a close button). Explore is built from s3, s71, s70 (inline card) and the dock card without size controls.
