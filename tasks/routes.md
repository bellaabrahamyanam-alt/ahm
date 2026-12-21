# Task: routes

**Depends on:** Foundation v2 merged. Parallel with explore, borders, layers.
**Read first (nothing else for exploration):** `docs/design-migration/00-project-map.md`, `01-design-system.md`, `02-shared-components.md`, `04-design-frame-map.md`, `05-browser-testing.md`, **`07-ui-kit.md` (parts that already exist: cards, sliders, toggles, lists, sheet, states; use them, never rebuild them)**; then only the source files listed under "Files this task owns".

## Rules (owner decision 2026-11-24; override anything older)
- Markup = static HTML in your own `app/index.html` regions + daisyUI v5 component classes (mapping table: `docs/design-migration/01-design-system.md`). Repeated items = `<template>` in your `tpl-routes` region. JS only clones/fills templates (`textContent`, `value`, `dataset`, attributes), toggles `hidden`/classes, handles events. **No HTML built from strings in JS** (`innerHTML = '<...' + x`), no `esc()`, no `insertAdjacentHTML` of strings.
- Custom CSS only where daisyUI has no class; in your own CSS file; no class name daisyUI owns (list in 01). No framework, no new dependency.
- Keep behaviour and stored data exactly as before; rewrite the rendering, keep the logic functions and their tests; tests that assert on HTML strings become browser tests (`docs/design-migration/05-browser-testing.md`).
- Visual bar: "matches the frame by eye" in a 400x860 screenshot; never claim a pixel match; say what you could not verify.

## Routes and views
- Tab `routes` (`#tab-routes`); views: list + path finder (s080), ways found (s081), no path / input errors (s082), card (s083), drawing (s084), save form (s034).

## Functionality
- Path finder accordion (collapsed subtitle shows "Van -> Artashat" or "No path"): From/To (place search), swap, clear, Find path, Clear, help text; results "3 ways, shortest first": cards "Van -> Tushpa -> Artashat 420 km · 2 routes" with route chips and segment km; errors: empty, same place, "Vann is not a place of the map".
- List: intro + More, search, type chips with counts, count + fit, rows (coloured line icon, name, "Trade · one way · Van -> Artashat · 550 BCE - 300 CE", eye), pinned "Add route".
- Card: icons (edit, edit path, versions, reverse, fit, delete), versions chips, Places on the way (chips with km and "free waypoints"), Joins chips + hint, LOOK (colour, opacity, width, show name), In layers, attribution (OSRM / OSM).
- Drawing: LIVE HINT card that changes while drawing, hints list, errors "needs a start and at least one more point", "No road between these two points: a straight line was used", Undo, Finish/Cancel; editing the path / new version panels.
- Save form: banner "Save the route 212 km · 4 points", places on the way, names, type pills, Usable both ways toggle, Began date field, Save route / Back to the map / Discard (shared confirm).

## Existing vs new (judged by keyword search only; confirm in code)
Browser tests for the finder (found / none / each input error), list, card, drawing errors with a stubbed router, save form (both ways toggle), discard modal. Existing `routes.test.js` stays green.

## Prototype frames (`docs/prototype/png-v11/`)
Exists (verify): path finder, drawing with OSRM, versions, joins. Likely new: swap/clear buttons layout, live hint card, input error texts, free-waypoint note, joins chips.

## Missing screens and states (no frame; extend in the same style)
`s034` `s080` `s081` `s082` `s083` `s084`, confirms `s068` `s069`.

## Files this task owns
OSRM down; empty list; no routes for the period; delete confirm text for routes (s068).

## Shared components used
`app/js/sidebar/routes.js`, `app/js/core/routes.js`, `tests/js/ui-routes.test.js`, regions `tab-routes`, `tpl-routes`.

## Must NOT modify
nameEditor, typePills, dateEditor, styleEditor (line part), form frame, validation, states, confirm, list row, accordion.

## Acceptance criteria
All files of other tasks; `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `app/css/base.css`, `app/css/sidebar.css`, `app/js/core/` (except `layer-rules.js` for layers), `service/`, `controller/`, `dev/`, `INTERFACES.md`, other regions of `app/index.html`.

## Tests
1. Every view, state and interaction listed renders as in its frame (by eye, 400x860), using daisyUI classes and templates; no HTML string is built in JS; no inline colours.
2. A record saved before and after has identical stored data; every behaviour in `docs/02-implemented-features.md` for this tab still works.
3. No new `window.AHM` call beyond `INTERFACES.md`; no cross-domain call added.
4. The whole suite passes (`NODE_PATH=... node tests/js/run.js`); `node tools/ci-check-pr.js <branch> origin/master` passes (build artifacts are the main agent's).

## Hand-off rules (set by the main agent)
- Work on your own branch from `feat/shared-foundation-tasks` (`feat/ui-routes`); never push `feat/shared-foundation-tasks` or `master`.
- Do NOT commit `app/dist/`, `graph/`, `context/`; the main agent builds them once.
- Do NOT edit: `docs/`, `tools/`, `changes/`, `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `base.css`, `sidebar.css`, the `head shell footer dialogs templates` regions and other workers' regions of `app/index.html`, other workers' files, `tests/js/lib/`. Need one changed: put the exact request in your report.
- `index.html`: edit only between `<!-- ahm:region tab-routes -->` and `<!-- ahm:region tpl-routes -->` markers (and their closing markers).
- Tests: `tests/js/ui-routes.test.js` (logic in node; UI in a real browser per `05-browser-testing.md`). Run the whole suite; all pass.
- Report: files changed; what was built per frame; tests (counts); what you could not verify; requests for shared changes. Nothing else.

## Fidelity loop (mandatory; owner request 2026-11-27)
Read `docs/design-migration/06-visual-fidelity.md` BEFORE you write markup and follow its loop for every frame: transcribe the frame, build, `node tools/ui.js shot` + `compare`, LOOK, list the differences, fix, repeat. First run `node tools/ui.js setup` (once). Your report must contain, per frame, the screenshot path, the comparison path, the differences found and fixed, and what remains. A report without comparison images is rejected.

## Build and commit rule (2026-12-03; overrides every older "do not commit app/dist / graph / context")
The owner does not run builds. Before EACH commit that changes `app/`: run `bun tools/build.js`, `node tools/make-graph.js`, `node tools/make-context.js`, then commit the changed `app/dist/`, `graph/`, `context/` together with your code. If `bun` is missing: `npm install -g bun` and `export PATH=$PATH:$(npm prefix -g)/bin`. A commit with a stale dist, graph or context fails the suite (`dist`, `graph`, `context` tests): run the whole suite before you push. If you truly cannot build, say so in the report and do not push a stale dist.

## daisyUI (how it is installed) and modern HTML/CSS
- In the app, daisyUI is loaded from the CDN by one `<link>` in the `head` region of `app/index.html` (`https://cdn.jsdelivr.net/npm/daisyui@5.8.2/daisyui.css`, v5.8.2). That is the whole installation: do not install daisyUI or Tailwind into the app, do not add a build step for it, do not vendor or edit it, never replace it with your own CSS.
- In a sandbox the CDN is blocked: `node tools/ui.js setup` puts a local copy where `node tools/ui.js shot` and the browser tests find it; the repo also holds the exact file at `tools/assets/daisyui-5.8.2.css` as a fallback. `shot` stops with an error if daisyUI is not applied.
- Use native HTML and modern CSS instead of JS wherever they do the job, with fallbacks: read `docs/design-migration/08-modern-css.md` (margin-trim, sibling-index(), gap decorations, contrast-color(), anchor positioning + popover, invoker commands `commandfor`/`command`, progress(), line-clamp, and the rest).

## Update 2026-12-03 (main agent): v11 design, kit, examples
- The design is now **v11** (`docs/prototype/prototype-standalone.html` + `png-v11/`): serif titles (panel 17px, item 15px, Georgia), compact scale (field 36, in-card button 36, form button 44, chip 28, tile 32, icon button 32). Your frames: s80 (list + path finder card), s81 (ways found), s82 (no path + input errors), s83 (route card), s84 (drawing), s34 (save form), s110 (nothing yet / no results / loading / could not load), confirms s68 + s69 (delete route, discard). Type editor for routes (s43) belongs to More (done).
- Read exact values with `node tools/ui.js protocss s83 ".row, h3, .chip"`; render a reference with `node tools/ui.js proto s83 /tmp/ref.png`.
- Some uppercase captions in the frames are design annotations describing a state, not UI: INPUT ERRORS, NO RESULTS, LOADING, COULD NOT LOAD, OTHER TITLES OF THIS PANEL, and "LIVE HINT (changes while you draw)". The UI shows the state itself (the red field, the empty block, the skeleton rows, the error alert), not the caption. Check in the prototype (`protocss`) which captions are real UI before you build them.
- Frame data (Van - Artashat road, March of Tigranes, Royal road, Lake road, Trade road, Tushpa, Dvin) is partly in the dev data; feed the missing records through a test scenario or `--js`, never by editing data files.
- Examples of the expected quality, already merged: Layers, Borders, More tabs (regions in `app/index.html`, `layers.css`, `shapes.css`, `more.css`, `ui-layers.test.js`, `ui-borders.test.js`, `ui-more.test.js`). The panel kit: `docs/design-migration/07-ui-kit.md`. Modern HTML/CSS: `docs/design-migration/08-modern-css.md`.
- `routes.js` still builds markup from strings and uses the old v1 helpers (`pfRow`, `uiLanguagePills`, `uiTypePills`, `uiDateEditor`): replace them with the Foundation name editor, language pills, type pills and date field; after your work no file uses the v1 helpers from your side (list which ones have no user left).
- Quality gates the earlier workers were sent back for: tests lint-clean; no "no markup from strings" test that cheats (it must scan the real code and have a self-test that fails on a planted violation); never parse HTML with a regex to get a value; edit only your files and region; a shared change or a server change = a request in the report (a small fix in a shared file only if listed as "shared edit" with the reason).
