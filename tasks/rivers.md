# Task: rivers

**Depends on:** Foundation v2 merged AND borders merged (it reuses the drawing-a-line panel and `shapes.js`).
**Read first (nothing else for exploration):** `docs/design-migration/00-project-map.md`, `01-design-system.md`, `02-shared-components.md`, `04-design-frame-map.md`, `05-browser-testing.md`, **`07-ui-kit.md` (parts that already exist: cards, sliders, toggles, lists, sheet, states; use them, never rebuild them)**; then only the source files listed under "Files this task owns".

## Rules (owner decision 2026-11-24; override anything older)
- Markup = static HTML in your own `app/index.html` regions + daisyUI v5 component classes (mapping table: `docs/design-migration/01-design-system.md`). Repeated items = `<template>` in your `tpl-rivers` region. JS only clones/fills templates (`textContent`, `value`, `dataset`, attributes), toggles `hidden`/classes, handles events. **No HTML built from strings in JS** (`innerHTML = '<...' + x`), no `esc()`, no `insertAdjacentHTML` of strings.
- Custom CSS only where daisyUI has no class; in your own CSS file; no class name daisyUI owns (list in 01). No framework, no new dependency.
- Keep behaviour and stored data exactly as before; rewrite the rendering, keep the logic functions and their tests; tests that assert on HTML strings become browser tests (`docs/design-migration/05-browser-testing.md`).
- Visual bar: "matches the frame by eye" in a 400x860 screenshot; never claim a pixel match; say what you could not verify.

## Routes and views
- Tab `rivers` (`tab('rivers')`): own sub-section; views: select rivers (s078), find and add (s079), drawing a line following a river (s077).

## Functionality
- Intro with More; search rivers; count + fit; accordion "Select rivers": Select by rectangle (button, active hint), "only fully inside" checkbox, Select by area (type a name; result chips with kind), note "5 new of 7 rivers found for Lori...", "N selected" header with show, fit, clear; selection list (icon tile, name, MAP tag, x).
- Find rivers: OSM search by name (Find), FOUND list with + (River/Canal, region, km), searching / none notes, "OR DRAW IT" (pencil, upload), "Follow a river between the points I click" toggle, Close.
- Drawing a line: reuse the borders panel (s077).

## Existing vs new (judged by keyword search only; confirm in code)
Browser tests: select by rectangle (stubbed map events), by area, only-fully-inside, selection list actions, find with stubbed OSM, follow-a-river.

## Prototype frames (`docs/prototype/png-v11/`)
Exists (verify): select by rectangle, by area, find, follow a river. Likely new: "only fully inside", result chips with kinds, MAP tag, upload option.

## Missing screens and states (no frame; extend in the same style)
`s077` `s078` `s079`.

## Files this task owns
Empty selection; OSM down; no river lines found (text is in s079); loading.

## Shared components used
The rivers mode code of `app/js/sidebar/shapes.js` (move it to a new `app/js/sidebar/rivers.js` if it separates cleanly), `tests/js/ui-rivers.test.js`, regions `tab-rivers`, `tpl-rivers`.

## Must NOT modify
nameEditor, typePills, styleEditor (line part), validation, states, list row, accordion, the drawing panel from borders.

## Acceptance criteria
All files of other tasks; `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `app/css/base.css`, `app/css/sidebar.css`, `app/js/core/` (except `layer-rules.js` for layers), `service/`, `controller/`, `dev/`, `INTERFACES.md`, other regions of `app/index.html`. the borders code and region.

## Tests
1. Every view, state and interaction listed renders as in its frame (by eye, 400x860), using daisyUI classes and templates; no HTML string is built in JS; no inline colours.
2. A record saved before and after has identical stored data; every behaviour in `docs/02-implemented-features.md` for this tab still works.
3. No new `window.AHM` call beyond `INTERFACES.md`; no cross-domain call added.
4. The whole suite passes (`NODE_PATH=... node tests/js/run.js`); `node tools/ci-check-pr.js <branch> origin/master` passes (build artifacts are the main agent's).

## Hand-off rules (set by the main agent)
- Work on your own branch from `feat/shared-foundation-tasks` (`feat/ui-rivers`); never push `feat/shared-foundation-tasks` or `master`.
- Do NOT commit `app/dist/`, `graph/`, `context/`; the main agent builds them once.
- Do NOT edit: `docs/`, `tools/`, `changes/`, `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `base.css`, `sidebar.css`, the `head shell footer dialogs templates` regions and other workers' regions of `app/index.html`, other workers' files, `tests/js/lib/`. Need one changed: put the exact request in your report.
- `index.html`: edit only between `<!-- ahm:region tab-rivers -->` and `<!-- ahm:region tpl-rivers -->` markers (and their closing markers).
- Tests: `tests/js/ui-rivers.test.js` (logic in node; UI in a real browser per `05-browser-testing.md`). Run the whole suite; all pass.
- Report: files changed; what was built per frame; tests (counts); what you could not verify; requests for shared changes. Nothing else.

## Fidelity loop (mandatory; owner request 2026-11-27)
Read `docs/design-migration/06-visual-fidelity.md` BEFORE you write markup and follow its loop for every frame: transcribe the frame, build, `node tools/ui.js shot` + `compare`, LOOK, list the differences, fix, repeat. First run `node tools/ui.js setup` (once). Your report must contain, per frame, the screenshot path, the comparison path, the differences found and fixed, and what remains. A report without comparison images is rejected.

## Update 2026-11-28 (main agent): start only after borders is merged, and use the kit
- **Precondition:** `feat/shared-foundation-tasks` must already contain the borders work (commit messages "Borders tab: ..."; `git log --oneline | grep -i "Borders tab"`). If it does not, STOP and report; do not start. You reuse the borders drawing-a-line panel (s077, "follow a river") and the shared list/add areas of `shapes.js`; the borders worker has rewritten them.
- `docs/design-migration/07-ui-kit.md` is the panel kit built by the `more` worker: USE it, do not rebuild it; a part that almost fits = one class/variant in your own css file and a request in the report. Your own classes: prefix `rv-`, in a new `app/css/rivers.css` (needs a line in `tools/domains.json` and a link in `index.html`: ask the main agent in your report; until then put the few rules in `app/css/shapes.css` under a `/* rivers */` block and every rule starting with `#side`).
- River TYPE editing (colour, width, pattern) is in the More tab (s043), done; do not touch it.
- Work example of the expected quality: the finished More tab and the Borders tab (regions in `app/index.html`, `more.css`, `shapes.css`).

## Build and commit rule (2026-12-03; overrides every older "do not commit app/dist / graph / context")
The owner does not run builds. Before EACH commit that changes `app/`: run `bun tools/build.js`, `node tools/make-graph.js`, `node tools/make-context.js`, then commit the changed `app/dist/`, `graph/`, `context/` together with your code. If `bun` is missing: `npm install -g bun` and `export PATH=$PATH:$(npm prefix -g)/bin`. A commit with a stale dist, graph or context fails the suite (`dist`, `graph`, `context` tests): run the whole suite before you push. If you truly cannot build, say so in the report and do not push a stale dist.

## daisyUI (how it is installed) and modern HTML/CSS
- In the app, daisyUI is loaded from the CDN by one `<link>` in the `head` region of `app/index.html` (`https://cdn.jsdelivr.net/npm/daisyui@5.8.2/daisyui.css`, v5.8.2). That is the whole installation: do not install daisyUI or Tailwind into the app, do not add a build step for it, do not vendor or edit it, never replace it with your own CSS.
- In a sandbox the CDN is blocked: `node tools/ui.js setup` puts a local copy where `node tools/ui.js shot` and the browser tests find it; the repo also holds the exact file at `tools/assets/daisyui-5.8.2.css` as a fallback. `shot` stops with an error if daisyUI is not applied.
- Use native HTML and modern CSS instead of JS wherever they do the job, with fallbacks: read `docs/design-migration/08-modern-css.md` (margin-trim, sibling-index(), gap decorations, contrast-color(), anchor positioning + popover, invoker commands `commandfor`/`command`, progress(), line-clamp, and the rest).

## Update 2026-12-05 (main agent): v11 design, clean start, borders and routes merged
- The design is **v11** (`docs/prototype/prototype-standalone.html` + `docs/prototype/png-v11/`, ids = file numbers). The v2 frame numbers in the sections above are replaced. Your frames: s78 (rivers list: search, count, fit, rows with eye, pinned "Add river"), s101 (list with the "Select rivers" card: Rectangle | Area name join, area-name field + result chips, "N selected" header with eye / fit / clear, selection list with "base map" tags and x, "Add 5 rivers" / Cancel), s79 (Add a river: OSM search + Find, FOUND list with +), s103 (Add a river states: searching with skeleton rows, nothing found, service error + Try again, large result note), s104 (drawing a river part: stepper "Start point set" / "2 Click near the end", "Follow the river between my points" toggle, error "The two points are not on the same river...", Undo, Start again, Finish / Cancel), s105 (river card: icons edit / edit shape / versions / fit / delete, names with language tags, Versions in time chips, LOOK: colour, line opacity, width, show name, In layers, notes, OSM attribution), s106 (the same card for a visitor: "Log in to change rivers."), s107 (delete river: inline bar "Delete this river? Its saved parts, versions and notes are removed. Layers stay. Delete / Cancel" drawn at the bottom of the panel: build it as drawn; if the UI kit has an inline confirm bar use it, else add it in your own css), s108 (nothing yet), s77 (drawing a line / follow a river: built by the Borders worker; reuse that panel, do not rebuild it). Confirms s68 / s69 are shared.
- Read real values with `node tools/ui.js protocss s105 ".row, h3, .chip"`; render references with `node tools/ui.js proto s105 /tmp/ref.png`. Uppercase captions that name a state (SEARCHING, NOTHING FOUND, SERVICE ERROR, LARGE RESULT, NO RESULTS, LOADING, COULD NOT LOAD) are design annotations, not UI: check with `protocss` which captions are real.
- Clean start: earlier rivers attempts (`origin/feat/ui-rivers`, about 20 commits, built before Borders and Routes) are discarded. Do not read, merge or copy them. Note that attempt also changed the server (delete a note): do not do that; if a frame needs a server operation, put the request in the report.
- Where the code is now: the Borders worker (merged) kept rivers mode working inside `app/js/sidebar/shapes.js` (shared list `#shList`, `#shAdd`, state `sh.mode === 'rivers'`, `sh.river`, `sh.rsel`, `sh.rbase`) and the nested region `tab-rivers` inside `tab-borders`; `tpl-rivers` is empty. You own the RIVERS parts of `shapes.js` (move them into a new `app/js/sidebar/rivers.js` if it separates cleanly and add it to `index.html`'s script list inside your region only if that is possible; otherwise stay in `shapes.js` and say so), the river parts of `app/js/map/shapes.js`, the regions `tab-rivers` + `tpl-rivers`. BORDERS MODE MUST KEEP WORKING EXACTLY: `tests/js/ui-borders.test.js` and `shapes.test.js` stay green; do not edit the borders parts, the borders region or the borders templates.
- The merged Routes, Layers, Borders and More tabs are the working examples of the expected quality (regions, `routes.js`, `layers.js`, `shapes.js`, their `ui-*.test.js`, `*.css`).
- Quality gates the earlier workers were sent back for: tests lint-clean; no "no markup from strings" test that cheats (it must scan the real code of your files and have a self-test that fails on a planted violation); never parse HTML with a regex to get a value; edit only your files and region; a shared change or a server change = a request in the report (a small fix in a shared file only if listed as "shared edit" with the reason).
