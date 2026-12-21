# Task: explore

**Depends on:** Foundation v2 merged. Parallel with borders, routes, layers.
**Read first (nothing else for exploration):** `docs/design-migration/00-project-map.md`, `01-design-system.md`, `02-shared-components.md`, `04-design-frame-map.md`, `05-browser-testing.md`, **`07-ui-kit.md` (parts that already exist: cards, sliders, toggles, lists, sheet, states; use them, never rebuild them)**; then only the source files listed under "Files this task owns".

## Rules (owner decision 2026-11-24; override anything older)
- Markup = static HTML in your own `app/index.html` regions + daisyUI v5 component classes (mapping table: `docs/design-migration/01-design-system.md`). Repeated items = `<template>` in your `tpl-explore` region. JS only clones/fills templates (`textContent`, `value`, `dataset`, attributes), toggles `hidden`/classes, handles events. **No HTML built from strings in JS** (`innerHTML = '<...' + x`), no `esc()`, no `insertAdjacentHTML` of strings.
- Custom CSS only where daisyUI has no class; in your own CSS file; no class name daisyUI owns (list in 01). No framework, no new dependency.
- Keep behaviour and stored data exactly as before; rewrite the rendering, keep the logic functions and their tests; tests that assert on HTML strings become browser tests (`docs/design-migration/05-browser-testing.md`).
- Visual bar: "matches the frame by eye" in a 400x860 screenshot; never claim a pixel match; say what you could not verify.

## Routes and views
- Tab `explore` (`#tab-explore`, `tab('explore')`); permanent link `#place-<id>`.
- Views: list (s001), Filters (s002, s055), place card in the list (s003) and as the whole panel (s098), card as editor (s071) and visitor (s070), notes list (s045), note form (s046, s067), place form in three screens (s064, s065, s066), Moment list (s022), states (s060), other places search (s061, s062), map point menu (s063).

## Functionality
- List: search (names, note text, highlight, x/Esc), count "N of M places" / "N places at c. 85 BCE", sort, fit map; rows = symbol tile, name, dates, note count; sorted by date in Moment (s022).
- Filters (accordion, closed): Type chips with counts, Certainty chips with counts, Language chips (top 5 by count + "+N" picker with checkboxes, counts, Clear/Done), Period From/To (date field, icons, CE|BCE, "Empty field = no limit"); filter button with red count; removable chips + Clear all.
- Place card: icons (edit, directions/route, add to layer, locate, expand), names with language tags, certainty/radius, sources (links), layers chips with x + "Add to a layer", routes chips + "Find a path from here..." / "Start a route here" (editor), notes: scoped "Notes of the layer X (2 of 8) Show all notes", Expand all, Add note; visitor: lock line + Log in.
- Notes: timeline items (title, language badge, date or period, text clamped with Show more/less), edit/delete, language filter chips, sort, collapse, pagination ("1-3 of 8").
- Note form: language pills, layers it belongs to (checkboxes), date field, title (required), text.
- Place form (new/edit): names (language pills +N, name, up, remove, Period row Set/Edit/Done), type pills, Began/Ended (or Height for a mountain), certainty, radius, sources (+ new source), position lat/lon (drag the pin), add the new place to layers; inline validation messages exactly as in s066; "Save failed: HTTP 500"; sticky Save/Cancel.
- Search other places (Nominatim, only on Enter or button, 3+ letters, cached, throttled): section "Other places (OpenStreetMap)", rows with chevron, skeleton while searching, "No other places found", "service is not available" alert, attribution.
- Map point menu: Open border..., Add place here, Route from here, Route to here; visitor: locked "Add place here" + message.
- Moment list: "N places at c. 85 BCE" and sorted by date (s022). The first moment `tbOpen()` picks (middle of the span instead of its first year) lives in `timebar.js`, which is foundation-owned: it is done there.

## Existing vs new (judged by keyword search only; confirm in code)
Browser tests: list+search, each filter and chip removal, language picker, place card expand/collapse, note add/edit/delete via the confirm modal, form validation messages (height, radius, lat/lon, name, unknown language), visitor (no edit buttons), Nominatim states with a stubbed fetch, `#place-<id>`, point menu. Logic tests in node for sort/filter/pagination.

## Prototype frames (`docs/prototype/png-v11/`)
Exists (verify): search, filters, notes, place form, Nominatim, Time travel, point menu. Likely new: language chips with "+N" picker, Certainty counts, scoped layer notes + "Show all notes", pagination of notes, "Find a path from here" chips, inline validation texts, read-only lock block, skeleton/empty/error states, other-places states.

## Missing screens and states (no frame; extend in the same style)
`s002` `s003` `s007` `s028` `s045` `s046` `s055` `s060` `s061` `s062` `s063` `s064` `s065` `s066` `s067` `s070` `s071` `s098` and the list content of `s001`, `s022`.

## Files this task owns
Hover popup and point card of a place on the map (no frame); unknown `#place-<id>`; throttled Nominatim; delete-note confirm (use the shared modal); place form save running state; empty data (no places).

## Shared components used
`app/js/sidebar/places.js`, `placeform.js`, `searchfield.js`, `actions.js` (place-card actions only), `app/js/map/map.js` (popup, point card, point menu only), `app/css/explore.css`, `tests/js/ui-explore.test.js`, regions `tab-explore` and `tpl-explore` of `app/index.html`.

## Must NOT modify
dateEditor, languagePills (+N picker), languageFilter, nameEditor, typePills, form frame, validation, notes list/note, states, confirm, toast, list row, footer (read only).

## Acceptance criteria
All files of other tasks; `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `app/css/base.css`, `app/css/sidebar.css`, `app/js/core/` (except `layer-rules.js` for layers), `service/`, `controller/`, `dev/`, `INTERFACES.md`, other regions of `app/index.html`. `timebar.js`, `period.js` (foundation).

## Tests
1. Every view, state and interaction listed renders as in its frame (by eye, 400x860), using daisyUI classes and templates; no HTML string is built in JS; no inline colours.
2. A record saved before and after has identical stored data; every behaviour in `docs/02-implemented-features.md` for this tab still works.
3. No new `window.AHM` call beyond `INTERFACES.md`; no cross-domain call added.
4. The whole suite passes (`NODE_PATH=... node tests/js/run.js`); `node tools/ci-check-pr.js <branch> origin/master` passes (build artifacts are the main agent's).

## Hand-off rules (set by the main agent)
- Work on your own branch from `feat/shared-foundation-tasks` (`feat/ui-explore`); never push `feat/shared-foundation-tasks` or `master`.
- Do NOT commit `app/dist/`, `graph/`, `context/`; the main agent builds them once.
- Do NOT edit: `docs/`, `tools/`, `changes/`, `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `base.css`, `sidebar.css`, the `head shell footer dialogs templates` regions and other workers' regions of `app/index.html`, other workers' files, `tests/js/lib/`. Need one changed: put the exact request in your report.
- `index.html`: edit only between `<!-- ahm:region tab-explore -->` and `<!-- ahm:region tpl-explore -->` markers (and their closing markers).
- Tests: `tests/js/ui-explore.test.js` (logic in node; UI in a real browser per `05-browser-testing.md`). Run the whole suite; all pass.
- Report: files changed; what was built per frame; tests (counts); what you could not verify; requests for shared changes. Nothing else.

## Fidelity loop (mandatory; owner request 2026-11-27)
Read `docs/design-migration/06-visual-fidelity.md` BEFORE you write markup and follow its loop for every frame: transcribe the frame, build, `node tools/ui.js shot` + `compare`, LOOK, list the differences, fix, repeat. First run `node tools/ui.js setup` (once). Your report must contain, per frame, the screenshot path, the comparison path, the differences found and fixed, and what remains. A report without comparison images is rejected.

## Update 2026-12-02 (main agent): kit, examples, quality gates
- The More, Layers and Borders tabs are finished and merged: they are the working examples (region markup in `app/index.html`, `more.css`, `layers.css`, `shapes.css`, `admin.js`, `layers.js`, `shapes.js`, their `ui-*.test.js`). The panel kit is `docs/design-migration/07-ui-kit.md`: use its parts, do not rebuild them. Foundation gives name editor, date field, language pills + "+N" picker, type pills, note template, form frame, states, confirm (`dialogs.js confirm()`), toast.
- Your tab region still holds the OLD markup (filters, `#list`, `#dock` with `#detail`...). Replace it with static markup + templates. **`#dock` and `#detail`/`#lyDetail`/`#shDetail`/`#rtDetail` are shared by all tabs: keep the dock element and the other tabs' detail containers exactly as they are; only the place details (`#detail`) is yours.**
- v1 helpers (`pfRow`, `pfRowDated`, `uiLanguagePills`, `uiTypePills`, `uiDateEditor`) are still used by `routes.js` (until the routes worker converts it): do not delete them; replace only your own uses and list in the report which have no user left.
- Order of work (commit after each, with its comparison images): 1) list + filters + search + states (s001, s002, s055, s060, s022); 2) place card + notes list (s003, s071, s070, s098, s045); 3) forms: place form in three screens, note form, name/language rows (s007, s028, s046, s056-s058, s064-s067); 4) other places search + map point menu (s061, s062, s063).
- Frame data: Artashat, Garni, Erebuni, Ani, Dvin are in the dev data; sources, layers and some notes may differ: feed missing records through a test scenario or `--js`, never by editing data files.
- Quality gates the earlier workers were sent back for (do not repeat): (1) tests must be lint-clean (`node tests/js/run.js` runs lint on tests too); (2) no "no markup from strings" test that cheats (slicing the file, deleting branches by regex, whitelisting lines): the check must scan the real code of your files, with a self-test that fails on a planted violation; (3) never parse HTML back with a regex to get a value: expose a function that returns the value; (4) edit only your files and region; a shared change = a request in the report (a small fix to a shared file is accepted only if you list it as "shared edit" with the reason); (5) no server change (`service/`, `dev/`) without asking: if a frame needs one, put the request in the report; (6) your own `changes/` entry and `tasks/` edits are not needed, the main agent does them.

## Build and commit rule (2026-12-03; overrides every older "do not commit app/dist / graph / context")
The owner does not run builds. Before EACH commit that changes `app/`: run `bun tools/build.js`, `node tools/make-graph.js`, `node tools/make-context.js`, then commit the changed `app/dist/`, `graph/`, `context/` together with your code. If `bun` is missing: `npm install -g bun` and `export PATH=$PATH:$(npm prefix -g)/bin`. A commit with a stale dist, graph or context fails the suite (`dist`, `graph`, `context` tests): run the whole suite before you push. If you truly cannot build, say so in the report and do not push a stale dist.

## daisyUI (how it is installed) and modern HTML/CSS
- In the app, daisyUI is loaded from the CDN by one `<link>` in the `head` region of `app/index.html` (`https://cdn.jsdelivr.net/npm/daisyui@5.8.2/daisyui.css`, v5.8.2). That is the whole installation: do not install daisyUI or Tailwind into the app, do not add a build step for it, do not vendor or edit it, never replace it with your own CSS.
- In a sandbox the CDN is blocked: `node tools/ui.js setup` puts a local copy where `node tools/ui.js shot` and the browser tests find it; the repo also holds the exact file at `tools/assets/daisyui-5.8.2.css` as a fallback. `shot` stops with an error if daisyUI is not applied.
- Use native HTML and modern CSS instead of JS wherever they do the job, with fallbacks: read `docs/design-migration/08-modern-css.md` (margin-trim, sibling-index(), gap decorations, contrast-color(), anchor positioning + popover, invoker commands `commandfor`/`command`, progress(), line-clamp, and the rest).

## Update 2026-12-05 (main agent): v11 design, routes merged, clean start
- The design is **v11** (`docs/prototype/prototype-standalone.html` + `docs/prototype/png-v11/`, ids = file numbers). This replaces the v2 frames named in the 2026-12-02 section above (same numbers, new look: serif titles, compact scale). Your frames: s1 and s22 (list content), s2, s55 (filters), s3, s98, s71, s70 (place card), s45 (notes list), s46, s67 (note forms), s7, s28, s64, s65, s66 (place form), s56, s57, s58 (language pills), s60 (states), s61, s62 (other places), s63 (map point menu), s68 (confirm). Read real values with `node tools/ui.js protocss sNN ".row, h3, .chip"` and render references with `node tools/ui.js proto sNN /tmp/ref.png`.
- Captions in the frames that name a state (NO RESULTS, LOADING, COULD NOT LOAD, INPUT ERRORS and similar uppercase labels) are design annotations, not UI; check with `protocss` which captions are real UI.
- Clean start: earlier explore attempts (`origin/feat/ui-explore`, 9 commits, built on the old base) are discarded. Do not read, merge or copy them.
- The Routes, Layers, Borders and More tabs are merged: the finished examples of the expected quality. After the Routes merge the v1 helpers (`pfRow`, `pfRowDated`, `uiLanguagePills`, `uiTypePills`, `uiDateEditor`) are used only by `placeform.js` (yours) and defined in `placeform.js` / `components.js`: when you have replaced your uses, delete the ones defined in `placeform.js`; those in `components.js` (foundation-owned) are listed in your report for the main agent to delete.
- Shared files you must not change: `period.js`, `timebar.js`, `ui.js`, `footer.js`, `shell.js`, `kit.js`, `fields.js`, `dialogs.js`, the other tabs' tests. (The earlier attempt edited `period.js`, `ui.js`, `ui-layers.test.js`; that is what to avoid.)
- Build rule and modern HTML/CSS sections at the end of this file apply (commit with the build; `docs/design-migration/08-modern-css.md`).

## Update 2026-12-06 (main agent): the place card, and why the last two attempts missed the design
What was wrong in the last attempt (checked against the frames): the place card was not built from the design's card. Names were plain text lines with stray dots and no language tags; there was no continuous blue edge and no card body/header split; the header showed "note count + chevron" in the dock where the design shows "expand + close"; layers and routes were text, not chips; the Period footer disappeared while a card was open (the design keeps it); the card did not exist inline in the list at all. Root cause: the worker never opened the prototype's structure; it designed a card from the text of the task.

**Method from now on (mandatory, before any markup): `node tools/ui.js protohtml s3` (and s71, s70, s97, s98) prints the real structure of the prototype screens (tags, classes, text, icons). Build the same structure from kit / daisyUI parts, element for element, and read the real sizes with `protocss`.**

One card, three places (all from prototype `div.acc.open`):
- **Anatomy (`.acc`)**: `acc-h` = marker tile (`span.mk`) + title/dates (`div.tx`: `.nm` serif title in blue when open, `.dt`) + right side; `acc-b` = `div.tools` (edit, directions/route, add to layer, locate, spacer, expand at the far right) + `div.names` (each name: serif text + small-caps language tag `em`, e.g. "Արտաշատ HY  Artaxata LA", no dots) + `div.sec` "Layers" + `div.chips` (layer chips with colour dot and x, dashed "+ Add to a layer") + "Routes" (route chips, "Find a path from here...", "Start a route here") + "Notes · N" with "Expand all" and `div.note` items (serif title, language badge + clock + date, 3-line clamp, "Show more", edit and delete icons) + "Add note". The open card has ONE continuous 3px blue left edge from header to bottom, a card background, radius 12.
- **Inline card in the list (s3, s71, s70)**: the clicked row becomes the open `.acc` inside `ul.list`; header right = note count + chevron. s71 is the editor view (layers chips, routes chips, Expand all); s70 is the visitor view (no edit icons, lock line "Adding places and notes is limited to administrators. Log in").
- **Dock (s97)**: the same card under a drag grip below the list (list rows above stay visible); header right = two icon buttons (expand, close); the body shows names and notes. The "Drag to resize (double-click to reset)" tooltip is the existing resize behaviour.
- **Whole panel (s98)**: the same card alone in the scroll area (list and search hidden); header right = collapse and close.
- Reading of the design (confirm in the report if the app differs): a row click expands the card inline (s3); the expand icon in the card's tools row moves it to the dock (s97), the dock's expand button takes the whole panel (s98), collapse returns. Map marker click and `#place-<id>` open the inline card (row selected, list scrolled to it). The Period | Moment footer stays visible in every one of these states; only forms (a Save bar) hide it. Keep the existing dock/resizer logic (`layout.js`, `#dock`) and only fill `#detail`.
- The list rows (s1, s22): `li.row` = marker tile + name (serif 15) + dates (muted) + note-count icon and number on the right; the selected row has the blue left edge.
- Fonts: the screenshots from the owner's machine showed monospace letters everywhere; the app's stacks are `system-ui, 'Segoe UI', 'DM Sans', Roboto, Arial, sans-serif` and Georgia for titles. Do not change fonts; report if titles are not serif (the v11 pass fixes them).

## Update 2026-12-09 (owner decisions): no expand/collapse states, scrolling, popups
- **Owner decision: the place card has no expand / collapse / "larger panel" buttons and no transition between sizes.** Frames s97 (dock) and s98 (whole panel) are NOT built as states you can switch to. Remove the tools-row "Larger panel" icon, the dock header's expand button, the whole-panel collapse button and the code path to the whole-panel state. Kept: the inline card in the list (row click; header right = note count + chevron) and the dock card that opens from the map marker or `#place-<id>` (header right = close only). The Edit place form opens inside the card and keeps the inline header (marker, name, count + chevron).
- The form must scroll to its last field above the sticky Save bar (position, "add to layers"), in the inline card, the dock and the whole panel, at heights 600 and 860 and widths 320 / 400 / 460 / 520. One scroller, no nested scrollers that trap the wheel, no horizontal scrollbar anywhere in the card.
- No popup may ever appear at a window corner or be cut by the panel edge. Every menu (language picker, certainty overflow, add-to-layer, format menu) opens inside the panel under its trigger, fully visible, in every browser; test with the anchor-positioning fallback forced (see Correction 3). Certainty chips (Not stated, Exact, Approximate, Disputed) are four chips that WRAP; there is no "+N" for certainty (the "+N" picker is only for language lists, s55-s58).
- Date field: mode Unknown shows only the mode control (no format chip, no inputs). Exact/Approx: format chip left + preview right, then ONE row = input(s) + CE|BCE join on the same row (join `flex:none`, input `flex:1 1 0; min-width:0`). Range: From and To rows as in s48.
