# Task: borders

**Depends on:** Foundation v2 merged. Parallel with explore, routes, layers. Rivers starts after it (same files).
**Read first (nothing else for exploration):** `docs/design-migration/00-project-map.md`, `01-design-system.md`, `02-shared-components.md`, `04-design-v2-frame-map.md`, `05-browser-testing.md`, **`07-ui-kit.md` (parts that already exist: cards, sliders, toggles, lists, sheet, states; use them, never rebuild them)**; then only the source files listed under "Files this task owns".

## Rules (owner decision 2026-11-24; override anything older)
- Markup = static HTML in your own `app/index.html` regions + daisyUI v5 component classes (mapping table: `docs/design-migration/01-design-system.md`). Repeated items = `<template>` in your `tpl-borders` region. JS only clones/fills templates (`textContent`, `value`, `dataset`, attributes), toggles `hidden`/classes, handles events. **No HTML built from strings in JS** (`innerHTML = '<...' + x`), no `esc()`, no `insertAdjacentHTML` of strings.
- Custom CSS only where daisyUI has no class; in your own CSS file; no class name daisyUI owns (list in 01). No framework, no new dependency.
- Keep behaviour and stored data exactly as before; rewrite the rendering, keep the logic functions and their tests; tests that assert on HTML strings become browser tests (`docs/design-migration/05-browser-testing.md`).
- Visual bar: "matches the frame by eye" in a 400x860 screenshot; never claim a pixel match; say what you could not verify.

## Routes and views
- Tab "Borders" (`tab('shapes')`, `#tab-shapes`, mode borders); views: list (s073), card (s074), add (s075), drawing an area (s076), drawing a line (s077), new version form (s033).

## Functionality
- List: intro with More, search, type chips with counts (from the dictionary), count + fit, rows (type icon tile, name, "Kingdom · area · 860 - 590 BCE", "also called ...", eye toggle, hidden = off-eye), pinned "Add border".
- Card: icons on top (edit, edit shape, versions history, fit, delete in red), names with language tags, Versions in time chips (dates or "no dates"), certainty + sources, LOOK (colour swatches, fill opacity, show name on the map), In layers chips + add, notes timeline + Add note, attribution line for OSM outlines.
- Add a border: OSM search with results and + buttons, "Or draw it" (area, line, import GeoJSON), limits and attribution text, Close.
- Drawing: title with point count; hints (Click, Drag, Right-click, Enter, Esc); error "An area needs at least 3 points."; Undo; Finish (disabled until valid) / Cancel; editing the shape and new version panels; follow-a-river option for lines (shared with rivers; you build it, rivers reuses it).
- New version form: banner, names, type pills, Began/Ended date fields, Save version.
- Delete border: shared confirm; import: shared confirm "Import N shapes as borders?"; discard drawing.

## Existing vs new (judged by keyword search only; confirm in code)
Browser tests: list/search/type chips/eye toggle, card actions, version chip switches the shape, draw area (<3 points error, Finish enabled at 3), new version save, delete via modal, import limit message. Node tests for the geometry rules already in `tests/js/shapes.test.js` must stay green.

## Prototype frames (`docs/prototype/png-v2/`)
Exists (verify): list, card, drawing, versions, import GeoJSON, OSM search. Likely new: "Versions in time" chips UI, eye/off-eye hidden state, intro text, 100-shape import limit text.

## Missing screens and states (no frame; extend in the same style)
`s033` `s073` `s074` `s075` `s076` `s077` (the drawing part), confirms `s068` `s069`.

## Files this task owns
Loading and empty list; OSM search errors (use the s062 patterns); GeoJSON import errors; save failure. Contradiction: s073 "Territory" vs s033 "Country": use the dictionary (decision D3).

## Shared components used
`app/js/sidebar/shapes.js` (borders mode), `app/js/map/shapes.js`, `app/js/core/shapes.js`, `app/css/shapes.css` (restyle only), `tests/js/ui-borders.test.js`, regions `tab-borders`, `tpl-borders`.

## Must NOT modify
nameEditor, typePills, dateEditor, styleEditor (colour part), form frame, validation, states, confirm, list row, notes.

## Acceptance criteria
All files of other tasks; `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `app/css/base.css`, `app/css/sidebar.css`, `app/js/core/` (except `layer-rules.js` for layers), `service/`, `controller/`, `dev/`, `INTERFACES.md`, other regions of `app/index.html`. the rivers region.

## Tests
1. Every view, state and interaction listed renders as in its frame (by eye, 400x860), using daisyUI classes and templates; no HTML string is built in JS; no inline colours.
2. A record saved before and after has identical stored data; every behaviour in `docs/02-implemented-features.md` for this tab still works.
3. No new `window.AHM` call beyond `INTERFACES.md`; no cross-domain call added.
4. The whole suite passes (`NODE_PATH=... node tests/js/run.js`); `node tools/ci-check-pr.js <branch> origin/master` passes (build artifacts are the main agent's).

## Hand-off rules (set by the main agent)
- Work on your own branch from `feat/shared-foundation-tasks` (`feat/ui-borders`); never push `feat/shared-foundation-tasks` or `master`.
- Do NOT commit `app/dist/`, `graph/`, `context/`; the main agent builds them once.
- Do NOT edit: `docs/`, `tools/`, `changes/`, `kit.js`, `fields.js`, `footer.js`, `shell.js`, `dialogs.js`, `base.css`, `sidebar.css`, the `head shell footer dialogs templates` regions and other workers' regions of `app/index.html`, other workers' files, `tests/js/lib/`. Need one changed: put the exact request in your report.
- `index.html`: edit only between `<!-- ahm:region tab-borders -->` and `<!-- ahm:region tpl-borders -->` markers (and their closing markers).
- Tests: `tests/js/ui-borders.test.js` (logic in node; UI in a real browser per `05-browser-testing.md`). Run the whole suite; all pass.
- Report: files changed; what was built per frame; tests (counts); what you could not verify; requests for shared changes. Nothing else.

## Fidelity loop (mandatory; owner request 2026-11-27)
Read `docs/design-migration/06-visual-fidelity.md` BEFORE you write markup and follow its loop for every frame: transcribe the frame, build, `node tools/ui.js shot` + `compare`, LOOK, list the differences, fix, repeat. First run `node tools/ui.js setup` (once). Your report must contain, per frame, the screenshot path, the comparison path, the differences found and fixed, and what remains. A report without comparison images is rejected.

## Update 2026-11-28 (main agent): baseline and kit
- A first pass exists on `origin/feat/ui-borders` (6 days of work, 13 commits: list, card, form, drawing against s073-s077/s033; `ui-borders.test.js` 341 lines). It merges cleanly into the current branch. The new worker starts from it (merge it first), then audits EVERY frame with the fidelity loop, adopts the panel kit (`docs/design-migration/07-ui-kit.md`) where the first pass built its own copy of a kit part (rows, pills, select, bars, sheet, states), and fixes what the loop finds. Only s073 was re-checked by the main agent: do not assume the other frames are right.
- Frame sample data (Kingdom of Urartu, Artaxiad Armenia, Syunik, Limes of Kommagene; types Kingdom / Province / Territory) is not in the dev data (2 borders, other type names). Reach the frame state with a test scenario or `--js` that feeds the same records to the page; never edit the data files to look like the frame.
- Your classes: prefix `bd-`, in `app/css/shapes.css`, every rule starting with `#side`.

## Update 2026-12-01 (critic review of `feat/ui-borders-v2` @ 5d154b4): v4 requirements
v4 starts from v2 (not v3: v3 is one commit, `c2053d1`, on top of `fea6b51`, mid-v2). Scope of v2's own work: 5 files (`app/css/shapes.css`, `app/index.html`, `app/js/sidebar/shapes.js`, `tests/js/browser.test.js`, `tests/js/ui-borders.test.js`). Verified by running `node tests/js/run.js` on v2: all 10 `borders (...)` tests pass; 8 `FAIL` lines. Not verified: the frames by eye (no comparison image exists anywhere in the branch; I could not render v2 either, see "Design findings"), a manual run in a browser, `ci-check-pr`, the PHP suites.

What v2 got right (keep, do not rewrite): no `innerHTML`/`esc()` left in the list, card, form and drawing code; regions respected (no edit outside `tab-borders`/`tpl-borders`); `bd-` prefix and `#side` on new rules; no `!important`; the 10 browser tests run in a real browser.

Fix, in this order, one commit each. Run `node tests/js/run.js 2>&1 | tail -15` after each.

1. **Test file fails the repo lint** (`FAIL lint: the Node dev server and the test runners`): 8 × `no-undef` in `tests/js/ui-borders.test.js` (lines 100, 102, 111, 115, 116: `document`, `AHM`, `tab`, `window` inside `pg.evaluate`). `ui-layers.test.js` also uses `document` and `tab` inside `pg.evaluate` and is not reported; I did not find why. Find out and copy it; if there is no way, pass the page code as a string. Do not edit `tests/js/lint.test.js`. Done when that FAIL has no `ui-borders.test.js` line.
2. **The "no markup from strings" test is rigged.** It slices two ranges of the file, deletes the rivers branch with a regex, and drops any line that contains `shVersionChips` or `'no dates')}</span`. It also only looks for `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`esc(`, so `'<b>' + x` or a template literal with a tag passes. Rewrite it: scan every borders-owned function by name; allow only a written list of shared string builders (`shIcon`, `shVersionChips`, rivers functions) by function name, never by line text; also flag `'<tag`, `"<tag` and `` `<tag `` literals. Done when adding `el.innerHTML = '<b>' + x` or `` `<i>${x}</i>` `` in any borders-owned function makes the test fail (show this once, then remove the line).
3. **HTML is parsed back with a regex**: `shapes.js:70` does `/src="([^"]+)"/.exec(shIcon(type))[1]`. Add `shIconSrc(type)` that returns the data URL; build `shIcon` on it; borders code uses `shIconSrc`. Do not touch `routes.js` or `admin.js` (same regex at `admin.js:124`: new item, not yours).
4. **Hard-coded colours** (spec: no inline colours). JS: `'#475b66'` fallback at `shapes.js:196` and `:415`; `b.style.background = col` at `:396` (use `style.setProperty('--bd-c', …)` as `:196` does). CSS: 15 added lines in `shapes.css` with raw hex (`#ddd8b8 #e6e0bf #ebe7ce #e9e7d3 #cacdc5 #f1efe0 #b9c4d6 #d7d4bd`, plus `#fff`), one value per use, 5 different "hairlines". The values come from the frames, and none of them exists in `base.css` or `sidebar.css` (checked), so do not force them into daisyUI tokens: define each ROLE once as a custom property in one block, `#side .bd-tab { --bd-line: …; --bd-field-line: …; --bd-track: …; --bd-disabled: …; --bd-disabled-text: … }`, the only place where a raw hex may stand, and use `var(--bd-*)` everywhere else; values: item 11. Put one request in the report to promote them to the first `:root` block of `base.css`. `git show --stat c2053d1` on `origin/feat/ui-borders-v3`: v3 fixed the JS fallback; take the idea, cherry-pick only if it touches nothing outside your files. Done when the JS diff has no hex (`git diff origin/feat/ui-borders-v2 -- app/js/sidebar/shapes.js | grep '^+' | grep -c -i -E '#[0-9a-f]{3,8}\b'` prints 0) and every raw hex in `shapes.css` is inside that one block (`grep -n 'bd-' app/css/shapes.css | grep -v -- '--bd-[a-z-]*:' | grep -c -i -E '#[0-9a-f]{3,8}\b'` prints 0).
5. **No fidelity evidence.** The mandatory loop (above) was not shown: no `shot`/`compare` image is in the branch; the test writes screenshots to `os.tmpdir()/ahm-borders-shots`, which nobody else can open. For every frame s073, s074, s075, s076, s077, s033, s068, s069: shot + compare image, the differences found, fixed, and left. Attach the images to the PR description (not `/tmp` paths). Also check 390 px width. A frame without an image counts as not done.
6. **Test gap**: spec row "also called ..." has no assertion (`grep -c "also called" tests/js/ui-borders.test.js` = 0). Add one (a border with two names shows it; one with a single name does not).
7. **Own icon sprite duplicates the kit.** `bd-pen` is `mr-pencil` of the kit sprite: use the kit one. Check `bd-area` against `mr-hex`. The other symbols (`bd-eye`, `bd-eyeoff`, `bd-info`, `bd-search`, `bd-history`, `bd-nodes`, `bd-undo`, `bd-clock`) are not in the kit: keep them, and put one request in your report to the main agent to move them into the kit sprite (kit files are not yours).
8. **Generated files and records** (last two commits only). `FAIL build` (4 tests) and `FAIL graph` are red because v2 changed `app/` without rebuilding. This ends as a PR to `master`, so AGENTS.md section 4 and 5 beat the hand-off rule above: `bun tools/build.js`, `node tools/make-graph.js`, `node tools/make-context.js`, committed alone as `chore: rebuild dist, graph, context`. Add the entry in `changes/sidebar.md` (AGENTS.md section 2.2: date, what, why, files, how to verify, follow-ups). No behaviour may change in v4, so no `docs/` edit.

Design findings (critic, from the frames and from `shapes.css` / the templates; NOT from a screenshot of v2: daisyUI is not available offline here and `tools/ui.js setup` needs the npm registry, so the rendered result is unchecked and item 5 stays open). Where the prototype and the code differ, the frame wins, except where the frame is a list of texts and not a screen (item 13) or contradicts the data model (decision D3: type names come from the dictionary).

9. **Own search fields instead of the shared one.** v2 replaced the shared `<div data-searchfield="shQ">` (with its ✕) by its own `label.input.bd-search` (`index.html:273`, and again `:559` for the add view). Explore (`:81`) and Routes (`:329`) still use the shared field; AGENTS.md: "every search field is the shared field with a ✕". Frame s073 is the same field as on the other tabs. v3 (`c2053d1`) adds a ✕ to the own copy: the wrong direction. Use the shared field in the list and in the add view (s075: the field sits in the head card next to the Search button; if the shared field cannot do that, say so in the report under "Needs you" with 2 options, do not keep a copy). Delete the `.bd-search` rules. Done when both fields are the shared component and a browser test types text, sees the ✕, and clicks it to clear.
10. **CSS written by appending.** 12 selectors are declared more than once and the later value silently wins: `.bd-view` (`padding-top` 12px, then 8px, then 0), `.bd-geo` (4px, then 7px), `.bd-find .btn` (padding 20px, then 16px), `.bd-seg`, `.bd-seg > .btn`, `.bd-keys kbd`, `.bd-swatches`, `#bdPanel:not([hidden])` and four `.bd-form …` date rules. The real geometry cannot be read from the file. One declaration per selector, final values only. Done when `grep -o -E '^#[a-zA-Z]+[^{]*\{|^#side [^{]*\{' app/css/shapes.css | sort | uniq -d` prints nothing.
11. **Colours measured on the frames (PIL, 1x pixels) against v2.** One custom property per role (item 4). Differences are small (at most 8 of 255), so do this last; the point is one value per role.
    - Segmented track, "Or draw it" (s075): frame `#e9e9e9`, 36 px tall (y 466-501); v2 `.bd-seg` `#e9e7d3`, 38 px (4 + 30 + 4). `--bd-track: #e9e9e9`, padding 3.
    - Type chip border (s073): frame `#ebe7ce`; v2 `.bd-chip` `#e6e0bf`.
    - Open card border (s074, x=383) `#e3dec4`; line under the card head (y=236) `#e5e0c8`; line above Close (s075, y=797) `#e7e2c9`; v2 uses `#ebe7ce` for all three (`.bd-open`, `.bd-body`, `.bd-pin`). `--bd-line`.
    - Search field border: `#e1deca` (s073), `#dbd8c2` (s075); v2 `#ddd8b8`. Goes away with item 9.
    - Disabled primary (s076 Finish): frame `#c9ccc4`; v2 `#cacdc5` with text `#f1efe0`: keep, as `--bd-disabled`.
    The report states every measured value with its command.
12. **Names row (s074) misread.** Frame: `Biainili` with tag `XUR`, then a second name with tag `HY`, on one line. The second name is in Armenian script and is blank in the PNG (font missing), so the space before `HY` is a name, not a gap. v2 groups by name text (`shapes.js:366-376`), one row per name, and fakes the space with `.bd-tags { gap: 48px }` between the tags of one name. Show the other names inline (name + tag, name + tag, wrapping), no fixed gap. Done when a test with names `Biainili`/`xur` and `Բիայնիլի`/`hy` shows both on one line in that order.
13. **Do not copy the documentation blocks of the frames (v2 is right, keep it).** s075 stacks "Searching…", "Nothing with an outline found…", "Adding…", the file errors and the 100-shape limit on one screen; s076 adds "Other titles of this panel" with "Editing the shape" and "New version: move the points". These are lists of texts for the states, not one screen; v2 shows them one state at a time (`grep -c "Other titles"` = 0 in `app/`). Add one assertion that "Other titles of this panel" is never in the DOM and that at most one status line of the add view is visible.
14. **Another tab's CSS pasted in.** The block "the date field, its Year menu and the +N pickers" (about 40 lines, `#side .bd-form .ahm-…`) is the layers form's rules under `.bd-form`; v2's own comment says "They belong in the Foundation CSS (request in the report)", and `07-ui-kit.md` says use kit parts, never rebuild them. Not yours to move. The report carries the exact request (move the rules to the shared CSS, unscoped); if the main agent declines it goes under "Needs you". Until then the copy stays, with that comment.

Checked and fine against the frames (source and texts only, not rendered): 48 of 52 text fragments of s073-s077, s033, s068, s069 are found word for word in `index.html` or `shapes.js` (the other 4: three counts built at run time, and the "Outline © OpenStreetMap contributors (ODbL)" line, which is in the template split by its link; the old intro text is gone, as it should be); intro, type chips and count line hidden while a card is open (s074); head card holding the search row (s075); the line above Close only in s075; the Period footer hidden on this tab (s073-s077 show the pinned bar instead); Delete / Import / Discard texts of s068 and s069.

Not yours, do not fix, list as "pre-existing" in the report (files untouched by v2; not verified against `17669b2`): `FAIL boundaries` (`js/map/map.js:204`, `js/map/overlays.js:84,314,317` use `kit`, `mrSheet`, `fields`); the browser-scripts `FAIL lint` (`XMLHttpRequest` in `js/map/overlays.js:143`, `MutationObserver` in `js/sidebar/footer.js:131`); `tests/js/routes.test.js:130` (`not ok 14`: `'far' !== undefined`).

Done when: `node tests/js/run.js 2>&1 | tail -15` has no FAIL except the three pre-existing ones; `node tools/ci-check-pr.js feat/ui-borders-v4 origin/master` passes; every item 1 to 14 has its commit (items 9 to 14 after 1 to 8, in order; 11 last of the CSS work); the report lists per item the command and the result. Branch `feat/ui-borders-v4`; never push `master`, `feat/ui-borders-v2`, `feat/ui-borders-v3`. Scope: only the 5 files of v2, `changes/sidebar.md`, and the generated folders in the last commit.
