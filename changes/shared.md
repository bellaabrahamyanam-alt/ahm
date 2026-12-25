# Change log of the shared domain

Owner-only domain: the integrator (the owner, or an agent he names) writes here.

One entry per change, newest last: date, what, why, files, how to verify, open follow-ups. Only the shared domain appends here (DOMAINS.md, rule 7). The history before 2026-11-06 is in the legacy `AGENT_CHANGES.md` (entries #1-#26), which is now read-only.

---

> Older entries (#1 to #22) are in `changes/archive/shared-001-022.md`; the history before the domain logs is `changes/archive/AGENT_CHANGES.md`. Open them only when you need them.

## 2026-12-25 T-136: spec of the list tab machine (branch docs/t-136-list-machine)
- What: `docs/15-list-tab-machine.md` and the TODO item; T-131 and T-125 wait.
- Why: the owner asked for less code through a state machine, data and rules.
- Files: `docs/15-list-tab-machine.md`, `TODO.md`.
- Verify: read; docs only.
- Follow-ups: T-136.

## 2026-12-25 T-123: Solid build, app/dist/ui.js (branch feat/solid-build)
- What: Solid 2.0.6 build step; `dist/ui.js` mounts one hidden element; architecture test for the new view folders; `?v=` on `ui.js`.
- Why: T-123, plan section 3.
- Files: `tools/{build.js,ci.sh,domains.json}`, `AGENTS.md`, `app/{package.json,bun.lock,index.html,js/main.jsx,dist/}`, `tests/js/{browser.test.js,lib/devserver.js}`, `docs/{04,09}`.
- Verify: `cd app && bun install && cd .. && bun tools/build.js`, `node tests/js/run.js`, `php tests/php/run.php`.
- Follow-ups: T-124.

## 2026-11-23 Shared foundation fixes after a browser check
- Fixed: daisyUI owns the class `.stack` (panel layout collapsed to 20 px): renamed `.pane`; `.label`, `.tabs`, `.badge` reset. Footer is the last item of the panel and hidden while a form is open. Date format popup (s47), name Period row Set / Edit / Done (s28), list row, note, form frame, confirm, toast, offline toast. Browser tests added.
- Files: `app/js/sidebar/` (components, datefield, placeform, period, layout, ui), `app/css/sidebar.css`, `app/index.html`, `tests/js/`.

## 2026-11-23 Shared foundation F2-F6 (branch feat/shared-foundation-tasks)
- What: Period/Moment footer in `#foot` (replaces the map time bar), `uiHistogram`, language pills and name cards, type pills, style editor, state blocks, chips, add button, accordion.
- Why: `docs/design-migration/`, `tasks/foundation.md`.
- Files: `app/js/sidebar/` (components, period, timebar, placeform, ui), `app/css/sidebar.css`, `app/index.html`, `app/dist/`.
- Verify: `node tests/js/run.js`; open the app: footer on every tab, drag the handles, time-travel button, name rows with pills.
- Follow-ups: "Known gaps" in `docs/design-migration/02-shared-components.md`. Not seen in a browser.

## 2026-11-08 — #23 UI roadmap: proposal 010 and tasks 006-014
**What:** the owner's 21 requests (screenshots, 2026-11-08) are grouped into 9 tasks in 5 waves: `tasks/006` to `tasks/014`. `proposals/010-ui-contract.md` (Status: pending) holds the interface changes: icons (I-7), one types dictionary for points, lines and areas (I-8), shapes with layer membership (I-9), map commands and events for shapes and a point menu (I-2), the UI rules. `tasks/README.md` lists them. Documents only; nothing is built.
**Why:** points 15, 16, 19, 20, 21 need new interfaces, and only the owner can approve them. The other points are fixes inside one domain.
**Verify:** CI of this merge request (only the job `domain`). Read the proposal.
**Follow-ups:** the owner writes `Status: approved` in the proposal (or asks for changes); then task 005, 006, 009 (architect), and the waves: 007 and 008 first, then 010 and 011, then 012 and 013, then 014.

## 2026-11-08 — #24 Task 005: contract I-6 closed
**What:** tasks 002-004 are merged, so `INTERFACES.md` no longer lists Known violation 1 (`lyState`); the item is replaced by a one-line note and the numbers of the other items stay. The obsolete remark in I-3 ("one exception is still open") is removed. `tests/js/contract.test.js` now requires the map to handle exactly `sidebar:resized` and `state:selected` (the owner approved this tightening on 2026-11-08); the key list and the API names of I-6 were already checked there (#15). `DOMAINS.md` names I-6 among the contract tests.
**Why:** closes the state roll-out (`tasks/005-contract-i6.md`).
**Verify:** `node tests/js/run.js` (CI job `tests`).
**Follow-ups:** task 009 (contract v1.5) edits the same file and starts after this one.

## 2026-11-08 — #25 Task 006: the sidebar domain gets a test file
**What:** `tests/js/sidebar.test.js` (comments-only placeholder) is registered for the sidebar domain in `tools/domains.json`, `.gitlab/CODEOWNERS` and `context/sidebar.md` (same text as the generators make), and named in the test-ownership line of `DOMAINS.md`. The branch names the sidebar domain because the placeholder is a sidebar file (same method as proposal 009). The existence test is not relaxed.
**Why:** proposal 010 A (approved 2026-11-08, `tasks/006-sidebar-test-file.md`): `sidebar-tdd` needs a test file of its own for tasks 007, 012 and 014.
**Verify:** `node tests/js/run.js` (CI job `tests`: `domains.test.js`, `context.test.js`).
**Follow-ups:** `sidebar-tdd: task 007`. This is the rebase of !14 onto the master that contains !13 (branch renamed because a branch cannot be deleted with the available tools).

## 2026-11-08 — #26 Task 009: contract v1.5 (I-7 icons, I-8 types, I-9 shapes) and design rules
**What:** `INTERFACES.md` version 1.5: new I-7 (`AHM.icons`), I-8 (types dictionary), I-9 (shapes) and the **[1.5]** additions to I-1 (endpoints `types`, `shapes`, `typeSave`, `typeDelete`, `shapeSave`; flag `canTypeAdmin`; `add_shapes` and `remove_shapes`; files `types.json`, `shapes.geojson`), I-2 (commands `setTypes`, `getSymbols`, `setShapes`, `hideShape`, `highlightShape`, `drawShape`, `showMenu`, `hideMenu`; events `shape:click`, `map:menu`; `shapes` in `map:click`), I-3 (`loadTypes`, `typeLabel`, `loadShapes`, `layerAllowsShape`) and I-4, as in proposal 010. `app/js/icons.js`: `AHM.icons.svg(name, size = 16)` with the 13 fixed names (Phosphor 2.1.1 regular, MIT, licence line in the header; `panel-right` is `panel-left` mirrored; `route-from` is the navigation arrow and `route-to` the checkered flag, the owner may swap a glyph); an unknown name gives `''` (a detail the proposal left open). `app/index.html` loads it after `ahm.js` and before the sidebar and map scripts. `tests/js/icons.test.js`: names, markup, size, inert output, licence header, load order. `tests/js/contract.test.js`: the new endpoint names, map commands, map events and core names are accepted but not required (like entry #22), and the sidebar and the map may use `AHM.icons`. `DESIGN.md`: the seven rules and the numbers for the map look (numbers beyond the owner's are marked start values). `tools/domains.json` and `.gitlab/CODEOWNERS`: owner lines for `DESIGN.md`, `app/js/icons.js`, `tests/js/icons.test.js`. `tools/context.json`, `context/sidebar.md`, `context/map.md`: the sidebar and the map agents read `DESIGN.md` at the start (same text as the generator makes, written by hand). `DOMAINS.md`: shared row, contract tests, test ownership.
**Why:** `tasks/009-ui-contract.md`: tasks 010 to 014 need the names, the icons and the rules before they start.
**Verify:** CI of this merge request (`contract.test.js`, `icons.test.js`, `domains.test.js`, `context.test.js`, `lint.test.js`). Not run locally: the chat has no git.
**Follow-ups:** (1) **Name clash to settle before task 011:** core is to get `typeLabel(type, lang)` (I-3), but `app/js/sidebar/ui.js` already declares a top-level `const typeLabel = (t) => ...` (used in `layers.js`, `placeform.js`) and `tests/js/lib/ctx.js` (`UI_STANDINS`) has a stand-in of the same name; two top-level declarations of one name break the page and the lint test. Proposed: task 007 renames the sidebar function to `typeName`; shared adds `typeName` to `UI_STANDINS` and removes the `typeLabel` stand-in when task 011 lands. Owner decides. (2) The contract tests are tightened after tasks 010, 011 and 013 are merged (owner decides). (3) Tasks 010-014 use `AHM.icons` and `DESIGN.md`.

## 2026-11-10 — #27 Task 015: code graph tool (proposal 011, step 1)
**What:** `tools/make-graph.js` writes `graph/INDEX.md` and `graph/<domain>.md`: one line per JavaScript and PHP file (what it defines, its `AHM.*` calls, the events it emits and listens to, who uses it), flags for files over 600 lines and for names defined twice in the browser scripts, the top-level names used across domains, and a where-to-look list. `tests/js/graph.test.js` tests the parsing, the flags, the size limits (INDEX.md 6 KB, each domain file 8 KB), the stable text and that `graph/` is up to date. `tools/domains.json` and `.gitlab/CODEOWNERS`: owner lines for `graph/` and the test. `.gitlab-ci.yml`: job `graph` (stage `check`) runs the tool and keeps `graph/` as an artifact for a week; `graph/**/*` is added to the list that starts job `tests`. `graph/` is committed from that artifact (the chat has no git).
**Why:** `tasks/015-graph-tool.md`, proposal 011: agents and the architect find files without browsing.
**Verify:** CI of this merge request: job `graph` (artifact), job `tests` (`graph.test.js`, `domains.test.js`). One deviation from the task text: the cross-domain list shows pairs of domains with counts and example names, because the tool cannot read the Known violations of `INTERFACES.md`; `boundaries.test.js` still enforces the contract.
**Follow-ups:** task 016 (roles, replaces `context/`), task 017 (specs folder).

## 2026-11-10 — #28 CI tests per domain
**What:** `.gitlab-ci.yml`: the job `tests` is replaced by seven jobs, `tests:sidebar`, `tests:map`, `tests:core`, `tests:state`, `tests:campaigns`, `tests:data`, `tests:shared`, all under the same path rules as before (list moved to the hidden `.test-rules`, also used by `graph`). `tests/js/run.js`: new option `--domain=<name>` runs only the JS test files that domain owns in `tools/domains.json` (found with `ownerOf` of `tools/check-domain.js`); an unknown domain exits with 2. `tests:data` also runs `php tests/php/run.php` and `php tests/data/run.php` (the data domain owns them); only `tests:data` installs PHP and only `tests:shared` installs ESLint and Playwright, because only `lint.test.js` and `browser.test.js` (shared) need them. `tests/js/ci.test.js`: new test that every domain has a job running `--domain=<name>` and every `tests/js/*.test.js` has an owner. `DOMAINS.md`, `tests/README.md`, `tools/prompts/_common.md`: job names.
**Why:** the owner asked for tests per domain in CI: a red job names the domain to fix, the domains run in parallel, and the PHP, ESLint and Chromium installs are done only where needed.
**Verify:** CI of this merge request: all seven `tests:*` jobs and `domain`, `graph`. Not run locally: the chat has no git. Locally: `node tests/js/run.js --domain=core` and `node tests/js/run.js` (all files, unchanged).
**Follow-ups:** (1) Each job pays its own start-up time, so compute minutes per pipeline rise a little; the installs are small except Chromium (only `tests:shared`). (2) Every job still runs on any code change, because one domain can break another's tests (core is used by sidebar and map); running a domain's job only when its own paths change is possible, at the price of finding cross-domain breaks only on `master`. Owner decides. (3) If the stale-graph test fails here, take `graph/` from the job `graph` and commit it. (4) The setting "Pipelines must succeed" covers every job; the old job name `tests` no longer exists.

## 2026-11-11 — #29 Master is green again: the tests follow the code of 2026-11-09
**What:** the last green test run was a1940f3b (2026-11-08). The commits of 2026-11-09 (details dock, borders, map markers) mostly skipped CI and the tests did not follow, so every job except `tests:state` and `tests:campaigns` was red. Only tests, owner lines and the contract text changed, no application code. `tests/js/lib/ctx.js`: stand-in `dockSync` (ui.js), `icons.js` loaded after `ahm.js` in every page, `performance` in the sandbox. `tests/js/map.test.js` (map's file, changed here on the owner's order): stand-ins `shapesInit`, `shapeLineAt`, `shapesAt`, `shapeDrawing` for shapes.js, and `performance.now()` that follows the fake clock (it starts at 100000, because map.js treats `lastDblAt = 0` as long ago). `tests/js/contract.test.js` and `INTERFACES.md`: the endpoint `shapeDelete`, the commands `previewShape`, `showPreview`, `isDrawing` and the events `draw:finish`, `draw:cancel`, `map:menu-close` exist in the code and are now accepted like the other [1.5] names; Known violation 4 lists three signatures that differ from the code (`drawShape`, `showMenu`, the payload of `map:menu`). `tests/js/lint.test.js`: `performance`, `ResizeObserver`, `cancelAnimationFrame` are browser globals. `tools/domains.json`, `.gitlab/CODEOWNERS`: `app/css/shapes.css` belongs to sidebar. `tests/js/browser.test.js`: four tabs, and the language form opens with `+ Add language`.
**Why:** the owner ordered: make `master` green so the work can continue.
**Verify:** CI of this merge request: all seven `tests:*` jobs, `domain`, `graph`. Not run locally: no access to the repository from the chat.
**Follow-ups:** (1) **Owner:** `INTERFACES.md` is yours; this entry changes it (new names, Known violation 4). Decide for each row of violation 4 whether the code or the contract changes. (2) Do not use the skip-CI marker on code commits: it is how the tests went stale.

## 2026-11-11 — #30 CI: one job in one stage; CI commits `graph/`
**What:** `.gitlab-ci.yml`: the stages `check` and `test` and the jobs `domain`, `graph`, `tests:sidebar`, `tests:map`, `tests:core`, `tests:state`, `tests:campaigns`, `tests:data`, `tests:shared` are replaced by ONE job `ci` that runs `tools/ci.sh` (new, shared). The script: (1) merge request: `tools/ci-check-pr.js`; a change of documents only stops here (same path list as the old `.test-rules`, now in the script; on `master` the diff of the last commit is used). (2) `graph/`: in a merge request it runs `node tools/make-graph.js`, and when `graph/` changed it commits it to the source branch (`chore: update graph/ (generated by CI)`), pushes with the project access token `GRAPH_PUSH_TOKEN` and stops, because the pipeline of the new commit runs the tests; on `master` it runs `make-graph.js --check`. Without the token and with a stale `graph/` it fails with a message. (3) PHP, data and all JS tests in one run (`node tests/js/run.js`, no `--domain`), every failing part reported. `tools/check-domain.js`: `graph/<name>.md` files pass the domain check on any branch (CI writes them). `tests/js/ci.test.js`: the per-domain job test is replaced by a test of the one job and a test of the graph exemption. `DOMAINS.md` (Git workflow, owner setup 5), `tests/README.md`, `tools/prompts/_common.md`: text.
**Why:** the owner: the many small jobs cost too much CI (each one starts a container, clones and installs), and `graph/` was never committed. It exists only as a job artifact: `graph/` is not in `master`, and the old job `graph` could not change that.
**Verify:** CI of this merge request. Not run: the chat cannot run git or the tests. Not checked: that `GRAPH_PUSH_TOKEN` exists (owner setup 5), that a push by the token starts the pipeline of the new commit, `tools/ci.sh` itself (never run), and that `context/` stays current after the `DOMAINS.md` change.
**Follow-ups:** (1) **Owner:** create `GRAPH_PUSH_TOKEN`, otherwise the first run fails on purpose. (2) Two merge requests merged one after the other can leave `graph/` stale on `master` (each graph was built without the other's files); `master` then fails on `--check` and the next merge request rebuilds it. A merge method with fast-forward or a required rebase avoids it. (3) The job name no longer says which domain is red; the log lists every failing test file. (4) Optional: cache the npm and Playwright installs.

## 2026-11-11 — #31 Leaner agent starter: AGENTS.md slimmed, CLAUDE.md, split documents, GitHub workflow
**What:** (1) New `CLAUDE.md` (3 lines) that sends Claude Code to `AGENTS.md`. (2) `AGENTS.md` cut from 11 KB to 8 KB: a "Start here" first, the old chat rules (diff file, full archive) moved unchanged to `docs/legacy-chat-workflow.md`; the facts that must not be "fixed" are kept word for word. (3) `README.md` (61 KB) is now an index; its 14 sections are `docs/NN-*.md`, text unchanged. (4) `INTERFACES.md` is an index plus "Known violations"; each interface is a file `interfaces/I-N-*.md`, text unchanged. `tools/context.json` lists the interface files each domain provides or uses. (5) `tools/make-context.js`: starters have "Read first" (common documents, interface files, `graph/<domain>.md`, records) and the code to open when the task needs it (with offset and limit); new `--cost` prints the bytes. (6) `changes/shared.md` keeps the last 8 entries; older ones are in `changes/archive/shared-001-022.md`; `AGENT_CHANGES.md` moved to `changes/archive/`. `.claude/settings.json` denies reading the archive, `app/bun.lock`, `tests/fixtures/dates-vectors.json` and `node_modules`. (7) The agent rules follow the move to GitHub: `tools/prompts/_common.md`, `project-instructions.md`, `gatekeeper.md`, `architect.md`, the domain notes and `DOMAINS.md` "Git workflow" now use pull requests, `gh` and the REST API instead of the GitLab tools; `.github/pull_request_template.md` added; `.github/CODEOWNERS` made by `check-domain.js --codeowners-github` (handle: `owners.github` in `tools/domains.json`).
**Why:** an agent had to read about 81 KB (about 20k tokens) of documents and code before it started the map task; the rules also told it to use tools of a repository that is no longer used.
**Files:** the files above, `tools/domains.json` (owners for `CLAUDE.md`, `docs/`, `interfaces/`, `changes/archive/`), `tests/js/context.test.js`, `domains.test.js`, `ci.test.js`.
**Verify:** `node tests/js/run.js`, `node tools/make-context.js --cost` (map: 28 KB read first, before: 81 KB with all listed files).
**Follow-ups:** owner setup on GitHub (branch protection, check `ci`, secret `GRAPH_PUSH_TOKEN`: `DOMAINS.md`, "Git workflow"). Delete the old remote branches `ci-github` and `fix-github-ci-owner`.

## 2026-11-12 — #32 One builder, one critic, one TODO.md
**What:** the 14 domain agents, architect and gatekeeper are replaced by `builder` (spec as criteria, tests first, prototype, code, docs, pull request) and `critic` (verifies independently and merges, or reports to the owner; no Edit or Write tool). `TODO.md` is the only list of work (Needs you / Next / Done); task specs, proposals, requests and per-domain to-do lists moved to `changes/archive/`. `AGENTS.md`, `DOMAINS.md`, the PR template and `tools/prompts/project-instructions.md` rewritten; `tools/prompts/_common.md` and the domain prompts removed; `--architect` package removed from `tools/make-context.js`. `tools/ci-check-pr.js`: branches `<type>/<task>`; files listed in `protected` (`tools/domains.json`: agent rules, contracts, CI, ownership) change only when the PR description has `Owner-approved: T-NNN`; `.github/workflows/ci.yml` passes `PR_BODY`. Domains stay as areas of code (CODEOWNERS, `context/`, `graph/`), no longer a branch restriction.
**Why:** the owner asked for one major agent and one critic, and todos instead of proposals.
**Files:** the files above; tests `ci`, `context`, `domains` adapted.
**Verify:** `node tests/js/run.js`, `php tests/php/run.php`, `php tests/data/run.php`, `node tools/make-context.js --check`, `node tools/make-graph.js --check`.
**Follow-ups:** `TODO.md` T-004 (GitHub settings), T-010 to T-013. The first pull request of this workflow carries the approval line of T-000 itself, so the critic's check "approval already on master" cannot pass for it: the owner merges it.

## 2026-11-12 — #33 Red CI on master after the feature/routes merge
**What:** `master` was red since the merge of `feature/routes` (runs 43177939304 and 43178342449). Causes: (1) `graph/` was not regenerated; (2) `tests/js/routes.test.js` had no owner (now core, `tools/domains.json`); (3) the sidebar test page did not load `core/routes.js` and `sidebar/routes.js` (`tests/js/layers.test.js`, `UI_SCRIPTS`), so 9 `sidebar publishes` tests failed with `rtRenderList is not defined`; (4) the browser test expected four tabs, the Routes tab made five (`tests/js/browser.test.js`); (5) the sidebar calls `AHM.map.showFound`, which was not in the contract: added to `interfaces/I-2-sidebar-map.md` as 1.6 and to `NEW_MAP_COMMANDS` in `tests/js/contract.test.js`. CODEOWNERS and `context/` regenerated.
**Why:** the routes branch came in through a merge outside the pull-request flow, with nine `[skip ci]` commits, so nothing checked it.
**Files:** the files above, `TODO.md` (T-020 done, T-021 and T-022 new).
**Verify:** `node tests/js/run.js` (155 passed), `php tests/php/run.php` (93), `php tests/data/run.php` (39), `node tools/make-graph.js --check`, `node tools/make-context.js --check`.
**Follow-ups:** T-021 (the routes work has no change-log entry), T-022 (`[skip ci]`), T-004 (branch protection).

## 2026-11-12 — #34 T-005: minified production bundle (JS and CSS) with Bun
**What:** `tools/build.js` (run with Bun) concatenates the scripts and styles listed in the new `<!-- ahm:js -->` / `<!-- ahm:css -->` blocks of `app/index.html` and minifies them (whitespace and syntax only, no renaming) into `app/dist/app.min.js`, `app/dist/app.min.css` and `app/dist/manifest.json` (sha256 of the sources). `app/dist/` is committed. `app/js/features.js` finds `app/features/` from `dist/` as well as from `js/`. `tests/js/build.test.js` (new) and one test in `tests/js/features.test.js`. `tools/make-graph.js` skips `app/dist/`. `tools/domains.json` owns `app/dist/` and `tests/js/build.test.js` (shared); both CODEOWNERS files regenerated. `app/package.json` scripts `build` and `build:check`; `app/prettierignore`. Rules updated: `AGENTS.md` section 4 and 5, `.claude/agents/builder.md`; docs 03, 04, 08, 09.
**Why:** owner: "minify JS and CSS with bun". Gzipped JS 76,794 → 52,653 bytes (-31%), CSS 8,744 → 5,519 (-37%), 39 local requests → 13 (measured in Chromium, map CDN unreachable). Vite and webpack need ES modules (rewrite of 24 scripts); names are not renamed because the scripts share one global scope (bun's default minify renamed `esc` and others).
**Files:** the ones above. Owner-approved: T-005 (protected files `AGENTS.md`, `.claude/agents/builder.md`, `tools/domains.json`, `.gitlab/CODEOWNERS`, `.github/CODEOWNERS`).
**Verify:** `node tests/js/run.js 2>&1 | tail -15` (build tests), `node tools/build.js --check`, `bun tools/build.js` leaves `git status` clean. Page loaded in Chromium from sources and from `app/dist/`: same console errors (map CDN unreachable), same computed style of all 216 elements except `background: none` expanded by the minifier to `background-position:0 0` (0% 0% = 0px 0px, no visible change).
**Follow-ups:** every PR that changes `app/js` or `app/css` must rebuild `app/dist/`, and two open PRs conflict on it: T-006 (CI rebuilds it like `graph/`). Not verified: real load time on the forum, the map canvas (CDN unreachable here).

## 2026-11-14 — T-006: CI rebuilds `app/dist/`

**What:** `tools/ci.sh`, pull request branch: when `node tools/build.js --check` says `app/dist/` is stale, the job installs Bun 1.4.4 (`npm install -g bun@1.4.4`, the version of `app/bun.lock`) and runs `bun tools/build.js`; `graph/` and `app/dist/` are then committed together (`chore: update graph/ and app/dist/ (generated by CI)`) with `GRAPH_PUSH_TOKEN`, and the job stops; the run of the new commit runs the tests. Without the token and with either stale, it fails with a message. On `master` nothing changes (`make-graph.js --check`; the `build` test still fails on a stale `app/dist/`). `tests/js/ci.test.js` also expects `tools/build.js`, `bun@` and `app/dist` in `tools/ci.sh`.
**Why:** a PR need not commit `app/dist/`, and two open PRs no longer conflict on it (follow-up of T-005).
**Files:** `tools/ci.sh`, `tests/js/ci.test.js`. Owner-approved: T-006 (protected file `tools/ci.sh`; `.github/workflows/ci.yml` needed no change).
**Verify:** `node tests/js/run.js 2>&1 | tail -15`; locally: append a line to a file of `app/js`, `node tools/build.js --check` exits 1, `bun tools/build.js` changes `app/dist/`. Not run: the CI commit itself (needs a PR that changes `app/js` and the secret `GRAPH_PUSH_TOKEN`).
**Follow-ups:** T-028 (agent texts still say to build before a PR). `docs/` has no section on the build or CI, so none changed.

## 2026-11-14 — T-024, T-022, T-021, T-010 in one PR (owner: "all give my approve")

**What:**
- **T-024** `tools/build.js`: `stale(dist)` is also true when `app.min.js` or `app.min.css` is missing or differs in size from the manifest; new `hasDeclaration(code, name)` (a name counts only after `function|class|const|let|var`, or as a later declarator `,name=` of a merged declaration; a call, a property or an assignment does not). `tests/js/build.test.js`: the name test uses it; two new tests show each failure.
- **T-022** `tools/ci-check-pr.js`: a commit of the branch with `[skip ci]`, `[ci skip]`, `[no ci]`, `[skip actions]`, `[actions skip]` or `skip-checks: true` may change documents only (the `CODE` paths of `tools/ci.sh` are code); `.claude/agents/critic.md` rule A8 says the same, because a PR whose newest commit skips CI never runs the check. `tests/js/ci.test.js`: 2 tests, one in a real git repository. Not done: branch protection (T-004).
- **T-021** change-log entries in `changes/{sidebar,core,map,data}.md`; `docs/02`, `docs/05` (`shapes.geojson`), `docs/06` (`shape-save`, `shape-delete`, `data/shapes`).
- **T-010** the audit below.
**Why:** the critic found these gaps (nine `[skip ci]` commits, a hand-editable bundle, the routes work without records).
**Files:** `tools/build.js`, `tools/ci-check-pr.js`, `.claude/agents/critic.md`, `tests/js/build.test.js`, `tests/js/ci.test.js`, `changes/*.md`, `docs/02`, `docs/05`, `docs/06`, `TODO.md`. Owner-approved: T-022 (protected: `tools/ci-check-pr.js`, `.claude/agents/critic.md`).
**Verify:** `node tests/js/run.js 2>&1 | tail -15`; `node tools/build.js --check`.

**T-010 audit** (done = code and test; partly = code without the test the spec asked for, or only a part of the code; open = no code). Checked by reading the code and grepping; the app was not run.

| Spec | Result | Evidence |
|---|---|---|
| 006 sidebar test file | done | `tests/js/sidebar.test.js`; listed in `tools/domains.json`, `.gitlab/CODEOWNERS`, `.github/CODEOWNERS` |
| 007 sidebar fixes | partly | code: `catSave` disabled until valid, "Rename category" editor (`sidebar/layers.js`), second click of a double click skipped (`sidebar/ui.js:334`); no test for hover, selection, flicker, forms (`sidebar.test.js` has 4 tests, all about types) → T-029 |
| 008 map marker UX | done | `tests/js/map.test.js`: selected look, clusters (`CLUSTER_RADIUS`, `CLUSTER_MAX_ZOOM` in `map/map.js`), hover, tooltip, double click. Selected symbol is 1.25x (`SEL_SCALE`), the spec said about 30% |
| 009 UI contract v1.5 | done | `INTERFACES.md` 1.5 with I-7 to I-9, `app/js/icons.js` (Phosphor), `DESIGN.md`, `tests/js/icons.test.js`; `contract.test.js` already lists the new core names |
| 010 map point menu | partly | `showMenu`, `hideMenu`, `map:menu` in `map/map.js`; `map.test.js` only lists the command names → T-030 |
| 011 types and shapes storage | partly | `data/types.json` (13 point types only, no `border`, `route`, `territory`), `data/shapes.geojson`, `shape-save`, `loadTypes`, `loadShapes`, `typeLabel`, `add_shapes`/`remove_shapes` in `store.php`; no `layerAllowsShape`, no test or `rules.json` row for shape members → T-031, T-034 |
| 012 sidebar layout | partly | dock (`ui.js` `dockSync`), `+ Add layer` button, collapse handle (`panel-left`/`panel-right`), `showMenu` with `route-from`/`route-to`, `place:dblclick`; no tests → T-029 |
| 013 map types and shapes | partly | `setTypes`, `getSymbols`, `setShapes`, `highlightShape`, `drawShape`, `shape:click`, `map:click.shapes` exist; no `hideShape`, no `double`/`triple` pattern; 2 shape tests in `map.test.js` → T-033 |
| 014 sidebar types and shapes UI | partly | types editor (`ui.js` `typeSave`, `typeDelete`), Borders and Routes tabs instead of a "Places \| Shapes" switch; no "Shapes (n)" or "Choose shapes" in the layer detail → T-031, T-034 |

**Follow-ups:** T-029 to T-034, T-028.

## 2026-11-15 — T-037: terrain tile builder (`tools/terrain/`) and the relief guide

- **What:** Python tool (`terrain.py`: squares, download, check, build, preview, pack), pure core `core.py` (tile maths, bilinear sampling with 2x2 to 4x4 supersampling, Terrarium, averaging pyramid built depth first and post-order so a tile on disk means its subtree is on disk = resumable, lossless WebP, `NOTICE.txt`, `.htaccess`, zip/tar, hillshade preview), `geotiff_source.py` (rasterio; the only untested part). Tests `tools/terrain/test_terrain.py`, run from `tests/js/build.test.js` when numpy and Pillow exist (otherwise a loud "NOT RUN"). Docs: `docs/10` "Relief layer (optional)", 02, 03, 04, 08, 12, 14.
- **Why python:** WebP writing needs Pillow; Node has no WebP encoder without a new dependency. The repo already has Python (`dev/build_notes_index.py`).
- **Memory:** one tile at a time plus the recursion path (a few MB) and rasterio's block cache; the 0.86 gigapixel mosaic is never loaded.
- **How to verify:** `python3 -I -m unittest discover -s tools/terrain`.
- **Known limits:** beyond the bbox edge the lower zoom tiles are flat 0 (a child outside the area is not built); raising `--maxzoom` needs a new `--version`; the real GeoTIFF part, file names, Apache and Cloudflare are unverified (docs/10).
- **Follow-ups:** T-038.

## 2026-11-15 — T-060: map area enlarged, terrain tool and guide made correct for it

- **What:** `bbox` in `app/js/config.js` is now `[32, 29, 51, 44]` (Mesopotamia from the Persian Gulf to the Caucasus, Ankara to Baku; was `[37, 37, 49, 42.5]`). Terrain tool: (1) `fetch_square` takes only an HTTP 404 on GLO-30 and GLO-90 as "no tile" (sea, 0 m) and writes `NO_TILE_<square>.txt`; 403, 5xx, URL errors, timeouts and resets raise `DownloadStop` (the old code treated every HTTP error as missing and stopped on others only by accident); (2) `build` refuses squares never downloaded (`need_downloaded`); (3) `squares` prints per square the address, the dataset tried first and, for Armenia/Azerbaijan (`core.NO_GLO30_BOXES`, approximate), the expected GLO-90 fallback, plus a summary on stderr; (4) `check` reports void share and zero share per square, totals, and the GLO-30/GLO-90 borders with a `preview --at LON LAT` command; (5) `preview --at`; (6) `GeoTiffMosaic` keeps at most 64 files open (macOS default limit is 256, there are 285 squares) and uses `core.dem_status`. Guide docs/10: area, counts, estimates, file-limit warning, the 90 m caveat for Armenia and Azerbaijan; docs 02, 04, 08, 12, 14.
- **Why:** owner request (chat). The new area has many sea squares and the owner's core area has no GLO-30: a silent "missing = 0 m" would have flattened mountains.
- **Numbers (recomputed with `core.tile_count`):** 285 squares (was 72); tiles zoom 0-10 / 0-11 / 0-12 = 4,040 / 15,812 / 62,250 (was 1,023 / 3,921 / 15,375). South 30 would give 266 squares and cut Kuwait; south 28 gives 304.
- **Memory:** nothing is proportional to the 68,400 x 54,000 px mosaic: `Mosaic` holds only ints; `read()` allocates the window of one tile (about 1 MB at zoom 11); `build` holds one tile per zoom level on the recursion path; open files are capped.
- **Files:** `app/js/config.js`, `app/dist/`, `tools/terrain/{core,terrain,geotiff_source}.py`, `tools/terrain/test_terrain.py`, `tools/terrain/test_area.py` (new, 17 tests), `docs/`, `TODO.md`.
- **How to verify:** `python3 -I -m unittest discover -s tools/terrain`; `node tests/js/run.js`. By hand (real data): `terrain.py squares`, `download`, `check` (void shares, borders), `preview --at`.
- **Not verified:** real GeoTIFF reading, real S3 answers for a missing key (404 or 403), that GLO-30 for Armenia/Azerbaijan is really absent and not void-filled, sizes, time, memory, the seam, the map canvas.
- **Follow-ups:** T-061 (void parts, seam), T-062 (colour ramps).

## 2026-11-16 — terrain tool: `--dataset auto|glo30|glo90` (T-058)

- **What:** `tools/terrain/terrain.py squares|download|check|build` take `--dataset` (default `auto` = GLO-30 first, GLO-90 per square, as before; `glo90` only the 90 m bucket; `glo30` only GLO-30). `core.DATASETS`, `ATTRIBUTION_30`, `ATTRIBUTION_90`, `attribution_for(used)` (a mixed build names both products), `Mosaic.datasets()`; `NOTICE.txt` and the printed credit follow the data really used. `build` and `pack` print the `basemap.terrain` block to paste (tiles, maxzoom, bounds, attribution). `download` prints how many squares came from which dataset. Ported from the open PR #22 (not in this base), kept equal in meaning: HTTP 404 only = no tile (marker `NO_TILE_<square>.txt`, here with the datasets asked inside, empty = both), `DownloadStop` for everything else, `need_downloaded` before `check`/`build`, `core.dem_status`, the Armenia/Azerbaijan boxes (`NO_GLO30_BOXES`, worded as a prediction). NOT ported: seam list, `preview --at`, void sampling, open-file limit, `test_area.py`.
- **Why:** the owner asked for GLO-90 with zoom 12 and its size; GLO-90 is one uniform product and about 9 times less data.
- **Wording of the GLO-90 credit:** from the Copernicus Data Space page and the ESA licence PDF through a summarising fetch tool, not raw text (the PDF may write "WorldDEM(TM)-90"). The 90 m file names are from memory, unverified. Nothing was run against AWS.
- **Files:** `tools/terrain/{core,terrain,geotiff_source,test_terrain}.py`, `app/js/config.js` (credit variants in the comment), `docs/10`.
- **How to verify:** `python3 -I -m unittest discover -s tools/terrain -p "test_*.py"`.
- **Follow-ups:** the first real `download` shows which squares GLO-30 has for Armenia/Azerbaijan. Conflicts with PR #22 in `terrain.py`, `core.py`, `geotiff_source.py`, `test_terrain.py`, docs/10: the later one is rebased.

## 2026-11-18 — T-069: one asset builder for extensions and styles

- **What:** new `tools/assets/` (`build.js`, `README.md`, `package.json`, `example.config.json`). One dependency-free file that joins the listed JS and CSS in the listed order and minifies them with terser (`toplevel: false`: global names stay) and lightningcss (no targets), or with Bun when those are not installed, or only joins with `--engine none`. `--check` compares a hash of the sources with `<name>.manifest.json`. Relative CSS `url()` is rewritten to the output folder; `@import` is refused; a forced `--engine terser` without the packages stops with `npm i terser lightningcss`.
- **Why:** owner has other phpBB extensions and a style with many CSS and some JS files, forum pages, not the map: the same few bundles are wanted for all of them. The file is meant to be copied into each project.
- **Not changed:** `tools/build.js` and `app/dist` of this repository. With the Bun engine the new tool gives byte-identical `app.min.js` / `app.min.css` (checked). Moving the map bundle to terser is a separate decision: it changes `app/dist`.
- **Files:** `tools/assets/*`, `tests/js/build.test.js` (5 tests added, engine `none`, no minifier needed).
- **How to verify:** `node tests/js/run.js "assets:"`. NOT verified: terser and lightningcss output (the packages are not installed in the sandbox, network for packages is off), the size gain, the phpBB template wiring in the README (not seen on a forum).

## 2026-11-23 — F1: design tokens and daisyUI theme (tasks/foundation.md)

- **What:** daisyUI 5.8.2 from the jsDelivr CDN (exact version, before the bundled css block, so it is not bundled); a theme block in `app/css/base.css` with the theme `paper-and-pencil` that only maps daisyUI variables to the tokens of `base.css`; `data-theme="paper-and-pencil"` on `<html>`; one new token `--warning-color`.
- **Why:** the owner chose the CDN (D1). The shared components and the six screen tasks build on one theme.
- **Files:** `app/css/base.css` (theme block), `app/index.html`, `app/dist/`, `tests/js/sidebar.test.js`, `docs/04`, `docs/10`, `docs/12`, `tasks/foundation.md`.
- **How to verify:** `node tests/js/run.js "foundation F1"` (tests in `tests/js/sidebar.test.js`).
- **Not verified:** that no screen changes visually (no browser run here); daisyUI's `.tabs` and `.tab` class names collide with `nav.tabs` in `app/index.html`, and its `:root`/`html` rules set background, font and scrollbar (layered, so ours win). Check these in a browser first.
- **Follow-ups:** F2 (shell) next; D2 (`tools/domains.json`) still open.

## 2026-11-23 — prototype wired into the task files; D3, D4; prototype tokens in F1

- **What:** `docs/prototype/` (owner's HTML prototype, 19 frames, index in its `README.md`); F4, F5, F6 in `tasks/foundation.md` rewritten from the frames (date editor layout and formats, Period and Moment footer with histogram, name blocks); new owner questions D3 (categories move to More) and D4 (Period and Moment footer replaces the map time bar), each with a default used until answered; prototype tokens (card and control radius, fonts, shadow, transition) added to `base.css`, daisyUI radii point at them.
- **Why:** the prototype differs from the code in two places that change task scope (D3, D4), and has no frame for the Layers tab, Rivers list and card, Borders and Routes lists.
- **Files:** `docs/prototype/`, `tasks/*.md`, `app/css/base.css`, `app/dist/`.
- **How to verify:** `node tests/js/run.js "foundation F1"`.
- **Not verified:** no browser run; the prototype formats are not yet mapped to the `fmt` codes of `dates.js`.

## 2026-12-10 Plan: one component per concern
- Added TODO.md T-070 to T-078 with the owner's golden choices. Documents only. Files: `TODO.md`, this log. Follow-up: build T-070 first.

## 2026-12-10 T-079 Boundaries
- kit.js, fields.js, dialogs.js, components.js, typeicons.js moved to the shared domain; mrSheet moved to dialogs.js. Owner-approved in chat. Files: `tools/domains.json`, CODEOWNERS.
