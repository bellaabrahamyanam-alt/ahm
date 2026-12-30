# TODO: the only list of work

The single place for what is to be done. It replaces task specs, proposals and requests (they are history in `changes/archive/`).

**How it works**
- The owner adds items and decides. The `builder` agent takes an item (`builder: T-003`, or `builder: next`), does it all (spec, tests, design, code, docs) and opens a pull request. The `critic` agent checks the pull request and merges it, or reports to the owner.
- One item = one pull request. Item ids `T-NNN` are never reused.
- **Needs you** holds what only the owner can decide. The builder writes the question there with 2 or 3 options and a recommendation, and stops that item. The owner answers by adding a line `Approved: <date> <decision>` to the item.
- **Protected files** (list `protected` in `tools/domains.json`: agent rules, CI, contracts `INTERFACES.md` and `interfaces/`, ownership) change only in an item that has an `Approved:` line. The pull request description then has `Owner-approved: T-NNN`, and the critic checks it against this file on `master`.
- When an item is finished the builder moves it to **Done** with the date and the pull request number. Keep the last 15 in Done; older ones go to `changes/archive/`.

Item format: `- [ ] T-NNN Title` then indented lines: `Done when:` (what can be checked), `Contract:` yes or no (does it change `INTERFACES.md`).

## Map of the list

**Needs you (owner)**
- History and time: T-049, T-050, T-051, T-052
- Place and line types, interfaces: T-026, T-002
- Campaigns: T-003, T-001
- Project and CI: T-054, T-004
- Storage in SQL and notes in the forum: T-108, T-109, T-110, T-111, T-112

**Next (builder)**, in this order (`builder: next` takes the first open item of the first group)
- 0. One component per concern: T-070 to T-078
- 1. Rivers and 3D: T-058, T-064, T-065, T-059, T-061, T-062
- 2. History and time: T-067, T-068, T-042
- 3. Analysis and sharing: T-044, T-045, T-047
- 4. Data checks and server rules: T-037, T-031, T-032
- 5. Tests and code health: T-029, T-030, T-033, T-012, T-011, T-028
- 6. Campaigns: T-013
- 7. SQL storage and notes in the forum (after T-108 and T-109): T-113, T-114, T-115, T-116, T-117, T-118, T-119, T-120, T-121

**Done**: the last 15 below.

## Needs you (owner)

### History and time

- [ ] T-144 Needs you: `tools/domains.json` lists single files (`dialogs.js`, `kit.js`, `fields.js`, `components.js`), so the rewrite cannot delete them.
  1. allow editing the list in the commit that deletes a file; 2. keep those files as thin classic scripts. Recommendation: 1.
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.

- [ ] T-146 Needs you: the build test "the style is not larger than the sources" leaves no room to delete CSS (agent B, 2026-12-31)
  The minified CSS must stay under 106 % of the sources without comments; it is at 105.7 %, because `:is(#side, #dlg)` rules are written out twice. Deleting about 3,600 characters of plain CSS fails it (deleting the dead rules listed on the board, B section, gave 106.3 %). 1. raise the limit in `tests/js/build.test.js` to 110 %; 2. keep dead CSS until `#dlg` is gone, then delete. Recommendation: 1 (the test is there to catch a minifier that does not minify, and 110 % still does).
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.

- [x] T-145 The empty scaffold `sidebar/store.js` + `index.jsx` and its browser test are deleted (option 1, the owner's answer in chat, 2026-12-29).
  Contract: no.
- [ ] T-142 Decide: PR #107 (T-136) is partial
  All tests and CI pass, but `shapes.js` (176 non-empty lines) is not deleted, the size gate is not met, and "Edit" on a scrolled route card now jumps to the top (`dev` keeps the position). 1. fix the scroll, then merge and treat the rest as a new item; 2. delete `shapes.js` first, then merge; 3. close the PR. Recommendation: 1 (smallest step that keeps behaviour as on `dev`).
  Agent B, 2026-12-27: the scroll jump named above is fixed in `4bd653a` (browser test in `ui-routes`), so the first part of option 1 is done.
  Done when: you write `Approved: <date> 1`, `2` or `3`.
  Contract: no.

Decisions for the time and history block (T-040 to T-047).

- [ ] T-049 Decide: objects with no dates when the time slider is on (T-040)
  1. always shown; 2. always hidden; 3. shown faded, with a switch "Show undated" in the slider bar. Recommendation: 3 (nothing disappears by surprise, and you can still clear the map).
  Done when: you write `Approved: <date> 1`, `2` or `3`.
  Assumed: 2026-11-16 option 3 (the recommendation) is built in T-040, because the owner asked in the chat to build T-040 and did not answer here; say `Approved: <date> 1` or `2` to change it (one default and one test).
  Contract: no.
- [ ] T-050 Decide: swipe compare of historical map pictures (overlays)
  What it is: a vertical curtain you drag over the map: on one side the old picture, on the other the modern map, plus a fade slider. It shows at once where the old picture matches (rivers, coasts, towns) and where it does not. It builds on the overlays you already have (`overlays.json`, a picture fitted by four corners). 1. build it after T-040; 2. skip. Recommendation: 1, it is small. True georeferencing with control points is a separate, bigger item.
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.
- [ ] T-051 Decide: marking "fact" or "hypothesis" (instead of drawn annotations)
  What: no drawing tools. Each note gets an optional status `fact` (from a source) or `hypothesis` (your interpretation), shown as a small badge and usable in search filters. It is a new header line `status:` in the note file and one field in the note form. 1. build it; 2. no. Recommendation: 1 only if you want to separate sources from your own readings; otherwise 2.
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.
- [ ] T-052 Decide: how to compute the border change (T-042)
  1. add the MIT library `polygon-clipping`, vendored and pinned (exact, about 40 KB); 2. compare on a grid of cells (no library, approximate). Recommendation: 1.
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.

### Place and line types, interfaces

- [ ] T-026 Decide: amend `interfaces/I-8` / `I-4` for the place types dictionary (T-025 deviates in 4 points)
  1. optional `style.size` 4–14 (without it city, town and village look alike); 2. codes may contain `_` (`inscription_site` already exists); 3. `typeIcon` also accepts a draft `{ symbol, color, size }` (editor preview). Recommendation: yes to all three.
  4. custom symbols: `style.symbol = "custom"` with `style.path` (SVG path data) and `style.box`. Recommendation: yes.
  Also: line and area types (and the seed `border`, `route`, `territory`) are not built yet; separate item.
  Done when: you write `Approved: <date> yes` or the points you refuse.
  Contract: yes.
- [ ] T-002 Decide: Known violation 4 in `INTERFACES.md` (`drawShape`, `showMenu`, `map:menu` differ from the contract rows)
  Done when: you choose for each row: change the code to the contract, or change the contract to the code. Recommendation: change the contract to the code (the code works and is tested; 3 rows).
  Contract: yes.

### Campaigns

Nothing for campaigns is built until T-003 is answered.

- [ ] T-003 Describe the requirements of the campaigns feature
  Done when: a few lines of what a campaign is and what it must do. Until then nothing is built (`app/features/campaigns/`).
  Contract: no.
- [ ] T-001 Decide: map extension points for the campaigns feature (old proposal 002, `changes/archive/proposals/002-map-extension-points.md`)
  Done when: you write `Approved: <date> yes` or `no`. Yes means the builder adds the extension points to the map and the contract (I-5).
  Contract: yes.

### Project and CI

Settings and files no agent can change.

- [ ] T-054 Decide: run the terrain tool tests in CI (`tools/ci.sh` is protected)
  `tools/terrain/test_terrain.py` needs numpy and Pillow; without them `tests/js/build.test.js` prints "NOT RUN" and passes. Option 1: add `pip install numpy pillow` before the tests in `tools/ci.sh` (recommended). Option 2: leave it (the tests then run only on a developer machine).
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.
- [ ] T-004 GitHub settings no agent can change
  Done when: (1) Settings > Branches: protect `master`, require pull request and the check `ci`; (2) Settings > General: squash merge on, "Automatically delete head branches" on; (3) secret `GRAPH_PUSH_TOKEN` (fine-grained token, repository `ahm`, Contents: read and write) in Settings > Secrets and variables > Actions; (4) delete the old branches `ci-github`, `fix-github-ci-owner`, `shared/fix-github-ci-owner`, `shared/agent-efficiency`, and decide about `feature/routes`.
  Contract: no.

### Storage in SQL and notes in the forum

- [ ] T-108 Decide: keep the data in SQL and make a note a phpBB post
  Owner, in the chat, 2026-11-19: the data of the extension leaves the files and goes to the database. A note is a post in a topic of a forum "Map" (forums Places, Layers, Shapes). One topic per object; all versions of a border (a `series`, T-041) share one topic. The first post of a topic is a card the extension writes; it is not a note. The topic is made together with the object. Forum permissions decide who may write notes. GeoJSON stays as download and upload; export of notes to Markdown comes later. The history of every object and note is kept (T-116) and only an admin may delete for good.
  1. As above: own tables `ahm_objects`, `ahm_lists`, `ahm_note_meta`, `ahm_imports`, `ahm_revisions` (columns in T-114 and T-116) and notes as posts. 2. The same tables, but notes in an own table (no forum search, quotes, attachments or moderation for free). 3. Keep the files. Recommendation: 1.
  Measured on phpBB 3.3.19 with SQLite (PHP 8.3), a script run as admin: forums made from code; a topic with its card and a note took 16 ms and 4 ms; 50 such topics 0.4 s; editing the first post renames the topic (so the card is the first post); `core.delete_post_after` gives `is_soft` true or false; deleting the last post of a topic deletes the topic. Not measured: MySQL, the posting form over HTTP, attachments, notifications, search.
  Done when: you write `Approved: <date> 1`, `2` or `3`.
  Approved: 2026-12-21 1 (owner, in the chat: "yeh, yeh, approve it"; the recommendation).
  Contract: no.
- [ ] T-109 Decide: the type of the column `data`
  1. `MEDIUMTEXT` holding JSON text (recommended): the same on SQLite and MySQL, made by phpBB's schema tool, the text is kept as written. Measured on MySQL 8.0.46: JSON functions work on it, `JSON_SET` works, an index on a field inside can be added later (generated column), and one `ALTER ... MODIFY ... JSON` turns it into the native type. 2. Native `JSON` on MySQL and text on SQLite: the migration needs raw SQL per driver (phpBB's schema tool has no JSON type); MySQL checks the text and changes key order and spacing (the same 30 000 places read back as 14.7 MB from JSON against 10.8 MB from text, on two servers); the tests on SQLite would not see these differences.
  Done when: you write `Approved: <date> 1` or `2`.
  Approved: 2026-12-21 1 (owner, in the chat: "yeh, yeh, approve it"; the recommendation).
  Contract: no.
- [ ] T-110 Decide: the topic of a deleted object
  1. Close it and leave it in its forum. 2. Close it and move it to a hidden forum "Archive" (recommended: deleted places stay out of the forum lists and out of search, and away from a new place with the same name). 3. Delete it. Restoring (T-121) opens it and moves it back. Owner, in the chat: "maybe close".
  Done when: you write `Approved: <date> 1`, `2` or `3`.
  Approved: 2026-12-21 2 (owner, in the chat: "yeh, yeh, approve it"; the recommendation).
  Contract: no.
- [ ] T-111 Decide: the pictures of overlays
  1. They stay files in `store/ahm_map/overlays/` (recommended: served as plain files, up to 12 MB each, the rule "type from the first bytes" stays; back up the database and this folder). 2. They go into the database (one dump holds everything; every picture is served through PHP).
  Done when: you write `Approved: <date> 1` or `2`.
  Approved: 2026-12-21 1 (owner, in the chat: "yeh, yeh, approve it"; the recommendation).
  Contract: no.
- [ ] T-112 Decide: the first note typed in the "new place" dialog
  1. It stays a normal note with language, date and layers (post 2 of the topic; recommended). 2. It becomes the text of the card (it loses language, date and layers).
  Done when: you write `Approved: <date> 1` or `2`.
  Approved: 2026-12-21 1 (owner, in the chat: "yeh, yeh, approve it"; the recommendation).
  Contract: no.

### Map page on Solid

- [ ] T-135 Decide: the T-124 size gate (Routes JS + markup at least 35% smaller) cannot be met as built
  Branch `refactor/t-124-routes`, list, card and path finder moved: 49,727 B on `dev`, 55,197 B now; the limit is 32,323 B. The new files and the remaining markup are 28,917 B, so the 26,280 B left in `routes.js` would have to become 3,405 B. 1. drop the size gate and finish T-124 judged on behaviour and structure; 2. stop the Solid migration here. Recommendation: 2 if smaller code is the main reason for Solid, else 1.
  Approved: 2026-12-25 1 (owner, in the chat: "add it by yourself, I approve it"; drops the 35% size gate of T-124).
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.

- [ ] T-134 Decide: the old new-place dialog (`openDlg`, `#dlg`, `#dSave`, `lyDlgLayers`, `lyDlgChecked`), rest of T-122
  The app cannot reach it, but `browser.test.js` and `ui-layers.test.js` drive it. The sidebar new-place form has no note field, so the assertion "new place + note, note tagged with the layer" has nothing to move to, and approval C does not allow dropping it. 1. delete the dialog, move the tests to `newPlace`, drop the note-at-creation assertions; 2. keep the dialog until T-127 rewrites the place forms. Recommendation: 2 (no test is weakened, and T-127 decides the new form once).
  Done when: you write `Approved: <date> 1` or `2`.
  Approved: 2026-12-25 2 (owner, in the chat: "do it yourself").
  Agent B, 2026-12-31: T-127 is done and the dialog is still there; the new-place form of the sidebar has no note field. Ask again: 1. delete the dialog, move its tests to `newPlace`, drop the note-at-creation browser assertions (`tests/php/LayerTest.php` still covers a note at creation on the server); 2. keep it. Recommendation: 1 (no user can reach it).
  Contract: no.

Approvals for T-122 to T-132 (section 1 of `SIDEBAR_REFACTOR_PLAN.md`, attached to each session, not in the repository).

- [ ] A. View of the whole map page = Solid 2.0.6 + JSX + build step; daisyUI. Reverses the 2026-11-24 decision (static `<template>` + `kit`) and "no build step in development".
  State: Agreed in chat 2026-12-24. `Approved:` line still needed (`AGENTS.md` section 4 is protected).
  Approved: 2026-12-25 yes
- [ ] B. `tools/ci.sh` (protected) installs `app/` packages before building.
  State: Not asked yet.
  Approved: 2026-12-25 yes
- [ ] C. Tests may change how they seed data, which internal functions they call, and selectors for ids that Borders and Rivers share; the minimum script count in `build.test.js` (20 now) may drop; `map.test.js` reads tooltip text from a DOM node, not an HTML string. Other assertions do not change.
  State: Not asked yet.
  Approved: 2026-12-25 yes
- [ ] D. Agent may read `solid-js/CHEATSHEET.md` and `skills/`.
  State: Not asked yet.
  Approved: 2026-12-25 yes
- [ ] E. Protected files: `tools/domains.json` gets `app/js/main.jsx` (shared); `contract.test.js` drops `searchfield.js` from its two load lists.
  State: Not asked yet.
  Approved: 2026-12-25 yes

## Next (builder)

### 0. One component per concern (before other work)

Owner, in the chat, 2026-12-10. In this order, one pull request each.


### 1. Rivers and 3D

View and selection tools for rivers, and the 3D map. Rivers are shapes of geometry `river` (Rivers tab: own list, filters, types, a card with a width slider per river); areas (Lori, Syunik, Turkey ...) are shapes of geometry `area`. Nothing here changes saved data. T-055, T-056 and T-057 are done. T-058 comes next (it needs the selection of T-057). T-059 is answered.

- [ ] T-064 River size: the scope "Applies to" (all, selected, filtered) (follow-up of T-055)
  Done when: after T-057 and T-058 the choice exists; with "selected" only the selected ids get the multiplied width, the same for "filtered"; the width expression tests the river id (`["in", ["get","id"], ["literal", ids]]`) instead of `river: true`; the base-map waterways stay all-or-nothing.
  Contract: no.
- [ ] T-065 Select rivers: "Add to a layer" (an existing river layer) (follow-up of T-057)
  Done when: the Rivers tab can add the selected rivers to a layer; needs the shape members of layers of T-031 (`add_shapes` has no client code yet).
  Contract: no.
- [ ] T-058 River filters: keep only the interesting rivers
  What: filters in the Rivers tab, on top of the ones it already has (name, type, period): minimum and maximum length in km; has notes; has a source; belongs to a layer; is in the selection (T-057); starred. Result: the list shows only matching rivers, and the map either hides the others or shows them faded (a switch). A river can be starred (a personal mark, kept in the browser, not in the data; see T-059 c). Filters can be combined and reset with one button.
  Logic: a pure function `riverMatches(river, filter)` in core; the length of a line is computed from its geometry on the sphere (haversine) and cached. The map applies the same predicate to the river layers (`filter` or opacity). Stars are a list of ids in `localStorage`.
  Done when: tests per filter and a combination, the length function against a known distance, the list and the map follow the filter, the star survives a reload.
  Contract: yes (the filter result must reach the map; the builder writes the proposal first). Needs T-057 for the "in the selection" filter.
- [ ] T-059 Decide: three details of the river items (ANSWERED, kept here for T-055, T-057 and T-058)
  a. Bolder rivers (T-055): the rivers you added as objects (the Rivers tab) can be made bold for all, for the selected or for the filtered ones. The rivers drawn by the background map (OpenFreeMap) are different: they are just pictures, so they can only be thickened all together. 1. the slider changes only your own rivers; 2. the slider also thickens the background rivers (all of them, not only the selected ones). Recommendation: 2, so the slider also helps where you have not added a river yet.
  b. Rivers of an area (T-057): 1. every river that touches or crosses the area (with a switch "only fully inside"); 2. only rivers fully inside. ANSWERED: 1 (owner, in the chat, 2026-11-16).
  c. Stars (T-058): to keep only the interesting rivers the site must know which ones you find interesting, so a river can get a star. 1. the star is private: it is kept only in your browser on this computer, other people do not see it, and it is lost if you clear the browser data or use another device; no change in the data. 2. the star is saved in the site data like a river name, so everyone sees it and it stays on every device; it needs a new field and server rules. Recommendation: 1 for now; you can change to 2 later (the stars can be moved).
  Done when: you write `Approved: <date> a<1|2> c<1|2>` (b is answered).
  Approved: 2026-11-16 a2 b1 c1 (owner, in the chat).
  Contract: no.

- [ ] T-061 Terrain: void parts of GLO-30 squares that straddle Armenia or Azerbaijan, and the 30/90 seam (follow-up of T-060)
  Done when: after the first real `terrain.py check` the owner knows whether such squares have void parts; if yes, `geotiff_source.py` fills the void from the GLO-90 square (downloaded as well) and the border seam is judged in `preview`. Needs real files, so it waits for the owner's first run.
  Contract: no.
- [ ] T-062 Relief colour ramps for the larger area (follow-up of T-060)
  Done when: the default ramp `armenia` (350-4100 m, white top) and the fixed range suit 0 m (Gulf, Mesopotamia) to 5,600 m (Elbrus); with "Adapt colours to the view" on nothing breaks, with it off the Caucasus peaks are not all white. The owner chooses the ramp stops.
  Contract: no.

### 2. History and time

Owner, in the chat, 2026-11-15. The date model already exists (`core/dates.js`: exact, approximate, range; `date_from` / `date_to` on places, shapes and layers), so none of this needs old data to be changed. Order: T-040 -> T-041 -> T-043 -> T-046 -> T-042 (T-042 needs T-041 and the decision T-052). Decisions: T-049 to T-052.

- [ ] T-042 Border change between two dates: area gained and lost
  What: choose a border (a series from T-041) and two dates A and B. The map shows what was gained (green) and lost (red); a panel shows km2 and % of each. A note says that old borders are approximate.
  Logic: take the version valid at A and at B; gained = B minus A, lost = A minus B (polygon difference); area on the sphere (not on the flat map). For the difference use the MIT library `polygon-clipping`, vendored and pinned (exact result); the simpler option without a library is to compare the two polygons on a grid of cells (approximate to the cell size). Owner decides in T-052. Result is drawn as a temporary map layer, not saved.
  Done when: a test with two squares of known size gives the exact gained and lost area, the panel shows the numbers, the layer is removed when the panel is closed.
  Contract: maybe (a new `AHM.map` command in I-2); the builder says which in the item before the code.
  Needs: T-040, T-041, T-052.

- [ ] T-067 Certainty and sources, phase 2: competing claims
  What: the same object at two places or as two shapes according to two sources, each with its own sources. The sheet lists "Other claims"; a source toggle shows one author's version or all.
  Logic: the same link idea as `series` (T-041): a `claim_of` id; the builder checks if one mechanism fits both. Phase 1 (T-046) gave the dictionary `sources.json` and `certainty` / `sources` / `radius_m`; use them. Do this after the owner has seen phase 1.
  Done when: server rules and parity rows, the sheet lists other claims, the source toggle works on the map, tests.
  Contract: yes (I-1, I-9).
- [ ] T-068 Certainty and sources on borders, rivers and routes in the UI
  What: T-046 put the fields in the place and border forms and the Certainty and Source chips on the places list. The route card has no fields, and the borders, rivers and routes lists are not filtered (`shapesRun` already takes `certainty` and `sources`).
  Done when: the route form saves `certainty` and `sources`; the shape tabs have the same chips (or the Places filters are explained there); a test per list.
  Contract: no.

### 3. Analysis and sharing

Owner, in the chat, 2026-11-15. T-044 can start now (the relief code is merged); T-045 needs the terrain reader that T-044 moves into `app/js/map/terrain.js`.

- [ ] T-044 Height profile for routes, rivers and borders (the relief code is merged: `sampleAt` and the profile are in `app/js/map/map.js`)
  What: the action "Height profile" in the sheet of a route, river or border. It uses the object's own line, not clicked points. A route marks its stops on the chart; a river shows start, end, total fall and mean slope; a border uses its outline or a section between two clicks (the Rivers tab already has "a section between two clicks"). Hover on the chart shows distance and height and moves a point on the map.
  Logic: the relief code (branch `feat/relief-aws`) already samples 120 points along a line from the Terrarium tiles (`sampleAt`) and draws a chart. Make that a function of any line (`profileOf(coordinates)`), move the tile reader (`locate`, `tileOf`, `sampleAt`, `decodeAt`) into its own file `app/js/map/terrain.js` (T-045 needs it too), and add the command `AHM.map.profile(shapeId, { from, to })`.
  Done when: tests (stand-in with a mocked tile) show a route, a river and a border section give the expected length, min, max, ascent and descent, the route stops are marked, and the sidebar action calls the command.
  Contract: yes (I-2 command).
- [ ] T-045 Travel time and least-cost path from the terrain
  What: (a) from a place or click: the area reachable in 1, 2, 3 ... days (rounded bands); (b) the least-cost path between two places with its time; (c) the places inside the one-day area, and "places within one day of this route" (a route as the start). A route can show its computed time next to the time a source gives.
  Logic: a cost grid from the Terrarium tiles (cell 250 m to 1 km by the size of the area); slope from the 8 neighbours; speed by Tobler's hiking function v = 6 * exp(-3.5 * |tan(slope) + 0.05|) km/h; a mode multiplier (foot 1.0, loaded animals, cart or army: values in `config.js`, editable, hours of walking per day default 8). Dijkstra with a binary heap in a Web Worker (so the page does not freeze); for a route as the start all its cells are sources at cost 0. Bands from the existing marching squares (`contourLines`) smoothed like the contour lines of T-048. Needs `terrain.js` from T-044.
  Limits (go to docs/14): modern terrain only; no rivers, lakes, snow, seasons, roads or borders as obstacles; the result is an estimate, and the panel says so.
  Done when: tests on a small synthetic grid (flat = distance / speed, a ridge is avoided, a steeper way costs more), the worker answers, the sidebar shows bands, path, time and the list of places.
  Contract: yes (I-2 commands and events).
- [ ] T-047 Share and export (no image export)
  What: (a) a link that reopens the same view: position, zoom, base map and relief settings, active layers and filters, the slider date, the opened place or shape. A "Copy link" button. (b) Export to GeoJSON and KML of what is shown (the filtered result, one layer, or everything).
  Logic: (a) a versioned URL hash (`#v1/...`), written when something changes (debounced) and read at the start; unknown keys are ignored; nothing private is put in the link. (b) done in the browser (a download from a Blob), no server change. GeoJSON keeps the date objects of the date model. KML: names in the chosen language, description from the place notes, line and fill colours from the types; a `<TimeSpan>` only for years 0001 to 9999 (KML has no BCE years), other dates are written into the description.
  Done when: tests show the hash round trip (encode, decode, ignore unknown keys), the exported GeoJSON opens as valid GeoJSON with the same features, the KML has the expected elements and escapes text.
  Contract: no (the builder confirms; if a new `AHM` function is needed it says so first).

### 4. Data checks and server rules

Tests and checks of the data and the server rules (PHP, Node and `tests/fixtures/rules.json`).

- [ ] T-037 `tests/data/DataCheck.php`: check that the `type` of every shape in `shapes.geojson` is a line or area type of `types.json` (follow-up of T-036)
  Done when: a shape of an unknown or point type fails the data check with its own error code, and a test shows it.
  Contract: no.
- [ ] T-031 Shapes as layer members (audit of specs 011 and 014: `add_shapes` and `remove_shapes` are in `service/store.php`; there is no `layerAllowsShape`, no test, no row in `tests/fixtures/rules.json`, no "Shapes (n)" or "Choose shapes" in the layer detail)
  Done when: `layerAllowsShape(id)` exists in core with the Only/Hide meaning of places; tests (PHP, Node, `rules.json`) cover `add_shapes`, `remove_shapes`, an unknown id (400) and the removal of a deleted shape from all layers; the layer detail shows "Shapes (n)" and lets an editor add and remove shapes.
  Contract: no.
- [ ] T-032 Route rules in the parity table (follow-up of T-021: `stops`, `twoway` and `a route must be a line` have no row in `tests/fixtures/rules.json` and no PHP test)
  Done when: `rules.json` has a row for each of the three errors and one for a route that saves, and `php tests/php/run.php` and `node tests/js/run.js` pass.
  Contract: no.

### 5. Tests and code health

Audit follow-ups, test gaps and agent texts.

- [ ] T-029 Tests for the sidebar fixes and layout (audit of specs 007 and 012: the code exists, the tests the specs asked for do not; `tests/js/sidebar.test.js` has 4 tests, all about types)
  Done when: tests show a double click selects no text, no frame shows the previous place after a click, Save of the language and category forms is disabled until the input is valid and Rename opens at the bottom of the fold, the dock opens and closes without moving the list, and the point-menu actions run the old code.
  Contract: no.
- [ ] T-030 Tests for the map point menu (audit of spec 010: `showMenu`, `hideMenu`, `map:menu` exist in `app/js/map/map.js`; `tests/js/map.test.js` has no test of them)
  Done when: tests show the menu opens above the point and below when there is no room, a button emits `map:menu { id, lon, lat }` and closes it, Esc, a click elsewhere, a drag or zoom and another menu close it, and one menu at a time.
  Contract: no.
- [ ] T-033 Map: parts of spec 013 that are missing (audit): `hideShape(id | null)` and the line patterns `double` and `triple` (the code has solid, dashed, dotted, dashdot)
  Done when: each exists in `app/js/map/` with a test in `tests/js/map.test.js`, or the owner drops it.
  Contract: no.
- [ ] T-012 CSS and HTML tests (part 4 of `tests/README.md`)
  Done when: the tests listed in part 4 exist and pass; no application change.
  Contract: no.
- [ ] T-011 Make `graph/` cheaper to use: line ranges per definition
  Done when: `graph/<domain>.md` lists `name:line` for the definitions of each file, so an agent opens a part with offset and limit without a search; the size limits of `tests/js/graph.test.js` still hold or are changed with the reason. Measure before and after (bytes an agent reads for one change in `map.js`).
  Contract: no.
- [ ] T-028 Update the text that still tells agents to run `bun tools/build.js` before a PR (`AGENTS.md` section 4 and line 43, `.claude/agents/builder.md` step 4, `DOMAINS.md`): CI now rebuilds `app/dist/` (T-006)
  Done when: the texts say a PR need not commit `app/dist/` (a local build is still allowed); `tests/js/build.test.js` stays unchanged. Needs `Approved:` (protected: `AGENTS.md`, `.claude/`, `DOMAINS.md`).
  Contract: no.

### 6. Campaigns

Waits for T-003 and T-001.

- [ ] T-013 Controller sends `features: ['campaigns']` when the owner switches the feature on (needs T-003)
  Done when: a data test shows the list in the page data; the forum setting is documented in `docs/10-*.md`.
  Contract: yes (I-1).

### 7. SQL storage and notes in the forum

Waits for T-108 and T-109. One item = one pull request, in this order.

- [ ] T-113 Development server on phpBB and SQLite
  What: a script in `tools/dev/` installs phpBB 3.3.x on SQLite with `phpbbcli.php install`, puts the extension in `ext/ahm/map`, enables it and starts `php -S`, with the sample data. The architect ran these steps by hand on 3.3.19: the installer, `extension:enable ahm/map` and the guest requests of the map routes work.
  Done when: one command gives a running board with the map; the steps are in `docs/`; CI runs the PHP tests on it; `dev/save-handler.js` is still there (it goes in T-115).
  Contract: no.
- [ ] T-114 SQL store behind an interface
  What: the file reading and writing of `service/store.php` (66 of its 1534 lines touch files) moves behind an interface; the rules (`clean_*`, dates, languages) stay. The SQL version is made by phpBB migrations with portable types only (no ENUM, JSON type, virtual columns or driver SQL). `ahm_objects`: `id`, `kind` (place, shape, layer), `lon`, `lat` (places only), `type`, `topic_id`, `import_id`, `version`, `created_at`, `updated_at`, `data`. `ahm_lists`: `list`, `item_key`, `pos`, `version`, `updated_at`, `data` (one row per entry of languages, categories, types with their SVG `style.path`, overlays and sources). `ahm_imports`: `id`, `file_name`, `user_id`, `at`, `places`, `shapes`. `label` is not stored (it is derived). `data` is the rest of the entry as JSON text. A save with an old `version` is refused. Seed from `data/` at install.
  Done when: all PHP tests pass on SQLite; a round-trip test (files, tables, files) is equal for the sample and for 3000 generated places with random coordinates; the download and the upload of GeoJSON give the same `places.geojson` and `shapes.geojson`; `docs/05-data-model.md` and `docs/06-http-interface.md` are updated.
  Contract: no (the answers of the HTTP interface do not change).
- [ ] T-115 Remove the Node development server
  Needs: T-113, T-114.
  Done when: `dev/save-handler.js` and its parity tests are gone; `tests/fixtures/rules.json` is read by the PHP tests only; `AGENTS.md` ("a validation rule lives in three places") and `tools/ci.sh` are updated (both are protected: this item needs an `Approved:` line).
  Approved: 2026-12-21 owner, in the chat: "yeh, yeh, approve it" (covers the protected files `AGENTS.md` and `tools/ci.sh`).
  Contract: no.
- [ ] T-116 History of changes
  What: table `ahm_revisions`: `id`, `entity_kind` (place, shape, layer, list, note), `entity_id` (a UUID, a list key or a `post_id`), `rev_no`, `action` (create, edit, delete, restore, import), `user_id`, `at`, `summary`, `label`, `import_id`, `snapshot`; unique on (`entity_kind`, `entity_id`, `rev_no`). A snapshot is the whole state after the change, as gzip JSON. It is written in the same transaction as the change. Deleting an object removes its row and keeps the last state as a `delete` revision. A note's snapshot holds the title, the text, the meta and the list of attachments (id, name, size, no file). The author is the poster; contributors are the `DISTINCT user_id` of the `edit` revisions. Nothing is shown to users yet.
  Done when: tests show a revision for every save and delete of objects and list entries; a deleted object can be rebuilt from its last revision.
  Contract: no.
- [ ] T-117 Forum "Map" and the card
  What: a migration makes a category with the forums Places, Layers, Shapes. One class (`PostGateway`) holds every call of phpBB's posting functions (make a topic with its first post, reply, edit, close, move, delete), so that only it depends on them. Making an object makes its topic with the card; a series shares the topic of its first version. The card text is made from the object: all names with languages and periods, dates, type, coordinates, height, certainty and sources; it is edit-locked (`post_edit_locked`) and rewritten when the object changes. The topic title is the object's `label`. A GeoJSON upload makes the topics in a background task; objects without `topic_id` work meanwhile.
  Done when: tests with a fake gateway and on SQLite show a topic and a card for a new place, shape and layer; renaming a place changes the topic title and the card; the card has no row in `ahm_note_meta`.
  Contract: no.
- [ ] T-118 Notes as posts: reading
  What: `ahm_note_meta`: `post_id`, `data` (`lang`, `date`, `layers`, `shape` only for a version of a series). The owner of a note is the topic of its post (no owner field). The notes of an object are the posts of its topic after the card; the server sends each post as HTML made by phpBB (BBCode, smilies, attachments) with its meta, in pages. A post without meta shows with the language "not set". The seed imports the files of `notes/` and `layer-notes/` as posts.
  Done when: the sidebar shows the notes of a place, a layer and a border from posts; the client Markdown render of notes is removed; `docs/` are updated.
  Contract: yes (the notes answers of `docs/06-http-interface.md`).
- [ ] T-119 Notes as posts: writing and the gate
  Needs: T-118.
  What: "Add note" and "Edit" open phpBB's own posting form (`posting.php`) with our fields (language, date, layers) added by events: `core.posting_modify_template_vars`, `core.posting_modify_submission_errors` (checks them with the same functions as `store.php`), `core.posting_modify_submit_post_after` (saves `ahm_note_meta`). Attachments are phpBB's own (`f_attach`, `u_attach`). `core.modify_posting_auth` refuses posting in the forums "Map" unless it comes from that entry. The permission that lets a user make a place, shape or layer (the forum permission of its forum is the condition) and the separate one for dictionaries are written in `docs/07-*`.
  Done when: a test posts through the form with a bad language and a bad date and gets the same errors as `store.php`; a plain reply in a topic is refused; a post with an attachment shows its file; the permission table is in `docs/07-*`.
  Contract: yes.
- [ ] T-120 Sources of a note
  Needs: T-118, T-119 (T-046 gave the dictionary `sources.json`).
  What: the note meta gets `sources: [{"source": "<id>", "locator": "p. 45"}]`; the form has a field for it; the server sends the sources expanded; the sidebar shows a block "Sources" with links only for `http` and `https` and `rel="noopener noreferrer nofollow"`; the sources are part of a note's snapshot (T-116).
  Done when: tests for an unknown id, a locator over the limit and a `javascript:` URL; the block shows in the sidebar.
  Contract: yes.
- [ ] T-121 Deleting and restoring
  Needs: T-110, T-116, T-117.
  What: deleting an object closes its topic and moves it as T-110 says, and takes the object out of the `members` of layers (a revision on each layer); restoring undoes it from the last revision. "Delete for good" is for admins only (moderators get no `m_delete` in the forums "Map") and removes the object, its revisions, its topic, posts, `ahm_note_meta` and note revisions. `core.delete_post_after` with `is_soft = false` removes the `ahm_note_meta` and the revisions of that note; a soft delete keeps them. A nightly task removes what the events missed (meta and revisions whose post is gone, a `topic_id` whose topic is gone) and stops without deleting when phpBB's tables cannot be read.
  Done when: tests for soft and hard delete of a note, for deleting the last note (the topic stays), for delete and restore of an object, for delete for good, and for the nightly task including the "cannot read" stop.
  Contract: no.

### 8. Map page on Solid

Sections named below are in `SIDEBAR_REFACTOR_PLAN.md`. Order: T-122, T-123, T-124 (gate), T-131; then in parallel Agent 1: T-125, Agent 2: T-127, Agent 3: T-126, T-128, T-132; then T-129, T-130. Each item is done only when the rows of section 6.2 for its files are applied.

- [ ] T-122 (Agent 1) Delete the dead code.
  Done when: Tests green.
  State: 2026-12-25 listeners and templates deleted; the old dialog waits for T-134.
  Contract: no.
- [ ] T-136 (Agent 1) Trial: one state machine, data kinds and a rule table for the Routes and Borders tabs.
  Done when: `docs/15-list-tab-machine.md`, "Done when" and "Gate". T-131 and T-125 wait for its result.
  Contract: no.
- [ ] T-131 (Agent 1) Seams, see 8.2.
  Done when: 8.2 done; CI green. **No parallel work before this is merged.**
  Contract: no.
- [ ] T-125 (Agent 1) Borders and Rivers.
  Done when: `shapes.js`, `rivers.js` deleted; no `sh.park`.
  Contract: no.
- [ ] T-127 (Agent 2) Explore list, place card, place forms.
  Done when: `places.js`, `actions.js`, `placeform.js` deleted.
  Contract: no.
- [ ] T-126 (Agent 3) Layers.
  Done when: `layers.js` deleted.
  Note: bridge.js also publishes lyDlgLayers and lyDlgChecked while actions.js exists (T-134).
  Contract: no.
- [ ] T-128 (Agent 3) Maps fold in `map/view/`, into the existing `#more-maps`. Before T-132: `overlays.js` binds these elements at load.
  Done when: No control binding left in `map.js` / `overlays.js`.
  Contract: no.
- [ ] T-132 (Agent 3) More tab; it receives the Maps fold as a prop.
  Done when: `admin.js` deleted.
  Contract: no.
- [ ] T-129 (Agent 1) Footer, time bar, shell, shared dialogs. Start when T-125, T-127, T-132 are merged.
  Done when: No old sidebar script left except `period.js`; `searchfield.js` deleted.
  Contract: no.
  Approved: 2026-12-25 E (tests/js/contract.test.js, tools/domains.json, including removal of deleted files)
- [ ] T-130 (Agent 1) Tooltips without HTML strings; `index.html` cut to head, `#map`, mount point, scripts; remove bridges with no caller. Update `tools/context.json` (its `ahm:region` markers disappear).
  Done when: No sidebar markup in `index.html`; docs updated.
  Contract: no.
- [ ] T-133 (Agent 1) Release: branch `feat/solid-map` from `dev`, PR into `master`.
  Done when: CI green; merged into `master`.
  Approved: 2026-12-25 release of T-122 to T-132, protected files included
  Contract: no.

## Done

- [x] T-143 A real double click on a closed row of Borders and of Rivers opens it and moves the map (2026-12-28).
  Verify: node tests/js/run.js ui-borders ui-rivers.
- [x] T-141 "Find path from here" focuses the destination also when the path finder was folded (2026-12-28).
  Verify: node tests/js/run.js ui-routes.
- [x] T-140 The `ui-explore` menu check needs no anchor rule; the dead `#rtLyBtn` rule is deleted (2026-12-28).
  Verify: node tests/js/run.js ui-explore.

- [x] T-139 A real double click on a closed route row opens it and moves the map (2026-12-27).
  Verify: node tests/js/run.js ui-routes.

- [x] T-137 Decide: T-136 step 4 (Borders) is blocked
  Rivers runs on the same list, card, drawing and form code of `shapes.js` as Borders. Moving Borders alone adds a second path, which docs/15 forbids, and only 76 lines can be deleted, so the gate fails. 1. stop the trial and leave the branch unmerged; 2. widen the trial to Borders and Rivers together, so the shared code of `shapes.js` can be deleted. Recommendation: 1 (Routes + shared grew, so there is no evidence yet that 2 would pass).
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.
  State: the owner answered 2 in the chat (2026-12-26).
  Approved: 2026-12-27 2 (the owner asked in the chat to do T-137 and T-138)
- [x] T-138 Decide: the source-reading tests of `ui-borders` and `ui-rivers` block T-136 step 4
  They require code in `shapes.js` and templates in `index.html` that the move deletes (list in docs/15). 1. allow replacing those source checks with the same checks on `tabs/borders/`, `tabs/rivers/` and the JSX files; browser assertions stay unchanged. 2. stop the trial. Recommendation: 2, because 1502 lines of Borders and Rivers code would have to fit in 805.
  Done when: you write `Approved: <date> 1` or `2`.
  Contract: no.
  State: 2026-12-26 the owner wrote "do real job!" in the chat; taken as option 1. No `Approved:` line written.
  State: 2026-12-26 the owner chose in the chat to finish T-136 for its structure and accept that the code grows (13516 lines against 12131).
  Approved: 2026-12-27 1 (the owner asked in the chat to do T-137 and T-138)
- [x] T-124 pilot: Routes tab on Solid (`EntityTab`, route kind, commands, bridge), `routes.js` deleted (2026-12-25)
  Verify: node tests/js/run.js; php tests/php/run.php. Size gate dropped (T-135, option 1).
- [x] T-123 build: Solid 2 build step, `app/dist/ui.js`, architecture test (2026-12-25)
  Verify: node tests/js/run.js; php tests/php/run.php.
  Approved: 2026-12-25 A, B, E (AGENTS.md, tools/ci.sh, tools/domains.json)
- [x] T-107 feat(notes): one inline note form and one note list for places, layers, borders, routes and rivers, with shared UI fixes and T-094 from v2 (2026-12-21, #73)
  Stored note data, HTTP answers and `service/store.php` unchanged. Accepted gaps: no server delete for place notes (error toast), delete is an inline question bar, new note opens inline.
  Approved: 2026-12-21 owner, in the chat: "approve it" and "I want you to merge it" (covers the protected files touched: `tools/domains.json` (first approved in the chat on 2026-12-18), `.github/CODEOWNERS`, `AGENTS.md`, `tests/js/contract.test.js`).
- [x] T-094 fix: panel reopens at its width, rail keeps its logo, tabs keep their open cards, one confirm bar, base map tiles keep their size (2026-12-11)
  My pinned-bar code overwrote --side-w, the width variable of the layout: after a collapse the panel reopened at 60 px (now --pin-w); the 280 px minimum of the header pushed the logo out of the rail (now only while open); Borders and Rivers each keep their open card; dialogs.confirm is a bar pinned at the bottom of the panel, the same as Delete this river (the modal dialog is gone); the base map tiles wrap instead of shrinking. Verify: node tests/js/run.js.
- [x] T-093 fix: one dropdown for every select, one form bar, open cards stay open, confirm as a popup, narrow panels (2026-12-11)
  Every select is the grey dropdown (Layers category, certainty, languages, relief...), Add to a layer uses it too; language menu labels fixed at the source (no per-tab helper); the form bar stays inside the form and is the one pinned bar in every tab; Explore keeps its open card when you change tab; Routes and Layers cards unfold in the list like Borders; the third tool of the place card is gone; no hand on open cards; the confirm popup no longer hides the page behind a grey layer; the date menu fits a narrow panel; tabs and header do not overlap in a narrow panel. Verify: node tests/js/run.js.
- [x] T-092 fix: one item hover, one layers menu, straight accent line, names without Period where none exists, shared look rows in More (2026-12-11)
  Every list item (Explore, Borders, Rivers, Routes, Layers) has the same hover; one Add to a layer menu (own item class, grey dot for a layer without colour); the accent line is a straight bar again (a clipped stripe, no overflow hidden) and the form bar is fixed to the panel; layers, types and categories have no Period row on names; Collapse all is a text link; the More style editor and overlay rows reuse the Look rows and the colour circle; Find a path and More cards use the item header; More add buttons use the dashed button. Verify: node tests/js/run.js.
- [x] T-091 fix: Save | Cancel always at the bottom, no timeline in Layers, menus never cut, room between chips (2026-12-11)
  The form bar is pinned to the bottom of the panel (absolute against .pane) in every tab; the timeline is hidden in Layers and while a form is open; the accent line is an inset shadow so menus are not clipped by cards; a dropdown opens upward when it would be cut (kit.js fitMenu); gaps between wrapped chips and under chips. A browser test covers bar position, timeline and gaps. Verify: node tests/js/run.js.
- [x] T-089 refactor: one search field (the Explore box) in every tab (2026-12-11)
  Routes, Layers (two), Rivers and the Borders OSM search use searchField(): magnifier, input, clear button; ids, handlers and the required state are kept. A test fails if a search input is written by hand. Verify: node tests/js/run.js.
- [x] T-088 refactor: one edit view (the Borders one) for places, routes, layers and borders (2026-12-11)
  Routes and Layers edit an existing item inside a card with the list-row header and a blue Edit title (t-editcard); Explore keeps its card but with the same header and title; all edit titles share one style; name-row remove buttons are one colour. Verify: node tests/js/run.js.
- [x] T-087 One pencil, one trash, one icon button, one accent line (2026-12-11)
  Every pencil and trash is the Routes pencil / Explore trash in an Explore icon button (Borders edit-shape uses the Routes path icon); open cards use the straight Explore accent line; Routes list reset no longer strips the padding of the shared menus. Cross-tab test now includes the Routes form. Verify: node tests/js/run.js.
- [x] T-086 Old classes deleted (2026-12-11)
  Checked the source for the old Add note, Add to a layer, bar, eye and date classes: none are left (only unused icon symbols).
- [x] T-085 refactor: one names editor look and one Add another name button in every form (2026-12-11)
  The names editor and its pills are one block in shell.css (Explore, Borders, Routes, Rivers, Layers, dialogs); Routes, More and Layers use the same Add another name / Add a description button; the cross-tab test now compares them. Verify: node tests/js/run.js.
- [x] T-084 refactor: one layers section (the Explore one) in Explore, Routes, Borders and Rivers (2026-12-11)
  fields.layerSection: title, chips with x, Not in any layer, dashed Add to a layer. Routes, Borders and Rivers can now also take an item out of a layer. Verify: node tests/js/run.js.
- [x] T-083 refactor: one visibility control (the Layers one) in Layers, Borders, Rivers and Routes (2026-12-11)
  fields.tri replaces the Layers radio group and the bd-eye / rt-eye checkboxes; Borders, Rivers and Routes offer Show | Hide (no Only: there is nothing for it to mean there). Verify: node tests/js/run.js.
- [x] T-082 refactor: one pinned bar for Save | Cancel and Add buttons in every tab (2026-12-11)
  One .ahm-pin (shell.css) replaces bd-pin, ly-pin, rt-pin, rv-pin and the three .ahm-bar rules; dialogs use it flat; Borders no longer moves buttons out of the form bar. Cross-tab test compares the bottom button. Verify: node tests/js/run.js.
- [x] T-081 refactor: one look for the date format menu and the +N picker in every tab (2026-12-11)
  The three copies of the menu CSS (Explore, Borders, Layers) are one block in shell.css; a browser test compares the date block, its menu and inputs across the place, border and layer forms. Verify: node tests/js/run.js.
- [x] T-080 Same component, same look (2026-12-10)
  Found by the owner from screenshots: "Add to a layer" was solid in Borders and Rivers; four different "Add note" buttons; the date block in a name period was restyled. Now one each. A test guards it. Verify: node tests/js/run.js.
- [x] T-077 Note display: reuse the Explore one (2026-12-10)
  One note component (fields.note) with the Explore look in Explore, Layers, Borders, Routes and Rivers; each tab keeps its own note tools. Verify: node tests/js/run.js.
- [x] T-076 Colour and look editor: reuse the Routes one (2026-12-10)
  One swatch row and one Look block (fields.swatches, fields.look), the Routes look, in Routes, Borders, Rivers, Layers and the More style editor; extra fields kept. Verify: node tests/js/run.js.
- [x] T-075 "Add to layer": reuse the Routes button (2026-12-10)
  One "Add to a layer" button (fields.addToLayer, the Routes look) in Explore, Borders, Rivers and Routes; layer chips unchanged. Verify: node tests/js/run.js.
- [x] T-079 Boundaries: shared pieces are in the shared domain (2026-12-10)
  kit, fields, dialogs, components and typeicons are shared (tools/domains.json); the More sheet (mrSheet) moved to dialogs.js. Owner approved in chat.
- [x] T-078 One note form (2026-12-10)
  Both note openers and savers share noteFill and noteRead; no redesign. Verify: node tests/js/run.js.
- [x] T-074 Type filter chips: reuse the Explore ones (2026-12-10)
  One chip (exChip) for Explore, Borders and Routes. Verify: node tests/js/run.js.
- [x] T-073 One helper for opening and closing menus (2026-12-10)
  The three outside-click/Escape closers are one (closeMenus in kit.js). Kept <details> dropdowns instead of rewriting to popover: less change. Verify: node tests/js/run.js.
- [x] T-072 One date block, with the look of the Explore PERIOD filter (2026-12-10)
  Filters and note dialogs now use fields.date; datefield.js and the per-tab date CSS are deleted; one look from the Explore PERIOD filter. Verify: node tests/js/run.js.
- [x] T-071 Delete dead sidebar code (2026-12-10)
  Removed functions with no caller, the unused ui* helpers of components.js, the second offline/online toast listeners, and their tests. Verify: node tests/js/run.js.
- [x] T-070 Green baseline: fix the 7 failing JS tests (2026-12-10)
  All 7 failures were stale tests of removed markup; no app code changed. Also fixed lint errors that only CI showed (eslint). Files: tests/js/{browser,ui-layers,sidebar,search}.test.js. Verify: node tests/js/run.js.
- [x] T-069 One asset builder for extensions and styles (2026-11-18, branch `feat/asset-builder`; owner, in the chat). `tools/assets/build.js`: one copyable file + `assets.config.json` (bundles, ordered file lists); terser (no top-level renaming) and lightningcss when installed, else Bun; `--check` for CI; CSS `url()` rewritten, `@import` refused. `tools/build.js` of this repository is NOT changed (the map bundle is unchanged, byte for byte equal to the new tool with Bun).
- [x] T-043 Names over time (2026-11-17, PR #41, branch `feat/names-over-time`). Approved: 2026-11-16 owner, in the chat: "start to build 040, 041, 043, 046 and 042" (covers `interfaces/I-1`, `I-3`, `tests/js/contract.test.js`). Optional `date_from` / `date_to` on names of places and borders, core `nameAt`, forms and \"also called\" rows. Not seen in a browser.
- [x] T-046 Certainty and sources per object, phase 1 (2026-11-17, PR #38, branch `feat/certainty-sources`). Approved: 2026-11-16 owner, in the chat: "start to build 040, 041, 043, 046 and 042" (covers `interfaces/I-1`, `I-2`, `I-3`, `I-9`, `tests/js/contract.test.js`). `sources.json` dictionary, `certainty` / `sources` on places and borders, `radius_m` on places with a circle on the map, forms, sheets, filters for the places list. Phase 2 is T-065; the rest of the UI is T-066. Not seen in a browser.
- [x] T-057 Select rivers by a rectangle and by area names (2026-11-17, PR #39, branch `feat/river-select`). Approved: 2026-11-17 owner, in the chat: "Also do t-057 and push on seperate branch" (covers `interfaces/I-2-sidebar-map.md` and `tests/js/contract.test.js`). Contract I-2 1.11: `highlightRivers(ids)`, `selectBox(on)`, events `box:select { bbox }` and `box:cancel`. Approved: 2026-11-17 owner, in the chat: "I wanted to select all known and unknown rivers ... cannot select also those rivers which weren't added to map manually" (covers I-2 1.12: `baseRivers()`, `b:<name>` ids in `highlightRivers`). The selection also takes the named rivers, canals and streams of the base map, but only those loaded in the view (`querySourceFeatures`), grouped by name; unnamed ones and ditches are left out; "Show only these" cannot hide base-map rivers. The selection lives in the sidebar, not in `AHM.state` (no new state key: only the sidebar reads it, and the map gets the ids). Not built: "Make bolder" (scope of T-055, now T-064) and "Add to a layer" (T-065, needs T-031). Not seen in a browser; the rectangle uses the mouse only (no touch).
- [x] T-056 3D map: tilt, rotation and 3D terrain (2026-11-17, PR #37, branch `feat/t-056-3d-tilt`). Tilt 0 to 85, rotation 0 to 359, Flat, Tilt 60, North up, 3D terrain with a height slider; saved in the browser. Not seen on a real map.
- [x] T-063 A new version of a ROUTE in one go, like T-041 + the simplification for borders and rivers (2026-11-17, PR #35, branch `feat/route-versions`; owner, in the chat). "New version…" on the route card opens the path for editing, Next asks the dates (names, type, direction, look taken over), Save adds the second version of the series, the first stays and may end the day before; the card lists all versions.
- [x] T-041 Versions of one border, route or river in time (2026-11-16, PR #35, branch `feat/shape-versions`, stacked on `feat/time-slider`). Approved: 2026-11-16 owner, in the chat: "start to build 040, 041, 043, 046 and 042, all in it's PR" (covers `interfaces/I-9`). Property `series`, 3 server rules, rows in `rules.json`; the sheet lists other versions and adds one. Not done: the \"Add version\" button on the routes card (new item T-063). Not seen in a browser.
- [x] T-055 Bolder rivers: slider "River size" 0.5x to 4x for all rivers (2026-11-17, PR #37, branch `feat/river-size`). More > Maps & base map > Rivers; river shapes get `river: true` and every width layer multiplies it; base-map waterways get one extra layer `ahm-waterway-boost` above 1x (fixed colour `#4f8fd6`, hidden on satellite); saved in `localStorage` key `ahm-river-size`. The scope (selected, filtered) is T-064. Not seen in a browser.
- [x] T-040 Time slider: the map at one moment, with play (2026-11-16, branch `feat/time-slider`). Approved: 2026-11-16 owner, in the chat: "start to build 040, 041, 043, 046 and 042, all in it's PR" (covers `interfaces/I-2`, `I-3`, `I-6` and `tests/js/contract.test.js`). `AHM.state` key `time`, core `visibleAt`/`timeLook`, bar in `sidebar/timebar.js`, `faded` property for the map. Undated objects: option 3 of T-049 assumed. Not seen in a browser.
- [x] T-060 Map area enlarged to Mesopotamia + Anatolia edge + Caucasus, relief tool and guide made correct for it (2026-11-15, branch `feat/bbox-mesopotamia-caucasus`; owner, in the chat). `bbox` [32, 29, 51, 44]; 285 squares, 15,812 tiles at zoom 0-11; only HTTP 404 means "no tile"; `check` shows void shares and 30/90 borders; `preview --at`; at most 64 open files; docs/10 numbers and the Armenia/Azerbaijan 90 m caveat.
- [x] T-058 Relief fixes (bounds, visible credit, flat bands) and a GLO-90-only option for the terrain tool (2026-11-16, branch `feat/relief-fixes-glo90`; owner, in the chat). (A1) `bounds` only when `terrain.bounds` is set; docs/10 and the tool printout tell the owner to set it for own tiles. (A2, withdrawn by the owner: `adapt` stays true by default; nothing changed there) (C) new option `color.blend` (default true = smooth blend; false = flat colour bands with sharp edges), checkbox "Smooth colour transitions", saved with the other relief settings. (A3) the terrain credit is plain text under the base-map list while relief is on. (B) `terrain.py --dataset auto|glo30|glo90`, credit per dataset (GLO-30, GLO-90, both), config block printed by `build` and `pack`, docs/10 "Which dataset" with the size table (synthetic, unmeasured).
- [x] T-048 Relief polish: rounder contour lines, "Smooth colours" checkbox, controls back in the sidebar (2026-11-15, branch `feat/relief-aws`; owner, in the chat).
- [x] T-039 Relief colours by height, controls and height readout (2026-11-15, branch `feat/relief-aws`; owner, in the chat: "elevation styles, customize, see meters and colour difference"). MapLibre 4.7.1 -> 5.24.1 (needed for `color-relief`, since 5.6.0). `basemap.terrain.color` (ramps in metres), controls under the base-map list, legend, height readout from the Terrarium tile. Colours adapt to the view (`color.adapt`, checkbox "Adapt colours to the view"). Relief panel on the map, ramp editor, contour lines, height profile, saved settings (owner, in the chat). Not verified: the real map (no browser here), the MapLibre 5 upgrade against the other map code, AWS CORS.
- [x] T-053 Relief (hillshade) base-map entry from self-hosted Copernicus GLO-30 terrain tiles (2026-11-15, branch `feat/relief-layer`). `basemap.terrain`, "Map + relief", `tools/terrain/`, docs/10 guide. Real GeoTIFF reading, AWS names, Apache, Cloudflare, real tile sizes and the look on a real map are unverified.
- [x] T-036 Line and area types in the types dictionary (2026-11-14, branch `feat/line-area-types`). Decision of T-034 (owner, in the chat: "build it"): dictionary types, not fixed lists. Server rules in `store.php` and `save-handler.js`, registry in `core/shapes.js`, editor in More → Types.
- [x] T-025 Place types dictionary: admins add markers such as iron mine, cedar forest, sword artefact (2026-11-14, PR #10, branch `feat/place-types-dictionary`). The 4 owner decisions about `interfaces/I-8` and `I-4` are the open item T-026.
- [x] T-034 Owner decision on line and area types: dictionary types (2026-11-14).
- [x] T-035 Split `sidebar/ui.js` into five files, no change of behaviour (2026-11-14, branch `refactor/sidebar-ui`)
  Owner, in the chat: "Сделай рефакторинг sidebar/ui.js в отдельной PR"; scope chosen: 4–5 files. No protected file changed (`app/js/sidebar/` is one folder entry in `tools/domains.json`).
- [x] T-024 Harden the `app/dist` check (2026-11-14, branch `chore/records-ci-audit`)
  Approved: 2026-11-14 owner, in the chat. `build.js --check` also fails when a bundle differs in size from the manifest; the name test finds declarations (`hasDeclaration`); tests show each failure.
- [x] T-022 Block commits that skip CI (2026-11-14, same branch)
  Approved: 2026-11-14 owner, in the chat. `tools/ci-check-pr.js` refuses a commit with a skip marker that changes more than documents; critic rule A8. Not done: branch protection (T-004).
- [x] T-021 Log and document the Routes tab (2026-11-14, same branch). Entries in `changes/{sidebar,core,map,data}.md`; `docs/02`, `05`, `06` name the Routes tab and the shape format. The sidebar part has no test (the `rt*` functions need the page DOM); the entry says so.
- [x] T-010 Audit the old task specs 006 to 014 against the code (2026-11-14, same branch). Result: `changes/shared.md`, "T-010 audit"; the open parts are T-029 to T-034.
- [x] T-006 CI rebuilds `app/dist/` like `graph/` (2026-11-14, branch `chore/ci-dist`)
  Approved: 2026-11-14 owner, in the chat: yes. In a PR the job `ci` runs `bun tools/build.js` (Bun 1.4.4) only when `node tools/build.js --check` finds `app/dist/` stale, and commits `graph/` and `app/dist/` together.
- [x] T-027 Notes for borders and routes (2026-11-14, branch `feat/shape-notes`)
  Owner, in the chat: "let's add notes for routes and boards" (borders). No protected file changed. Notes are layer notes whose owner id is a shape id.
- [x] T-023 The page controller serves the bundle only when its files exist (2026-11-12, PR from branch `fix/dist-guard`)
  From the review of PR #8 (`critic`); no protected file changed.
- [x] T-005 Minify the JS and CSS with Bun (2026-11-12, PR from branch `feat/minify-bun`)
  Approved: 2026-11-12 owner, in the chat: "let's now just minify js and css only with bun. Do it and create PR" (covers `AGENTS.md`, `.claude/agents/builder.md`, `tools/domains.json`, both CODEOWNERS). Vite, webpack and HTML minify were left out on purpose.
- [x] T-020 Fix red CI on `master` after the `feature/routes` merge (2026-11-12, PR from branch `fix/master-ci`)
  Approved: 2026-11-12 owner, in the chat: "review master branch and fix red CI". Covers the protected files touched: `tools/domains.json` (owner of `tests/js/routes.test.js`: core), `interfaces/I-2-sidebar-map.md` and `tests/js/contract.test.js` (`showFound` added to the contract, because the Routes tab already used it). If you want `showFound` out of the contract, say so and it becomes an item.
- [x] T-000 Workflow: one `builder` and one `critic`, one `TODO.md`, no proposals (2026-11-12, PR from branch `chore/builder-critic`)
  Approved: 2026-11-12 owner, in the chat: one major agent, one critic/gatekeeper, only todos, no proposals.
