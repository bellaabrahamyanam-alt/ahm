# Change log of the sidebar domain

## 2026-12-27 T-136: actions.screen.js becomes actions.commands.js (Agent A) (branch refactor/t-136-list-machine)
- What: the save, delete and finish actions are commands; their page touches are in legacy.js (page); what a new shape is saved with is logic/save.mjs newShape, with a test.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2027-01-02 T-136 (agent C): unused variables and stale docs
- What: four unread variables left `layout.js`; `docs/04`, `docs/15` and the board describe the tree as it is.
- Verify: `node tests/js/run.js`.

## 2026-12-27 T-136: draw.screen.js becomes draw.commands.js (Agent A) (branch refactor/t-136-list-machine)
- What: the drawing and form actions are commands; their two page touches are in legacy.js (dom); whether a drawing follows a river is logic/save.mjs followsRiver, with a test.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-30 T-136 (agent C): actions.js is gone
- What: `noteView` and the reader's choices moved to `notes/`; the delete question and the names the other tabs call are published by `notes/bridge.js`; `act` (directions from/to) by `tabs/more/bridge.js`; `rtRes` sits in `layout.js`.
- Also: a check of `ui-notes.test.js` that an earlier commit of agent C had commented out by mistake runs again.
- Verify: `node tests/js/run.js ui-notes ui-layers ui-explore`.

## 2026-12-27 T-136: map.screen.js is deleted (Agent A) (branch refactor/t-136-list-machine)
- What: what the map draws is read in legacy.js (mapItems), its look rules are logic/features.mjs (mapLook, with a test), and the map call stays in effects.borders.js.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: the type filter redraws the list and the map by itself (Agent A) (branch refactor/t-136-list-machine)
- What: sh.types is a set that says when it changed (logic/notifySet.mjs, with a test); the chip click no longer calls shRefresh. Hidden rows deliberately do not redraw: their switch already shows the value and would lose the focus.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-30 T-136 (agent C): the note form is a view with its own state
- What: `notes/logic/form.mjs` (checks), `form.commands.js`, `view/NoteForm.jsx` with the Solid date field and pills; two templates removed. The frame (`fields.form`) is still the classic builder.
- Verify: `node tests/js/run.js ui-notes ui-layers`.

## 2026-12-31 T-136 (agent B): every name card shows its clock icon
- Fix: `view/NameList.jsx` built the icon once, so only the last card had it (place, border, river and route forms). It is a component now.
- Verify: `node tests/js/run.js "clock icon"`.

## 2026-12-31 T-134, T-146 (agent B): the old new-place dialog and the dead CSS are deleted
- What: `#dlg` with its code (`openDlg`, `lyDlgLayers`, `lyDlgChecked`) and styles; unused Layers and place-form CSS. The browser checks of the dialog drive the sidebar form (`newPlace`); the note-at-creation checks are dropped (the owner's answer in chat).
- Fix: the sidebar place form offers every place type; it showed 3 of 13 and hid the "+N" menu (on `dev` too).
- Verify: `node tests/js/run.js browser ui-layers ui-explore build`.

## 2026-12-30 T-136 (agent C): the notes list is a Solid view
- What: `sidebar/notes/` draws the list, toolbar and pager for every `noteList` host; `noteOpenIn` puts the form into its state. Three templates removed. A list asked for inside another view's effect is drawn in the next microtask.
- Not yet: the note form is still built by `actions.js`, and the callers still ask with `noteList(host, o)`.
- Verify: `node tests/js/run.js ui-notes ui-layers ui-explore`, also on a `--dev` build.
## 2026-12-27 T-136: the list redraws itself when the tab's state changes (Agent A) (branch refactor/t-136-list-machine)
- What: shSend notifies a signal (tabs/borders/listSignal.js); the list is drawn from it when nobody has drawn since the change. Redundant render calls are deleted. A browser test pins it.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-31 T-136 (agent B): the colour swatches of the layer form are Solid
- What: `tabs/layers/logic/colour.mjs` (the chosen colour, a signal) and `tabs/layers/view/Colours.jsx` replace the classic control; the layer form has none left. Same markup as `fields.swatches`, which A's cards still use.
- Verify: `node tests/js/run.js ui-layers layers search`.

## 2026-12-30 T-136 (agent B): the Explore language filter is Solid
- What: `tabs/explore/view/LangFilter.jsx` (measuring in `view/dom/fit.js`) replaces the classic control that was built again on every change.
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js ui-explore explore`.
## 2026-12-27 T-136: one row view for the list tabs (Agent A) (branch refactor/t-136-list-machine)
- What: view/ListRow.jsx draws the rows of Routes, Borders and Rivers; what differs is data (SHAPE_ROW, ROUTE_ROW). The markup is unchanged.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-30 T-136 (agent B): the layer form uses the Solid controls
- What: names (`view/NameList.jsx`), description languages (`view/TypePills.jsx`) and dates (`view/DateField.jsx`) in `tabs/layers/view/LayerForm.jsx`; only the swatches stay classic. `layers.css` hides the Period row of a layer name.
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js ui-layers layers`.

## 2026-12-30 T-136 (agent C): the overlay list of the Maps fold is Solid
- What: `map/logic/overlays.mjs`, `map/view/OverlayList.jsx`; `renderOvList` is a bridge name. Upload and the editor stay in `map/overlays.js`, which still reads the list's events.
- Verify: `node tests/js/run.js sidebar ui-more`.

## 2026-12-30 T-136 (agent B): the Period fields and the type pills of the place form are Solid
- What: the Period is a state of the Explore tab drawn by `view/DateField.jsx` (agent B added the props `blank`, `modes`, `fmt`, `onFmt`); the type pills use `view/TypePills.jsx` with agent A's `item.node` marker; `period.js` only reads the two fields. `periodSetField` and `initPeriod` stay on `window` (tabs/explore/bridge.js).
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js ui-explore browser footer`.

## 2026-12-29 T-136 (agent C): Directions is pure logic, commands and a view
- What: `tabs/more/directions*` and `view/Directions.jsx`; `rt`, `rtInfo`, `rtRes` stay classic (tests and the point card use them); `renderRoute`, `setPt` are bridge names.
- Verify: `node tests/js/run.js sidebar ui-more`.

## 2026-12-29 T-145 (agent B): the empty Solid scaffold is deleted
- What: `sidebar/store.js`, `sidebar/index.jsx` and the browser test of their hidden element are deleted (the owner's answer in chat).
- Why: no tab used them.
- Verify: `node tests/js/run.js sidebar lint browser`.

## 2026-12-27 T-136: Solid controls in the Borders and Rivers form (Agent A) (branch refactor/t-136-list-machine)
- What: the form's names, type pills and date fields are the Solid ones, rendered into the frame's body; the code that built the classic ones is deleted. A browser test pins the form and what it saves.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-29 T-136 (agent B): the Moment is a module
- What: `sidebar/moment/` (pure numbers, commands, bridge) replaces `timebar.js`; the names `tbOpen`, `tbStop`, `tbPlay`, `tbOff`, `tbPatch` stay on `window`.
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js sidebar lint browser`.

## 2026-12-29 T-136 (agent B): the place form uses the Solid name list, certainty pills and date fields
- What: `view/NameList.jsx` and `view/TypePills.jsx` (agent A) and `view/DateField.jsx` replace the classic name cards, certainty pills and dates of the Explore place form. The type pills (image marker) and the Period fields (blank mode) stay classic.

## 2026-12-29 T-136 (agent C): the Types list of More is Solid
- What: groups and "+ N more" as pure logic (`tabs/more/logic/types.mjs`), view `view/Types.jsx`; `renderTypes` is a bridge name. The editor sheet stays in `admin.js`.
- Why the editor waits: it is built around `fields.styleEditor` (A's file).
- Verify: `node tests/js/run.js sidebar ui-more`.

## 2026-12-29 T-136 (agent B): the place form uses the Solid name list and certainty pills
- What: `view/NameList.jsx` and `view/TypePills.jsx` (agent A) replace the classic name cards and certainty pills of the Explore place form. The type pills (image marker) and the date fields stay classic.
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js ui-explore ui-notes browser`.

## 2026-12-27 T-136: Solid date field in the Routes form (Agent A) (branch refactor/t-136-list-machine)
- What: view/DateField.jsx replaces fields.date in the Routes form, so that form has no classic control left. A browser test compares it with the classic field step by step.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-29 T-136 (agent B): Explore is state, commands and views
- What: the search, filters, result list, place card, place form and "other places" are `sidebar/tabs/explore/` with `effects.explore.js`; `places.js`, `placeform.js`, their templates and the Explore parts of `actions.js` are gone. A click on a card button no longer depends on that button still being in the card when the row hears it. `tools/make-graph.js`: a module's local names are not counted as global uses.
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js data search sidebar layers ui-explore ui-notes graph lint`.

## 2026-12-28 T-136 (agent C): Languages and Categories of More are Solid
- What: `tabs/more/` (rows and headings as pure logic, state, commands, two views); their markup and four templates left `index.html`. `renderLangs` and `renderCats` stay as bridge names. `admin.js` keeps the type editor.
- Verify: `node tests/js/run.js sidebar ui-more browser`.

## 2026-12-27 T-136: Solid name list in the Routes form (Agent A) (branch refactor/t-136-list-machine)
- What: view/NameList.jsx replaces fields.nameList in the Routes form; the period row is still read by fields.js. A browser test pins markup, add, move, delete and period.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: Solid type pills in the Routes form (Agent A) (branch refactor/t-136-list-machine)
- What: view/TypePills.jsx replaces fields.typePills in the Routes form; the width measurement stays fields.fit. A browser test pins markup and choosing, also from the +N menu.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-28 T-136 (agent C): the shell is Solid; shell.js is gone
- What: header buttons, tab strip, rail and the phone Time button are views of one state in `sidebar/shell/`; `tab()` in `layout.js` still shows the panels and calls `shellSync`.
- Why: the rewrite of the whole app. Verify: `node tests/js/run.js sidebar browser ui-explore`.
## 2026-12-27 T-136: Solid layer section (Agent A) (branch refactor/t-136-list-machine)
- What: view/LayerSection.jsx replaces fields.layerSection on the Borders, Rivers and Routes cards. A browser test pins its markup and the add.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-28 T-136 (agent B): Layers is state, commands and views
- What: `sidebar/tabs/layers/` (logic, store, commands, model, views) on the shared Tab and machine replaces `layers.js` and its markup and templates. Uses `view/Tri.jsx` and `view/SearchField.jsx`. What classic scripts still call is in `layers-classic.js` (load, reload, save call, the shared notes of layer, border, route, river). Choosing places is the machine state "drawing". The architecture check no longer reads `data-places` as the old global.
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js layers ui-layers ui-notes search sidebar`.

## 2026-12-28 T-136 (agent C): the two resizers left layout.js
- What: `sidebar/shell/` (limits in `logic/size.mjs`, commands, drag handles in `view/dom/`) and `effects.shell.js`; `#dockResizer` is now markup in `index.html`.
- Why: the rewrite of the whole app. Verify: `node tests/js/run.js sidebar ui-explore`.
## 2026-12-27 T-136: Solid look editor (Agent A) (branch refactor/t-136-list-machine)
- What: view/Look.jsx replaces fields.look on the Borders, Rivers and Routes cards; the hand-written writes into its outputs are deleted. A browser test pins it.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-28 T-136 (agent C): the footer is state, commands and a view
- What: `sidebar/footer/` replaces `footer.js` and the footer markup of `index.html`; `ftRender` and `ftSpan` stay as bridge names until their callers move.
- Why: the rewrite of the whole app.
- Verify: `node tests/js/run.js sidebar browser ui-explore`.
- For B: `period.js` still says the footer is `footer.js` (first comments).
## 2026-12-27 T-136: Solid visibility switch and search field (Agent A) (branch refactor/t-136-list-machine)
- What: view/Tri.jsx and view/SearchField.jsx, with the markup of fields.tri and searchField; used by the Borders, Rivers and Routes views. A browser test pins the markup.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: the data is loaded after the bundle has run (Agent A, load order) (branch refactor/t-136-list-machine)
- What: ui.js starts the data load on DOMContentLoaded, after dist/ui.js; the code for data that arrived first is deleted from both bridges. docs/16-rewrite-board.md added. A browser test pins the order.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-28 T-143: a real double click on a closed row of Borders and Rivers moves the map (agent B)
- What: `secondClick.js` moved from `tabs/routes/` to `view/dom/`; the shared row handler (`tabs/borders/card.commands.js`) uses it as Routes does.
- Why: T-143, the same cause as T-139.
- Verify: `node tests/js/run.js ui-borders ui-rivers ui-routes` (the two new scenarios failed before the fix).

## 2026-12-28 T-141: the destination takes the focus when the finder unfolds
- What: `legacy.focusFinderEnd` retries for some frames until the input can take the focus; the `rtFindFrom` scenario checks it.
- Verify: `node tests/js/run.js ui-routes`.

## 2026-12-28 T-140: the menu check of `ui-explore` needs no dead CSS rule (agent B)
- What: the `#rtLyBtn` rule of `css/routes.css` is deleted. The scenario still removes anchor rules when there are any, but no longer asserts that at least one was removed; every assertion about where the menu opens is unchanged.
- Why: T-140.
- Verify: `node tests/js/run.js ui-explore`; with the menu moved to `position: fixed` on purpose the scenario fails.

## 2026-12-27 T-139: a real double click on a closed route row opens it and moves the map (agent B)
- What: the first click moves the rows, so `tabs/routes/secondClick.js` takes the second click wherever it lands. Nothing under the pointer is pressed, e.g. the opacity slider of the new card.
- Why: T-139. The same on a Borders row is T-143.
- Verify: `node tests/js/run.js ui-routes` (the new scenario failed before the fix).
- Needs from the author of `149e6fa`: CI is red since that commit: lint `no-undef` for `isRiver` at `tests/js/ui-rivers.test.js:580`. Not edited by B.
## 2026-12-27 T-136: lint fix after deleting shapes.js (branch refactor/t-136-list-machine)
- What: tests/js/ui-rivers.test.js declares isRiver as a page global; ESLint, which only CI had installed, reported it.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: shapes.js is deleted (branch refactor/t-136-list-machine)
- What: its code is tabs/borders/tab.screen.js in the bundle; the loaded flag is set by ui.js, the UUID helper is logic/uuid.mjs, classic callers use window.name?.(). Fixed on the way: a river opened from the Borders tab got no card (a test pins it). The source checks of ui-borders, ui-rivers and layers follow the moved code.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136 Routes (agent B): the scroll jump in C's "Still open" and in T-142 is fixed
- What: fixed by `4bd653a`, which came after the `39140f4` that C checked. Checked again on `0aba98a` at 400x860 and 1280x720: Edit and Cancel keep `scrollTop` 96.
- Verify: `node tests/js/run.js ui-routes`.

## 2026-12-27 T-136 (agent C): final check of 39140f4
- Verified: full JS suite 485 passed, 0 failed; `--dev` build of ui-borders, ui-rivers, ui-routes, browser without Solid diagnostics; 400x860: 11 of 12 views equal to `dev`.
- Still open: B, scroll position after "Edit" on a route card (body 96 px on `dev`, 0 here); A, `shapes.js`. Owner: T-142.

## 2026-12-27 T-136 Routes (agent B): Edit on a scrolled route card keeps the place (answers C's "Needs from B")
- What: `renderList` draws the rows first, then switches the view. In one flush (since `4ea18be`, B's own change) the panel jumped to the top on Edit and on Cancel.
- Verify: `node tests/js/run.js ui-routes` (new scenario, failed before the fix); the same numbers as `dev` at 400x860 and 1280x720.
## 2026-12-27 T-136: the list is one model in one signal (branch refactor/t-136-list-machine)
- What: view/listModel.js holds chips, count, rows and status; shRenderList publishes it once instead of two calls into two views.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: list words, drawing event, form mode and what follows a drawing are pure logic (branch refactor/t-136-list-machine)
- What: logic/list.mjs and logic/save.mjs hold them, with tests; the screen files only apply them.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: the panel and footer of the list tabs come from one tested table (branch refactor/t-136-list-machine)
- What: screenOf (tabs/borders/logic/screen.mjs) replaces the branch tree of shRenderAdd.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136 (agent C): dead selector removed, spec says where the code is
- What: `#rtMain` left `shell.css` (B's request); `docs/15` has a "Where the code is" section.
- Verify: `node tests/js/run.js ui-borders ui-routes`.

## 2026-12-27 T-136 (agent C): findings on 3c06fd5
- Verified: full JS suite 482 passed, 0 failed; a `--dev` build of ui-borders, ui-rivers and ui-routes printed no Solid diagnostics; 400x860 screenshots of 12 views match `dev` pixel for pixel except one.
- Needs from B: on the route card, scrolled by 96 px, "Edit" keeps the scroll position on `dev`; on this branch the panel jumps to the top. Check: scroll `.body`, click `#rtList [data-rtact="edit"]`, read its `scrollTop`.
- Note for everyone: `app/node_modules` has no daisyUI, so the layout tests run unstyled locally unless `AHM_DAISYUI_CSS` points at daisyui@5.8.2.

## 2026-12-27 T-136 Routes (agent B, round 2): the differences are fixed
- What (numbers of the list below): 1. the store holds facts, the views derive what shows (`parts()`, `finderShown()`); 2. Finish and Cancel are the Tab's `draw` footer; 4. `findFrom` leaves the card by machine events; 5. look, layers, notes and "Back to the map" ask `can()`; 6. Add label, form titles, "no dates", road credit, line, trade and the group are kind fields; 7. a wrapper hides the search field, and `routes.css` keeps its `flex: none`.
- Left: 3 (form buttons stay in the form), 8 and 9 (need the shared owners).
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes sidebar browser`; screens equal to the build before, except the wrapper.
- Needs from the owner of `shell.css`: `#rtMain` in the rule `:is(#bdMain, #rtMain, #lyMain) > .ex-search` matches nothing now and can be removed.

## 2026-12-27 T-136 Routes (agent B, round 2): where Routes differs from "The technique"
1. The screen reads a stored snapshot: `store.view` and `panel().add` hold derived show/hide flags that `layout()` writes. Fix: store facts only, derive in the views.
2. Finish and Cancel of a drawing are inside the draw slot, not a Tab footer. Fix: `footers.draw`.
3. Save and Cancel of the form stay inside the form, not `footers.form`: `shell.css` selects `.ahm-form > .ahm-pin`. Not changed.
4. `rts.open = null` sets the state without the machine. Fix: machine events.
5. Conditions without `can()`: the card's look, layers and notes read the raw flag; the look and layer commands have no gate; "Back to the map" is `!!pend`. Fix: `can()`.
6. Words and defaults outside the kind: Add label, form titles, "no dates", road credit, `line`, `trade`, `route`. Fix: kind fields.
7. The search field is hidden by hand (`node.hidden`). Fix: state of a wrapper.
8. `legacy.js` writes into shared classic widgets: the two look outputs, and `#rtQ` on reset. Needs their owner.
9. There is no shared list view that takes a kind, so `RouteMain.jsx` is Routes' own list. Needs from A.

- Needs from the owner of `sidebar/fields.js`: `fields.look` updates its own opacity and width outputs on input; then `legacy.rangeText` goes.
- Needs from A: a `view/` list component that takes kind, rows and parts as props (Borders' `ShapeRows`/`ListHead` read their own signals).

## 2026-12-27 T-136: each list tab keeps its own state, no parking (branch refactor/t-136-list-machine)
- What: sh.modes holds state, form and search per tab; the park and restore code of the tab switch is deleted. A browser test pins that an open form waits in its tab.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: list, add panel and footer rendering leave shapes.js (branch refactor/t-136-list-machine)
- What: tabs/borders/render.screen.js holds the list, its head, the panel and the footer; shapes.js keeps the state, the tab switch, open and close, and the server helpers.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: drawing and form start and cancel leave shapes.js (branch refactor/t-136-list-machine)
- What: tabs/borders/draw.screen.js holds the drawing tool and the form opening; the source check of ui-borders reads it.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: what goes to the map leaves shapes.js (branch refactor/t-136-list-machine)
- What: tabs/borders/map.screen.js draws borders, rivers and routes; which features and label points is logic/features.mjs with a test; shPush only asks for it.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: the click actions leave shapes.js (branch refactor/t-136-list-machine)
- What: look, layer, delete, new version, form save, discard and finish drawing are tabs/borders/actions.screen.js; the river-part line and the new-version fields are logic/save.mjs with a test. The ui-borders source check reads the new file.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: the type icons leave shapes.js (branch refactor/t-136-list-machine)
- What: the canvas markers are app/js/sidebar/type-icons.js, a classic script loaded before shapes.js because pages ask for a marker before dist/ui.js runs.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: dead view and CSS rule removed (branch refactor/t-136-list-machine)
- What: view/EntityTab.jsx (nothing imported it) and the #tab-routes.rt-drawing rule (no script set the class) are deleted, as agent B asked.
- Why: T-136.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-27 T-136: rivers.js is deleted
- What: its code is `tabs/borders/river.screen.js`, started by the bridge; map calls in `effects.borders.js`. Old names stay on `window` for `shapes.js`.
- Why: T-136, item 3. It is a move, not yet rendering from state: the list and forms still go through `shapes.js`.
- Verify: `node tests/js/run.js ui-rivers ui-borders sidebar`.

## 2026-12-27 T-136 (agent A): two window names collided with element ids
- What: `window.shList` and `window.bdPanel` answered with the elements `#shList` and `#bdPanel` until `ui.js` had set them; a load that finished first threw and Routes showed "Could not load routes". Renamed to `shRowsView` and `bdOver`; a test refuses such names.
- Verify: `node tests/js/run.js sidebar ui-routes`.

## 2026-12-27 T-136 Routes (agent B): the rtFindFrom scenario waits for the finder to unfold
- What: CI run 52057797235 (Chromium 161, no daisyUI) failed: Find path was covered by the search field right after a fold and an immediate reopen. The scenario now waits for the fold animation and, if the button is still covered, prints the finder's size. Not reproduced with Chromium 159. Found: T-141.
- Verify: `node tests/js/run.js ui-routes` and CI.

## 2026-12-27 T-136 Routes (agent B): the finder inputs are plain controlled inputs
- What: since places.js calls rtFindFrom, only the tab writes the inputs: their texts live in one signal (commands.setEnd, swapEnds, clearEnds); putEnds and typedEnds are gone. The ui-routes scenario that imitated the old direct write now uses rtFindFrom.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes`.

## 2026-12-27 T-136 (agent A): the "find path from here" action calls window.rtFindFrom
- What: `places.js` no longer writes the Routes state and fields itself. Answers B's request.
- Why: T-136. Verify: `node tests/js/run.js ui-routes ui-explore`.

## 2026-12-27 T-136 Routes (agent B): dead Routes CSS and symbols removed; docs
- What: three unused rules of css/routes.css and the symbols rt-eye, rt-eyeoff are gone (the unused #rtLyBtn rule stays for a test, T-140); docs/04 and docs/15 name the Routes code and rtFindFrom.
- Verify: `node tests/js/run.js ui-routes build`.

## 2026-12-27 T-136 Routes (agent B): window.rtFindFrom is ready (answers A's "needs B's side first")
- What: `window.rtFindFrom(placeId)` leaves the open card, shows the Routes tab, unfolds the finder, sets the start and focuses the destination.
- Verify: `node tests/js/run.js ui-routes`.
- Needs from A: in `places.js`, replace the five lines of the "findpath" action (`rts.open = null` to `$("#rtTo").focus()`) with `window.rtFindFrom?.(cur.id);`. After that commands.putEnds and typedEnds in tabs/routes can become a plain setter.

## 2026-12-26 T-136: the river search and following left shapes.js (branch refactor/t-136-list-machine)
- What: `tabs/borders/river.search.js` with `logic/river.mjs`; `shRiver*` names published by `bridge.js`; the river message is state.
- Why: T-136, emptying `shapes.js`.
- Files: `app/js/sidebar/`, `app/js/main.jsx`, `app/dist/`, `tests/js/{sidebar,lint,ui-rivers}.test.js` (ui-rivers and lint: source checks only).
- Verify: `node tests/js/run.js`.
- Left: form and list into the Tab, the other commands, delete `shapes.js` and `rivers.js`; then Routes, docs and the PR.

## 2026-12-27 T-136 Routes (agent B): Routes renders through the shared Tab
- What: tabs/routes/index.jsx gives view/Tab.jsx the route slots; the list view is view/RouteMain.jsx. The form buttons call commands (formClick deleted). The draw and Add bars are in their own #rtAdd wrapper, which the shared CSS names.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes browser`; visible screens equal to the build before.
- Needs from A: delete `view/EntityTab.jsx` (nothing imports it now). `css/shapes.css` has a dead `#tab-routes.rt-drawing` rule (no script sets the class).

## 2026-12-27 T-136 Routes (agent B): browser tests for every button and key of the tab
- What: two ui-routes scenarios walk the card, row, finder and form handlers. Checked on a `--dev` build: no console warnings in ui-routes. Found: T-139 (double click on a closed row).
- Verify: `node tests/js/run.js ui-routes`.

## 2026-12-27 T-136 (agent A): what is left
- Done: `view/Tab.jsx`; the Borders and Rivers panel renders through it.
- Left: the list and the forms of Borders and Rivers onto `Tab` (`shView`, parked forms, `shRenderAdd`, `shRenderList`); delete `shapes.js` and `rivers.js`; cleanup; B's `window.rtFindFrom` request (needs B's side first); final PR update.

## 2026-12-26 T-136: Tab ready for B (branch refactor/t-136-list-machine)
- What: `view/Tab.jsx`, the one view of a list tab, picks with `viewOf`; the Borders and Rivers panel already renders through it.
- How to use: `<Tab state={state()} kind={kind} data={{ canEdit }} slots={{ list, adding, draw, form }} footers={{ add, card, draw, form }} />`. `state` is the machine value; `kind` needs `formInRow` and `lookOnly`; every slot is a function returning a view and may be left out. `list` stays mounted and hidden (`display: contents` wrapper); the others are rebuilt each time they show.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.
- Needs from A: (B writes its requests here.)

## 2026-12-27 T-136 Routes (agent B): the route form is one reactive view
- What: RouteForm.jsx renders the form, its head and pinned buttons; "both ways" and the busy Save button are signals. legacy.js no longer edits a cloned frame; template t-rt-back is gone.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes` (new scenario "both ways follows the type").

## 2026-12-27 T-136 Routes (agent B): the error line of the card and form is reactive; edit-form errors show again
- What: the error text is a signal that RouteCard.jsx and RouteForm.jsx render (commands.say). Fixed: a save error while editing a route was written into the hidden card (the first #rtErr), so the form showed nothing.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes` (new scenario "a save error of an edit stays on the edit form").

## 2026-12-27 T-136 Routes (agent B): finder inputs and place list are reactive
- What: PathFinder.jsx renders the datalist and sets its inputs through a signal (commands.putEnds, find); the DOM writes of the inputs and of legacy.keys and the template t-rt-opt are gone. places.js still writes #rtFrom directly, so the commands take the input texts before they redraw.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes` (new scenario: values written by another tab).
- Needs from A or the owner of places.js: a `window.rtFindFrom?.(placeId)` call instead of writing #rtFrom and rts.open would let the finder keep its own state.

## 2026-12-27 T-136 Routes (agent B): card and form buttons call commands, gated by can()
- What: the card has no delegated click handler; its buttons call cardTool, openRoute, showPlace; a tool and startDraw run only when logic/rules.mjs allows; the eye control is built in legacy.js. The tool buttons are data in logic/kind.mjs.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes browser`.

## 2026-12-27 T-136 Routes (agent B): which parts show is pure logic over the Routes kind
- What: tabs/routes/logic/screen.mjs decides the panel and its parts with viewOf and can(); the words of the tab and of the drawing panel are data in logic/kind.mjs.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js ui-routes sidebar`.

## 2026-12-26 T-136 step 2: row and card handlers are commands (branch refactor/t-136-list-machine)
- What: rows and cards of Borders and Rivers call tabs/borders/card.commands.js; which field a look control changes is logic/look.mjs, with a test; legacy.js only holds the classic actions.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: the drawing panel follows its model (branch refactor/t-136-list-machine)
- What: ShapeDraw read its model once; it now reads it in JSX. Found with a development build: no Solid diagnostics left in ui-borders, ui-rivers, ui-notes, ui-routes, ui-more, ui-layers.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: the list and card call handlers, not delegated listeners (branch refactor/t-136-list-machine)
- What: rows, card tools, look controls, chips and the form footer call their handlers directly (rowEvents, card.on in tabs/borders/legacy.js); the delegated listeners of shapes.js are deleted, except the one that stops form submits.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: the add and drawing panels call commands (branch refactor/t-136-list-machine)
- What: their buttons, fields and file inputs call tabs/borders/panel.commands.js; the three delegated handlers of shapes.js are deleted.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: river buttons call commands (branch refactor/t-136-list-machine)
- What: the buttons of the river panels, footer and card call tabs/borders/river.commands.js; the delegated handlers and rvDeleteRiver of rivers.js are deleted. The owner chose to accept the larger code.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: river search rows and list states are pure logic (branch refactor/t-136-list-machine)
- What: rivers.js no longer decides them; tabs/borders/logic/found.mjs does, with a test.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136: the message line of the panels is reactive (branch refactor/t-136-list-machine)
- What: `tabs/borders/view/Message.jsx` replaces the DOM writes of `shMsg`.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js`.
- Left: `shapes.js` and `rivers.js` share the object `sh`, so they move together: form and list into the Tab, the commands, then delete both; then Routes, docs and the PR.

## 2026-12-26 T-136: one state-picked panel; the drawing panel is reactive (branch refactor/t-136-list-machine)
- What: `tabs/borders/view/Panel.jsx` shows the panel that `logic/panel.mjs` picks from the state (`viewOf`); `shDrawSync` sends facts, `ShapeDraw.jsx` renders them. The per-panel renders of `main.jsx` are gone.
- Why: T-136, "the technique" of docs/15.
- Verify: `node tests/js/run.js`.
- Follow-ups: the form and the list into the same Tab (today `shView`, `shRenderAdd` and the parked form node in `shapes.js`); remaining DOM writes `shMsg` and the river search value; delete `shapes.js` and `rivers.js`; then Routes.

## 2026-12-26 T-136: the river selection tool is a reactive view (branch refactor/t-136-list-machine)
- What: `tabs/borders/view/RiverSelect.jsx` draws the tool button and the fold into `#rvSel`; its commands are in `tabs/borders/commands.js`, its words in `logic/select.mjs`, the selected rivers in `store.js` (`picked`; no more `sh.rsel`, `sh.rbase`, `sh.rOnly`, `sh.boxOn`, `sh.rpick`). Deleted: the selection code of `shapes.js` and `rivers.js`, the static tool markup and the `t-rv-selrow`, `t-rv-area` templates. The list is hidden while the tool is open by CSS (`:has`), not by a class. Classic callers use `window.rvSelect`, `rvShows`, `rvSelection` (`bridge.js`).
- Why: T-136, "the technique" of docs/15.
- Tests: the nine "select rivers" tests of `tests/js/layers.test.js` are browser tests in `ui-rivers.test.js`, each with the same name after "rivers (browser): ". Source checks of `ui-rivers` follow the moved code.
- Verify: `node tests/js/run.js`.
- Follow-ups: the `Tab` that switches by `viewOf`; delete `shapes.js` and `rivers.js`; then Routes.

## 2026-12-26 T-136: river add panel and Rivers list states are reactive views (branch refactor/t-136-list-machine)
- What: `tabs/borders/view/AddRiver.jsx` and `RiverStates.jsx`; five templates and the static state blocks removed.
- Why: T-136, "the technique" of docs/15.
- Files: `app/js/sidebar/`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `tests/js/ui-rivers.test.js` (source checks only).
- Verify: `node tests/js/run.js`.
- Follow-ups: the selection tool needs the owner's yes to change the "select rivers" tests of `tests/js/layers.test.js` (they fire events on static elements); then the Tab, then Routes.

## 2026-12-26 T-136 step 2: the list footer is one view (branch refactor/t-136-list-machine)
- What: tabs/borders/view/Foot.jsx replaces the Add buttons, the selection footer and the delete bar (four templates); what it shows is logic/foot.mjs from the tab data. The template lists of ui-borders and ui-rivers follow.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: the river drawing guide is a view (branch refactor/t-136-list-machine)
- What: tabs/borders/view/RiverGuide.jsx replaces the template t-rv-draw and the DOM writes of rvDrawSync; its words are logic/guide.mjs. The template list of ui-rivers follows.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: the Borders add panel is a view (branch refactor/t-136-list-machine)
- What: tabs/borders/view/AddBorders.jsx replaces the template t-bd-add; the search results are part of it. The source check of ui-borders reads the view.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: chips and count are a view (branch refactor/t-136-list-machine)
- What: type chips and count render from view/ListHead.jsx, which chips show is logic/chips.mjs; shRenderTypes is deleted.
- Why: T-136, step 2.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.

## 2026-12-26 T-136 step 2: the intro and the tab texts come from the tab data (branch refactor/t-136-list-machine)
- What: `view/Intro.jsx` renders the intro with More and Less; `SH_TEXT`, `shIntroText` and the More listener are deleted from `shapes.js`. The texts are in `tabs/borders/logic/tab.mjs`.
- Why: T-136, step 2: what differs between tabs is data.
- Files: `app/js/sidebar/{shapes.js,view/Intro.jsx,tabs/borders/bridge.js}`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `graph/`, `context/`.
- Verify: `node tests/js/run.js ui-borders ui-rivers`.
- Follow-ups: chips, count, states, add panel and drawing onto the `Tab`; delete `shapes.js` and `rivers.js`.

## 2026-12-26 T-136 step 2, started (branch refactor/t-136-step2-wip)
- What: the tab data of Borders and Rivers (`tabs/borders/logic/tab.mjs`) and the state-to-view table (`logic/view.mjs`), with a test. The form titles read the tab data. `view.mjs` has no consumer yet.
- Why: T-136, step 2.
- Files: the two new files, `tabs/borders/legacy.js`, `tests/js/sidebar.test.js`, `app/dist/`, `graph/`, `context/`.
- Verify: `node tests/js/run.js`.
- Follow-ups: the `Tab` view, then move Borders and Rivers onto it and delete `shapes.js` and `rivers.js`.

## 2026-12-26 T-136: the kind objects and the state-to-view table (branch refactor/t-136-list-machine)
- What: docs/15 now describes the owner's technique, the state-to-view table, the kind fields of Borders and Rivers, the slots and the names other scripts call.
- Why: T-136, step 1 of the new order.
- Files: `docs/15-list-tab-machine.md`, `graph/`, `context/`.
- Verify: read the section "The technique".
- Follow-ups: build `Tab` and move Borders and Rivers onto it, deleting `shapes.js` and `rivers.js` in one change.

## 2026-12-26 T-136: the Borders and Rivers form is a Solid view (branch refactor/t-136-list-machine)
- What: `view/ShapeForm.jsx`; assembling and reading the form moved to `tabs/borders/legacy.js`; four templates removed.
- Why: T-136, form step.
- Files: `app/js/sidebar/`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `tests/js/ui-borders.test.js`.
- Verify: `node tests/js/run.js`.
- Follow-ups: drawing panel, GeoJSON import.

## 2026-12-26 T-136: drawing panel and GeoJSON import left shapes.js (branch refactor/t-136-list-machine)
- What: `view/ShapeDraw.jsx`; file import in `tabs/borders/commands.js` with `logic/geojson.mjs`.
- Why: T-136, form, drawing and import step.
- Files: `app/js/sidebar/`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `tests/js/{sidebar,ui-borders}.test.js`.
- Verify: `node tests/js/run.js`.
- Follow-ups: the river part of drawing stays in `rivers.js` until the views step.

## 2026-12-26 T-136: the card of Borders and Rivers is a Solid view (branch refactor/t-136-list-machine)
- What: `sidebar/view/ShapeCard.jsx` draws the card from the values of `tabs/borders/legacy.js`; what a river card does differently is data in `tabs/borders/logic/kind.mjs`. Deleted: `shCardBody`, `shVersionNodes`, `rvCard` and the `t-bd-card`, `t-bd-name`, `t-bd-tag`, `t-bd-chip`, `t-bd-src`, `t-rv-name`, `t-rv-credit`, `t-rv-lock` templates. Clicks and inputs are still read by `shapes.js` and `rivers.js`. One difference: on a river card the OpenStreetMap credit is now above the error line, not below it.
- Why: T-136, docs/15.
- Files: `app/js/sidebar/{view/,tabs/borders/,shapes.js,rivers.js}`, `app/index.html`, `app/dist/`, `graph/`, `tests/js/{sidebar,ui-borders,ui-rivers}.test.js` (the source checks follow the moved code; the map stub of the deep-link test is now appended to `map.js`; no browser assertion changed).
- Verify: `node tests/js/run.js`.
- Follow-ups: form, drawing, import; handlers; shared views.

## 2026-12-26 T-136: Borders and Rivers keep their state in the list machine (branch refactor/t-136-list-machine)
- What: `sh.state` (one machine value) replaces the `open`, `form`, `draw` and `adding` flags of `shapes.js`; `sh.open`, `sh.form`, `sh.draw`, `sh.adding` are read from it. `dist/ui.js` gives the classic scripts the machine as `window.shMachine`; a `#border-` link followed before it ran is opened again after it. New in the machine and rules: `add` over an open card, `form` from any state, `lookOnly` (Rivers: a visitor opens the add panel, which searches), `askFrom` (Borders asks before discarding from the first point), `outline` (Finish follows the drawing tool). As in Routes, `open` is refused while a line is drawn.
- Why: T-136, docs/15; owner: Borders and Rivers move together (T-137 = 2).
- Files: `app/js/sidebar/{shapes.js,rivers.js,logic/,tabs/borders/}`, `app/dist/`, `graph/`, `tests/js/{sidebar,ui-borders}.test.js`.
- Verify: `node tests/js/run.js`.
- Follow-ups: card, form, drawing, import, handlers, shared views.

## 2026-12-26 T-136 (step 4, second part): the rows of Borders and Rivers are a Solid view (branch refactor/t-136-list-machine)
- What: `sidebar/view/ShapeRows.jsx` renders into `#shList`; `shapes.js` hands it values and the card or form node through `window.shList`. Clicks are still handled in `shapes.js`.
- Why: T-136, docs/15, step 4.
- Files: `app/js/sidebar/{shapes.js,view/ShapeRows.jsx,tabs/borders/bridge.js}`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `tests/js/ui-borders.test.js` (no longer asks for the `t-bd-row` template).
- Verify: `node tests/js/run.js ui-borders ui-rivers`.
- Follow-ups: card, form, drawing and import; the handlers; the state on the machine.

## 2026-12-26 T-136 (step 4, first part): the OpenStreetMap search of Borders is a Solid view (branch refactor/t-136-list-machine)
- What: search, results and "Add this border" moved from `shapes.js` to `sidebar/tabs/borders/`; map calls in `effects.borders.js`.
- Why: T-136, docs/15, step 4.
- Files: `app/js/sidebar/{shapes.js,effects.borders.js,tabs/borders/}`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `tests/js/sidebar.test.js`, `tests/js/ui-borders.test.js` (the source checks now end at `shImport` and no longer ask for `t-bd-geo`; browser assertions unchanged).
- Verify: `node tests/js/run.js ui-borders`.
- Follow-ups: list, card, form, drawing and import of Borders and Rivers.

## 2026-12-26 T-136 (step 3, rest of the rules): Routes views ask the rule table (branch refactor/t-136-list-machine)
- What: the card tools, "Add note", "Add route" and "Finish" ask `can()` instead of repeating the condition.
- Why: T-136, docs/15, part 3.
- Files: `app/js/sidebar/tabs/routes/`, `app/dist/`, `TODO.md`.
- Verify: `node tests/js/run.js ui-routes`.
- Follow-ups: one shared view per state is not done; step 4 waits for T-137.

## 2026-12-26 T-136 (step 3, part): Routes keeps its state in the machine (branch refactor/t-136-list-machine)
- What: `rts.state` replaces the `open`, `form`, `draw`, `pending` and `asking` flags; `rts.open`, `rts.form`, `rts.draw` are read from it. `open` is now refused while a line is drawn (rule table).
- Why: T-136, docs/15.
- Files: `app/js/sidebar/tabs/routes/commands.js`, `app/dist/`, `graph/`, `context/`.
- Verify: `node tests/js/run.js ui-routes`.
- Follow-ups: shared views per state and Routes views asking `can()` (rest of step 3), Borders (step 4). The gate cannot pass (docs/15), so not for merge.

## 2026-12-25 T-124: the Routes tab is Solid, routes.js is gone (branch refactor/t-124-routes)
- What: route form, list shell (`view/EntityTab.jsx`), route kind, commands and map effects moved to `tabs/routes/`; `bridge.js` keeps the old `rt*` names; classic callers guard them with `window.`.
- Why: T-124, plan section 4; size gate dropped (T-135, option 1).
- Files: `app/js/sidebar/{view,logic,tabs/routes}/`, `effects.routes.js`, `shapes.js`, `layout.js`, `ui.js`, `app/index.html`, `app/dist/`, `tests/js/{lint,layers,ui-routes}.test.js` (file lists only).
- Verify: `node tests/js/run.js`, `php tests/php/run.php`.
- Follow-ups: T-131.

## 2026-12-25 T-124 (fourth slice): the drawing panel is a Solid view (branch refactor/t-124-routes)
- What: `DrawPanel.jsx` renders into `#rtAdd`; `routes.js` sets its state through `window.rtPanel`. The drawing tool itself stays in `routes.js`.
- Why: T-124; the owner answered T-135 with option 1 in the chat.
- Files: `app/js/sidebar/tabs/routes/`, `app/js/sidebar/routes.js`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `tests/js/sidebar.test.js`, `TODO.md`.
- Verify: `node tests/js/run.js ui-routes`.
- Follow-ups: the form, event handlers into commands, `EntityTab`, delete `routes.js`.

## 2026-12-25 T-124 (third slice): route list and card are Solid views (branch refactor/t-124-routes)
- What: `RouteList.jsx` renders into `#rtList`, `RouteCard.jsx` the open card; `routes.js` calls `window.rtList.render`. Clicks and changes are still handled in `routes.js`.
- Why: T-124.
- Files: `app/js/sidebar/tabs/routes/`, `app/js/sidebar/routes.js`, `app/js/main.jsx`, `app/index.html`, `app/dist/`, `tests/js/sidebar.test.js` (the "Add note" check reads `.jsx` files too; assertions unchanged).
- Verify: `node tests/js/run.js ui-routes`.
- Follow-ups: form, drawing panel, event handlers into commands, delete `routes.js`. Measure the 35% gate before going on.

## 2026-12-25 T-124 (second slice): the path finder is a Solid view (branch refactor/t-124-routes)
- What: "Find a path between places" renders from `tabs/routes/view/PathFinder.jsx`; `routes.js` reaches it through `window.rtPath` (`tabs/routes/bridge.js`). Same ids and classes.
- Why: T-124, one self-contained part at a time.
- Files: `app/js/sidebar/tabs/routes/`, `app/js/sidebar/effects.routes.js`, `app/js/sidebar/routes.js`, `app/js/main.jsx`, `app/index.html`, `app/css/routes.css`, `app/dist/`, `tests/js/sidebar.test.js`, `graph/`.
- Verify: `node tests/js/run.js ui-routes`.
- Follow-ups: list, card, form and drawing of T-124; delete `routes.js`; measure the 35% gate. The architecture test reads the word "places" in JSX text as the old global, so such text is written as a string.

## 2026-12-25 T-124 (first slice): pure route logic (branch refactor/t-124-routes)
- What: `tabs/routes/logic/route.mjs` (stops, length text, saved body, place names). Nothing uses it yet; `routes.js` is unchanged.
- Why: T-124, logic before views.
- Files: `app/js/sidebar/tabs/routes/logic/route.mjs`, `tests/js/{sidebar,ui-rules}.test.js` (ui-rules now reads only the `.js` files of `sidebar/`, as before the new folder), `app/dist/manifest.json`, `graph/`, `context/`.
- Verify: `node tests/js/run.js`.
- Follow-ups: the rest of T-124: `EntityTab`, route kind, commands, views, bridge, delete `routes.js`, 35% gate.

## 2026-12-25 T-123: Solid build, app/dist/ui.js (branch feat/solid-build)
- What: Solid 2.0.6 build step; `dist/ui.js` mounts one hidden element; architecture test for the new view folders; `?v=` on `ui.js`.
- Why: T-123, plan section 3.
- Files: `app/js/sidebar/{index.jsx,store.js,legacy.js}`, `tests/js/sidebar.test.js`.
- Verify: `cd app && bun install && cd .. && bun tools/build.js`, `node tests/js/run.js`, `php tests/php/run.php`.
- Follow-ups: T-124.

## 2026-12-25 T-122 (part): dead listeners and templates deleted (branch refactor/t-122-dead-code)
- What: removed the `#detail` listeners of `layers.js` and `routes.js` and the templates `t-ex-lyempty`, `t-bd-edithead`, `t-rt-place`, `t-rt-pchip`.
- Why: T-122; nothing in the app renders the elements they act on.
- Files: `app/js/sidebar/{layers,routes}.js`, `app/index.html`, `app/dist/`, `graph/`, `TODO.md`.
- Verify: `node tests/js/run.js`.
- Follow-ups: the old dialog stays until the owner answers T-134.

## 2026-12-19 Notes: one form, one list for places, layers, borders, routes and rivers (branch feat/ui-notes)
- What: the note dialog is gone for notes. One inline form (`t-ex-noteform`, `noteForm` / `noteFill` / `noteRead` in `actions.js`: language pills with "+N", shared date field, title, text, layer boxes for a place, red field + message, Esc and Cancel leave, focus in the form) and one list (`noteList`: language chips by count, sort, fold all, pages of 3, "Show more", edit and delete icons, none for a visitor). Layers, borders, routes and rivers share `lyNotes` / `lyNoteForm` / `lyDeleteNote` (`layers.js`); places use `exNoteForm` (`places.js`: edit inline, new note on the whole panel). The four per-tab note tool templates are replaced by `t-ex-noteact`. The dialog stays only for a new place (with its optional note, now the same form).
- Why: owner task "NOTES implementation worker" (frames s045, s046, s067, s068 to s071, s074, s083, s086, s098).
- Files: `app/index.html`, `app/css/explore.css`, `app/js/sidebar/{actions,places,layers,shapes,routes,rivers}.js`, `tests/js/ui-notes.test.js` (new, owner-approved in tools/domains.json), `tests/js/{browser,ui-layers,ui-borders,ui-rivers}.test.js`, `app/dist/`, `graph/`, `context/`.
- Verify: `node tests/js/run.js ui-notes`. By hand: add, edit and delete a note on a place, layer, border, route and river; log out and look for the icons.
- Follow-ups: the server has no place-note delete (the trash of a place note only says so); the delete-note confirm text of s068 / s069 is not in any frame; the form title and the confirm title use the shared blue sans style, the frames show dark serif; the frame's trash icon inside the edit form and the left accent bar are not built.

## 2026-12-01 Borders tab v4: fixes after the critic review of v2 (branch feat/ui-borders-v4)
- What: a colour change shows at once (ring on the swatch or on the custom circle); "+N", "Add to a layer" and the Year pill are drawn as in the frames; the date message wraps in its own track and never sits under the Year pill; hover, active and focus states for the Unknown | Exact | Approx. | Range track; both search fields are the shared field with its clear button; the pinned bar has the frame's top line and reaches the panel edges; one declaration per CSS selector; colours are `--bd-*` custom properties in one rule; the type markers come from `shIconSrc` (no markup parsed back with a regex); the kit pencil and hexagon replace two copies; the guard test works by function name and has a self-test.
- Why: `tasks/borders.md` ("Update 2026-12-01"), the owner's screenshots of v2.
- Files: `app/css/shapes.css`, `app/index.html`, `app/js/sidebar/shapes.js`, `tests/js/ui-borders.test.js`, `tests/js/browser.test.js`, `app/dist/`, `graph/`, `context/`.
- Verify: `node tests/js/run.js borders`. By hand: change a colour in an open card; open a new version form and enter year 0 at 360 px; hover the Unknown | Exact track.
- Follow-ups: not seen with daisyUI (offline here): the frame-against-screenshot comparison (item 5) and the 28 px, 36 px and 71 px sizes are not checked; `rounded-full` is a Tailwind class that no stylesheet defines, so every pill in the other tabs is a rounded rectangle too; the magnifier of the frames is missing in the shared search field; requests for the main agent: move the `bd-` icons into the kit sprite, the date-field rules into the shared CSS, one shared pinned bar in the `.foot` slot (Layers has the same fault).
- Update 2026-12-02 (owner's second round): the Year-format dropdown and the date block now use the Layers rules (the Borders-only copies are deleted; click outside closes it as in Layers); the Unknown | Exact track has no hover rule of its own; the type chips and the "N of M borders" line stay under the search field when a card is open (only the intro folds, v4 22); the search field is dressed as in s073 (cream, hairline, magnifier). Tests: `ui-borders` items 20 and 22. Not seen with daisyUI.
- Update 2026-12-02 (owner's third round): `fields.date` takes only a click on a menu item as a format pick (its root carries `data-fmt`, so a click on the Year button used to re-open the menu: it could not be closed, in the name Period editor of every form); `fields.js` owns one capture-phase listener that closes open `details.dropdown` on an outside click or Escape (Borders' `shWireMenus` and `lyGuardDate` calls removed; Layers keeps its own, harmless). The search field of the list was `flex:1` in a column and stretched into a blank box (`flex: none`). `li:hover b` of sidebar.css recoloured "unknown" in the open card (`--a-hover`, `--row-hover-bg` neutralised inside `.bd-item`). Tests: `ui-borders` items 23 to 25 (fail without the fixes). Not seen with daisyUI.
- Update 2026-12-02 (fourth round, first run with the real daisyUI 5.8.2 CSS via `AHM_DAISYUI_CSS`): hovering the open card made its cream background vanish (`#side .bd-item:hover { background: none }` outranked `#side .bd-open`); the rule is deleted (`--row-hover-bg: transparent` already stops sidebar.css). Test: `ui-borders` item 26 (fails with the old rule). All 22 borders tests, geometry included, pass with daisyUI.

## 2026-11-23 Shared foundation fixes after a browser check
- Fixed: daisyUI owns the class `.stack` (panel layout collapsed to 20 px): renamed `.pane`; `.label`, `.tabs`, `.badge` reset. Footer is the last item of the panel and hidden while a form is open. Date format popup (s47), name Period row Set / Edit / Done (s28), list row, note, form frame, confirm, toast, offline toast. Browser tests added.
- Files: `app/js/sidebar/` (components, datefield, placeform, period, layout, ui), `app/css/sidebar.css`, `app/index.html`, `tests/js/`.

## 2026-11-23 Shared foundation F2-F6 (branch feat/shared-foundation-tasks)
- What: Period/Moment footer in `#foot` (replaces the map time bar), `uiHistogram`, language pills and name cards, type pills, style editor, state blocks, chips, add button, accordion.
- Why: `docs/design-migration/`, `tasks/foundation.md`.
- Files: `app/js/sidebar/` (components, period, timebar, placeform, ui), `app/css/sidebar.css`, `app/index.html`, `app/dist/`.
- Verify: `node tests/js/run.js`; open the app: footer on every tab, drag the handles, time-travel button, name rows with pills.
- Follow-ups: "Known gaps" in `docs/design-migration/02-shared-components.md`. Not seen in a browser.

## 2026-11-12 — Place types are a dictionary (T-025, I-8)

- **What:** More tab → "Place types" (list with markers and counts; admins: add, edit, remove, live preview); the place form and the filter chips use the dictionary; the old `PLACE_TYPES` list is gone.
- **Why:** administrators must be able to add markers (iron mine, cedar forest, sword artefact) without a code change.
- **Files:** `app/js/sidebar/{ui,placeform,layers,routes}.js`, `app/index.html`, `app/css/sidebar.css`, `tests/js/sidebar.test.js`, `tests/js/lib/ctx.js`
- **How to verify:** `node tests/js/run.js`. By hand: as an administrator add "Iron mine" (pickaxe), then pick it in a place.
- **Follow-ups:** none.

## 2026-11-14 — Custom symbols for place types (T-025)

- **What:** Place types editor: symbol list ends with "Custom (SVG path)…"; the admin chooses an SVG file (button) and the paths, rectangles, circles, ellipses and polygons of it become the symbol (`svgToPath` in `placeform.js`); the path and box can still be edited under "Advanced" or a whole `<svg>` pasted there; Save stays off until the path is valid; live preview. The path limit is 20000 characters (real icons are long).
- **Review fixes (critic, PR #10):** type names (typed by administrators) are escaped with `esc()` everywhere they are printed (`layers.js` had two places without it; one also lacked the language); `svgToPath` refuses an SVG with a viewBox that does not start at 0 0 or with any `transform` and the form says why; a test keeps `typeLabel` out of HTML unescaped.
- **Why:** the list of 15 symbols is too small (iron mine, cedar forest, sword artefact, ...).
- **Files:** `app/js/sidebar/ui.js`
- **How to verify:** By hand (not checked in a browser here): add a type, pick Custom, paste an icon path, check the preview and the marker on the map.
- **Follow-ups:** `style.path` and `style.box` are an addition to `interfaces/I-8` (see `TODO.md` T-026).

## 2026-11-15 — Rivers tab (T-038)

- **What:** Rivers tab (same panel as Borders in a second mode: `shSetMode`), river search without records, "Follow a river" in the line tool, Width slider, river geometry in the Types admin.
- **Why:** owner, in the chat: rivers as their own entity with a tab, notes, a name search that saves nothing, and a section of a river by two clicks.
- **Files:** `app/js/sidebar/shapes.js`, `app/js/sidebar/layout.js`, `app/js/sidebar/admin.js`, `app/index.html`, `tests/js/browser.test.js`
- **How to verify:** `php tests/php/run.php`, `node tests/js/run.js` (browser test "the Rivers tab ...", `riverSection` tests, `shape:` and `type:` river rows of `tests/fixtures/rules.json`).
- **Follow-ups:** the OpenStreetMap search and a click on a river of the real base map were not tried with live data.

## 2026-11-15 — Rivers tab fix: a dictionary without a river type (T-038)

- **What:** the shape form says "Choose a type" instead of failing when no type chip is selected; river search keeps only waterway results (not villages or boundaries with the same name).
- **Why:** owner's screenshot: "can't access property dataset" on Save in the Rivers tab, because the live types.json had no river type and the type chips were empty.
- **Files:** `app/js/sidebar/shapes.js`
- **How to verify:** `php tests/php/run.php`, `node tests/js/run.js`.
- **Follow-ups:** none.

## 2026-11-15 — Rivers tab: critic fixes (T-038)

- **What:** a click is recorded as dropped from the line only when it got a river section; the section message names the river; leaving the tab while drawing cancels the drawing; the follow option defaults on only the first time.
- **Why:** critic review of the PR: the fallback straight line lost the clicks; a near river could be taken for the wrong one; the tab could show the wrong list while drawing.
- **Files:** `app/js/sidebar/shapes.js`, `tests/js/browser.test.js`
- **How to verify:** `node tests/js/run.js` (browser test: a leg with no river keeps its clicks).
- **Follow-ups:** none.

One entry per change, newest last: date, what, why, files, how to verify, open follow-ups. Only the sidebar domain appends here (DOMAINS.md, rule 7). The history before 2026-11-06 is in the legacy `AGENT_CHANGES.md` (entries #1-#26), which is now read-only.

---

## 2026-11-06 — #1 The sidebar passes the search options to `run()`; fix: details clicks in the layer list

### What
- `sidebar/ui.js`: `searchOptions()` builds `{ q, lang, sort, period }` from the sidebar fields; `update()` and "Fit map" call `run(searchOptions())` (proposal 001).
- Bug fix `sidebar/layers.js`: a click on a button inside the open layer's details (for example "Choose places") also reached the layer list's own click handler after the details had been re-rendered; the handler no longer found `#lyDetail` among the ancestors of the detached button and called `lyToggleFilter("editplaces")`, which threw a TypeError (visible only in the console). The handler now asks `event.composedPath()`. It was found by the updated browser test.

### Verify
`node tests/js/run.js`.

---

## 2026-11-07 — #2 Sidebar publishes selected place and layer changes to AHM.state (task 003)

### What
- `sidebar/ui.js`: wherever `cur` is set (show, closeDetail, editPlace), also `AHM.state.set('selected', cur ? cur.id : null)`. The sidebar never reads `selected` back.
- `sidebar/layers.js`: after in-place changes to the `lyState` sets or staged members (`lyToggleFilter`, `lyClearFilters`, `lySet` cleanup of deleted layers, `lyStartEdit`, `lyStopEdit`, `lyToggleMember`), call `AHM.state.patch('layers', {})` so listeners see `state:layers`.

### Why
Task 003 / I-6: the map (and others) read shared selection and layer filter state from `AHM.state`, not from sidebar internals.

### Files
- `app/js/sidebar/ui.js`
- `app/js/sidebar/layers.js`
- `changes/sidebar.md`

### Verify
`node tests/js/run.js` (includes the gated "sidebar publishes: …" tests in `tests/js/layers.test.js`).

### Open follow-ups
None for this task. Known violation 1 in INTERFACES.md closes when task 002 is also merged.

## 2026-11-14 — #3 T-027: notes in the cards of borders and routes
**What:** `sidebar/layers.js`: new `lyOwnerNotesHTML(id, lang, attr)` (the notes block of a card, edit buttons for editors); `lyOpenNoteDlg(owner, note, what)` takes any object with `id` and `names` and names what the note is about; after saving, the border and route cards are drawn again. `sidebar/shapes.js` and `sidebar/routes.js`: the card shows the block and handles `addnote` and `editnote`. Tests: `tests/js/layers.test.js` (2, "shape notes").
**Why:** the owner asked for notes on routes and borders (T-027). The note dialog and the data are those of layer notes.
**Verify:** `node tests/js/run.js "shape notes"`, then the whole run.
**Follow-ups:** the search field of the Borders and Routes lists does not look into notes; the Explore view does not show them.

## 2026-11-14 — T-021: the Routes tab (written afterwards; the work is of 2026-11-11, commits `b0b76d2`, `571630d`, `2f38036`)

- **What:** new `app/js/sidebar/routes.js` (the Routes tab: list with type filter, card, "Find a path" between two places, add and edit form, drawing on the map first, optional roads by OSRM); `app/index.html` (tab button, `#tab-routes`), `app/css/shapes.css`, `app/css/sidebar.css`, `sidebar/ui.js`, `sidebar/shapes.js`, `sidebar/layers.js` (small changes so borders and routes share the form and the layers).
- **Why:** the owner wanted historical routes between places; it was merged without a change-log entry (T-021).
- **Files:** `app/js/sidebar/routes.js`, `app/js/sidebar/{ui,shapes,layers}.js`, `app/index.html`, `app/css/{shapes,sidebar}.css`.
- **How to verify:** `node tests/js/run.js`; in the app open the Routes tab, draw a route on the map, save it, then use Find a path.
- **Follow-ups:** no test covers the sidebar part (the `rt*` functions need the page DOM and the map); only the pure rules behind it are tested (`tests/js/routes.test.js`). Not verified now: the map canvas.

## 2026-11-14 — #4 T-035: `sidebar/ui.js` split into five files
**What:** `app/js/sidebar/ui.js` (1152 lines) is now `layout.js` (shared sidebar state, tabs, collapse, the details dock, resizing), `places.js` (filters, result list, selected point, place details, long notes), `actions.js` (directions, point-card actions, geocoder search, add / edit a place or a note), `admin.js` (dictionaries of languages and of place types) and `ui.js` (events from the map, start-up). The lines are moved as they were: no function, name or behaviour changed (the multiset of lines is the same, apart from five header comments). `app/index.html`: the five files load in this order, where `ui.js` was; `ui.js` stays last because it starts the app. `tests/js/layers.test.js` loads the five files where it loaded `ui.js`. `tools/context.json` and `docs/04-project-structure.md` list the files.
**Why:** the owner asked for a refactoring of `ui.js` in its own PR and chose 4–5 files. All files are classic scripts in one global scope, so a name keeps working across files as long as the file that runs code at load time loads after what that code uses.
**Verify:** `node tests/js/run.js 2>&1 | tail -15`; `node tools/build.js --check`; the page loaded in Chromium from `app/js` and from `app/dist` shows no new console errors.
**Follow-ups:** `places.js` (430 lines) and `actions.js` (255 lines) can still be cut by topic (long notes; add / edit dialogs); `layers.js` (691 lines), `shapes.js` and `routes.js` are the next largest. Not changed on purpose: names, duplicated code between `shapes.js` and `routes.js`.

## 2026-11-14 — T-036: the Types editor adds line and area types

- **What:** `app/js/sidebar/admin.js`, `app/js/sidebar/ui.js`, `app/index.html`: More → "Types" lists all types (place, line, area, with the number of places or shapes that use each) and has three add buttons; the form of a line type has pattern, width, opacity and "One way"; of an area type pattern, width, opacity and fill; `tySet` and the start call `setShapeTypes`, so the Borders and Routes tabs follow at once.
- **Why:** T-036; the owner decided in the chat (T-034) that line and area types are dictionary types.
- **Files:** `app/js/sidebar/admin.js`, `app/js/sidebar/ui.js`, `app/index.html`.
- **How to verify:** More → Types as an administrator: add a line type, then add a route of that type in the Routes tab. Not verified: the page in a browser; no test covers the editor form (T-029).
- **Follow-ups:** none.

## 2026-11-16 — T-040: the time bar

- **What:** a "Time" button and a bar over the map (play / pause, slider over the earliest and latest date of the places and shapes, date field, speed 1 to 500 years per second, "Show undated", "Off"), `app/js/sidebar/timebar.js`. A chip "Time: <year>" among the active filters. Places and shapes outside their life are not listed or drawn; the "only possible" ones get `faded`.
- **Why:** T-040. **Files:** `timebar.js`, `places.js`, `shapes.js` (opacity x 0.35 when faded), `app/index.html`, `app/css/sidebar.css`, `tests/js/sidebar.test.js`.
- **Verify:** `node tests/js/run.js "time bar" --no-browser`. NOT seen in a browser (see docs/14).

## 2026-11-17 — T-057: select rivers
- **What:** Rivers tab: "Select rivers" block (rectangle, area name, only fully inside, list with remove, Clear, Show only these, Zoom to the selection); `sh.rsel` holds the selection; `shPush` hides the others while "Show only these" is on.
- **Why:** T-057. **Files:** see `changes/map.md` (same item). **Verify:** `node tests/js/run.js river --no-browser`. **Follow-ups:** T-064, T-065.
## 2026-11-16 — T-041: versions of a border or river in the sheet

- **What:** the sheet lists "Other versions" (chips, click opens that version) and has the button "Add version for another time": the form (names, type, dates) opens with a copy of the shape; Save creates it with the same `series` (the original joins the series first when it had none) and, when ticked, ends the previous version the day before. Each version can be edited and deleted alone (the normal buttons). Routes have their own card (`routes.js`): NOT done there yet.
- **Files:** `app/js/sidebar/shapes.js`. NOT seen in a browser.

## 2026-11-16 — Fix: "Add version for another time" failed with `crypto.randomUUID is not a function`

- **What:** `app/js/sidebar/shapes.js`: new `shNewUuid()` (v4 UUID from `crypto.getRandomValues` when `crypto.randomUUID` is missing); the `addversion` action uses it for a shape without a series.
- **Why:** `crypto.randomUUID` exists only in a secure context (https or localhost). On a plain-http forum the button threw and the form did not open.
- **Files:** `app/js/sidebar/shapes.js`, `tests/js/layers.test.js` (1 test), `app/dist/`.
- **How to verify:** `node tests/js/run.js "shNewUuid"`. Chromium, `randomUUID` removed: the button opens the "New version" form without a page error.

## 2026-11-17 — A new version of a border in one go (T-041 simplified)

- **What:** `app/js/sidebar/shapes.js`. The button "Add version for another time" is now "New version…". It opens the outline of the open shape in the drawing tool at once (mode `version`, banner "New version: move the points", button "Next: dates"); Next opens the form (titled "New version of “name”", names, type, look taken over, only the dates are new); Save creates the second version and joins the first to the series. The first version is not changed. Cancel in either step returns to the first version. An outline the tool cannot edit (several parts) skips the drawing step. The sheet now lists ALL versions in time ("Versions in time (n)") with the open one marked. New: `shStartVersion`, `shVersionChips`, `shVersionHint`; `shStartDraw(kind, existing, version)`.
- **Also:** the server error `unknown border type` now names the type (`service/store.php`, `dev/save-handler.js`); parity case in `tests/fixtures/rules.json` tightened.
- **Why:** the old way needed five steps (add, copy saved with the same outline, find it in the list, edit, save) and did not show that the copy is a version.
- **Files:** `app/js/sidebar/shapes.js`, `service/store.php`, `dev/save-handler.js`, `tests/js/browser.test.js` (2 scenarios), `tests/fixtures/rules.json`, `app/dist/`.
- **How to verify:** `node tests/js/run.js browser`. NOT verified: the real drawing tool on the real map (MapLibre is a stand-in in tests): moving points with the mouse.

## 2026-11-17 — T-063: a new version of a route in one go

- **What:** `app/js/sidebar/routes.js`. The route card has "New version…" (next to "Edit path"): it opens the path in the drawing tool (mode `version`, banner "New version: move the points", button "Next: dates"); Next opens the route form titled "New version of “name”" (names, type, direction and look taken over, only the dates are new; "End the previous version the day before" is ticked when the first has no end); Save creates the second version and joins the first to the series (`series` made now when it has none). Back to the map returns to the drawing step with the path kept. Cancel returns to the first version, which is never changed. The card lists "Versions in time (n)" with the open one marked: `shVersionChips(s, act)` of `shapes.js` is shared with borders. `rtCreate(body, close)`; `rtStartDraw` takes the pending points before the route's own line.
- **Why:** owner: the same simple flow as for borders (T-041 simplified).
- **Files:** `app/js/sidebar/routes.js`, `app/js/sidebar/shapes.js`, `tests/js/browser.test.js` (1 scenario), `TODO.md`, `app/dist/`.
- **How to verify:** `node tests/js/run.js browser`. NOT verified: the real drawing tool (stops, "follow roads") on the real map; the stand-in hands back a moved path.

## 2026-11-17 — T-046: certainty and sources in forms, sheets and filters

- **What:** `placeform.js` (`evidenceHTML`, `evidenceFormHTML`, `evidenceRead`, `evidenceAddSource`, "New source" inside the form); the place and border sheets show certainty, radius and sources (links only for http(s)); the place and border forms save them; Filters has Certainty and Source chips (places list and map). Features sent to the map carry `certainty` and `radius_m`.
- **Not done:** borders, rivers and routes lists are not filtered; the route card has no fields (T-068). NOT seen in a browser.

- T-046 merge with master (2026-11-17): the certainty and sources fields of the border form are now inside `#shForm` in the version form too (T-041 had closed it early, so Save failed with "Cannot read properties of null"); the existing browser test of a new border version covers it.

## 2026-11-17 — T-043: names over time in the forms and lists

- **What:** `pfRowDated` / `pfReadNames` (`placeform.js`): each name row of the place, border and route forms has "Period of this name" (from, to); list rows of places and borders say "also called …" when an old name matched the search.
- **Files:** `placeform.js`, `shapes.js`, `routes.js`, `places.js`, `tests/js/browser.test.js` (1 scenario: the place form). Seen in headless Chromium: the place form only; NOT seen: border and route forms, the map label with the slider.

## 2026-11-23 — F3/F4 start: shared components file (tasks/foundation.md)

- **What:** new `app/js/sidebar/components.js` (loaded after `datefield.js`): the interface of the shared components in one comment, `uiDateEditor` (html, read, check, safe, wire, preview over the existing `dfHTML`/`dfRead`/`dfSafe`/`dfWire`), and `uiDateFormatGroups()` (the format menu of prototype s47). The 8 formats of the prototype are exactly the 8 `DATE_FORMATS` ids of `dates.js`, so the stored model does not change.
- **Why:** the screen tasks need one interface to build on; no screen uses it yet, so nothing changes on screen.
- **Files:** `app/js/sidebar/components.js`, `app/index.html`, `app/dist/`, `graph/`, `tests/js/sidebar.test.js` (3 tests, "foundation F3").
- **How to verify:** `node tests/js/run.js "foundation F3"`.
- **Follow-ups:** the new date field layout (segmented mode, format chip, CE | BCE toggle, preview line), F5 (Period and Moment footer), F6 (name, type, style) and `periodField`, `nameList`, `typeSelect`, `styleEditor` are not built.

## 2026-11-23 — F2: app shell, brand header and icon tabs (tasks/foundation.md)

- **What:** brand header (logo, title, subtitle) above the tabs; each tab is an icon over its label with an underline bar on the active one (prototype s1); the tab click uses `closest('[data-tab]')`, because the click can land on the icon or the label; tab rules in `sidebar.css` use the prototype tokens.
- **Why:** the shell is the first thing every screen task builds under.
- **Files:** `app/index.html`, `app/js/sidebar/layout.js`, `app/css/sidebar.css`, `app/dist/`, `graph/`, `tests/js/sidebar.test.js` ("foundation F2", 2 tests).
- **How to verify:** `node tests/js/run.js "foundation F2"`; open the page next to `docs/prototype/png/s1.png`.
- **Not done:** loading, error and read-only states; daisyUI classes on buttons, sheets and inputs (CDN blocked in the sandbox, never looked at). Screenshot of the page at 400 px compared with s1 by eye only.

## 2026-11-23 — F4: the date field in the layout of the prototype (tasks/foundation.md)

- **What:** `dfHTML`/`dfWire` (`app/js/sidebar/datefield.js`) draw the field as in prototype s47 and s48: a segmented control Unknown | Exact | Approx. | Range; the format as a rounded select grouped Full date, Month, Year and coarser; From and To labels for a range; a CE | BCE toggle on every year; a serif preview line with the date as stored, or the reason it cannot be saved in red. The mode and era selects stay in the markup (visually hidden, class `sr`) as the value holders, and the buttons set them and fire `change`, so `dfRead`, every caller and the browser tests are unchanged. The period filter still offers Any and Exact only.
- **Why:** one date field for places, notes, layers, names, routes and borders.
- **Files:** `app/js/sidebar/datefield.js`, `app/js/sidebar/components.js` (format groups now come from datefield.js), `app/css/sidebar.css`, `app/dist/`, `graph/`, `tests/js/sidebar.test.js` (5 tests, "foundation F4").
- **How to verify:** `node tests/js/run.js "foundation F4"`; open any place form beside `docs/prototype/png/s48.png`.
- **Not done / known:** the format menu is a native grouped select, not the popup of s47; switching to Range shows the red "must be a whole number" line at once, before the second date is typed. Checked by Chrome screenshot and clicks on a demo of three fields, not on every screen that uses the field.

## 2026-12-10 T-070 Green baseline: fix the 7 failing JS tests
- All 7 failures were stale tests of removed markup; no app code changed. Also fixed lint errors that only CI showed (eslint). Files: tests/js/{browser,ui-layers,sidebar,search}.test.js. Verify: node tests/js/run.js.

## 2026-12-10 T-071 Delete dead sidebar code
- Removed functions with no caller, the unused ui* helpers of components.js, the second offline/online toast listeners, and their tests. Verify: node tests/js/run.js.

## 2026-12-10 T-072 One date block, with the look of the Explore PERIOD filter
- Filters and note dialogs now use fields.date; datefield.js and the per-tab date CSS are deleted; one look from the Explore PERIOD filter. Verify: node tests/js/run.js.

## 2026-12-10 T-073 One helper for opening and closing menus
- The three outside-click/Escape closers are one (closeMenus in kit.js). Kept <details> dropdowns instead of rewriting to popover: less change. Verify: node tests/js/run.js.

## 2026-12-10 T-074 Type filter chips: reuse the Explore ones
- One chip (exChip) for Explore, Borders and Routes. Verify: node tests/js/run.js.

## 2026-12-10 T-078 One note form
- Both note openers and savers share noteFill and noteRead; no redesign. Verify: node tests/js/run.js.

## 2026-12-10 T-075 "Add to layer": reuse the Routes button
- One "Add to a layer" button (fields.addToLayer, the Routes look) in Explore, Borders, Rivers and Routes; layer chips unchanged. Verify: node tests/js/run.js.

## 2026-12-10 T-076 Colour and look editor: reuse the Routes one
- One swatch row and one Look block (fields.swatches, fields.look), the Routes look, in Routes, Borders, Rivers, Layers and the More style editor; extra fields kept. Verify: node tests/js/run.js.

## 2026-12-10 T-077 Note display: reuse the Explore one
- One note component (fields.note) with the Explore look in Explore, Layers, Borders, Routes and Rivers; each tab keeps its own note tools. Verify: node tests/js/run.js.

## 2026-12-10 T-080 Same component, same look
- "Add to a layer" button no longer takes daisyUI colour classes; one "Add note" button (Explore look); the name-period date block is no longer compacted by the period row rules. Files: index.html, shell.css, explore.css, layers.css, shapes.css, sidebar.test.js.

## 2026-12-11 T-081 refactor: one look for the date format menu and the +N picker in every tab
- The three copies of the menu CSS (Explore, Borders, Layers) are one block in shell.css; a browser test compares the date block, its menu and inputs across the place, border and layer forms. Verify: node tests/js/run.js.

## 2026-12-11 T-082 refactor: one pinned bar for Save | Cancel and Add buttons in every tab
- One .ahm-pin (shell.css) replaces bd-pin, ly-pin, rt-pin, rv-pin and the three .ahm-bar rules; dialogs use it flat; Borders no longer moves buttons out of the form bar. Cross-tab test compares the bottom button. Verify: node tests/js/run.js.

## 2026-12-11 T-083 refactor: one visibility control (the Layers one) in Layers, Borders, Rivers and Routes
- fields.tri replaces the Layers radio group and the bd-eye / rt-eye checkboxes; Borders, Rivers and Routes offer Show | Hide (no Only: there is nothing for it to mean there). Verify: node tests/js/run.js.

## 2026-12-11 T-084 refactor: one layers section (the Explore one) in Explore, Routes, Borders and Rivers
- fields.layerSection: title, chips with x, Not in any layer, dashed Add to a layer. Routes, Borders and Rivers can now also take an item out of a layer. Verify: node tests/js/run.js.

## 2026-12-11 T-085 refactor: one names editor look and one Add another name button in every form
- The names editor and its pills are one block in shell.css (Explore, Borders, Routes, Rivers, Layers, dialogs); Routes, More and Layers use the same Add another name / Add a description button; the cross-tab test now compares them. Verify: node tests/js/run.js.

## 2026-12-11 T-086 Old classes deleted
- Checked the source for the old Add note, Add to a layer, bar, eye and date classes: none are left (only unused icon symbols).

## 2026-12-11 T-087 One pencil, one trash, one icon button, one accent line
- Every pencil and trash is the Routes pencil / Explore trash in an Explore icon button (Borders edit-shape uses the Routes path icon); open cards use the straight Explore accent line; Routes list reset no longer strips the padding of the shared menus. Cross-tab test now includes the Routes form. Verify: node tests/js/run.js.

## 2026-12-11 T-088 refactor: one edit view (the Borders one) for places, routes, layers and borders
- Routes and Layers edit an existing item inside a card with the list-row header and a blue Edit title (t-editcard); Explore keeps its card but with the same header and title; all edit titles share one style; name-row remove buttons are one colour. Verify: node tests/js/run.js.

## 2026-12-11 T-089 refactor: one search field (the Explore box) in every tab
- Routes, Layers (two), Rivers and the Borders OSM search use searchField(): magnifier, input, clear button; ids, handlers and the required state are kept. A test fails if a search input is written by hand. Verify: node tests/js/run.js.

## 2026-12-11 T-091 fix: Save | Cancel always at the bottom, no timeline in Layers, menus never cut, room between chips
- The form bar is pinned to the bottom of the panel (absolute against .pane) in every tab; the timeline is hidden in Layers and while a form is open; the accent line is an inset shadow so menus are not clipped by cards; a dropdown opens upward when it would be cut (kit.js fitMenu); gaps between wrapped chips and under chips. A browser test covers bar position, timeline and gaps. Verify: node tests/js/run.js.

## 2026-12-11 T-092 fix: one item hover, one layers menu, straight accent line, names without Period where none exists, shared look rows in More
- Every list item (Explore, Borders, Rivers, Routes, Layers) has the same hover; one Add to a layer menu (own item class, grey dot for a layer without colour); the accent line is a straight bar again (a clipped stripe, no overflow hidden) and the form bar is fixed to the panel; layers, types and categories have no Period row on names; Collapse all is a text link; the More style editor and overlay rows reuse the Look rows and the colour circle; Find a path and More cards use the item header; More add buttons use the dashed button. Verify: node tests/js/run.js.

## 2026-12-11 T-093 fix: one dropdown for every select, one form bar, open cards stay open, confirm as a popup, narrow panels
- Every select is the grey dropdown (Layers category, certainty, languages, relief...), Add to a layer uses it too; language menu labels fixed at the source (no per-tab helper); the form bar stays inside the form and is the one pinned bar in every tab; Explore keeps its open card when you change tab; Routes and Layers cards unfold in the list like Borders; the third tool of the place card is gone; no hand on open cards; the confirm popup no longer hides the page behind a grey layer; the date menu fits a narrow panel; tabs and header do not overlap in a narrow panel. Verify: node tests/js/run.js.

## 2026-12-19 Notes: form look fixes
- Fields in forms no longer draw a focus ring (the border colour shows the focus); the language and type pills show no ring either.
- The title and text fields of the note form fill the row (daisyUI v5 gives `.input` 20rem).
- The date format menu opens over the card edge again (card with its own rounded left border while the note form is open); no extra space is added below it.
- The hidden native select of a custom menu (`select.ahm-native`) stays 1px wide: the Borders edit form no longer scrolls sideways.

## 2026-12-20 Notes: more look fixes
- No focus ring on any text field, textarea or select (border colour only).
- Note form card: blue edge drawn like the other cards; the date menu still floats over the card edge.
- The pinned Save | Cancel room is under the open card (scroll box), not inside it: no big gap in Borders, Routes, Rivers, Layers.
- The type "+N" menu shows the name once.
- Layers: choosing a date mode in a note form no longer closes it (the list read the radio as the layer's mode).

## 2026-12-20 Notes: tabs and menus
- Changing tab while an Explore form is open: the form is kept but shown only on the Explore tab (its Save | Cancel bar too); the other tab shows its own list and card, also in full mode.
- The Certainty "+N" menu shows the name once (like the type menu).

## 2026-12-20 Notes: panel scroll and one focus look
- `#side` is `overflow: clip`: a focus or scrollIntoView inside can no longer push the header and the tabs out of sight.
- One focus look for every field (text, number, textarea, select, daisyUI wrappers): no ring, no shadow, blue border. It also covers the year field, whose own border rule in shell.css blocked it.

## 2026-12-20 Notes: new note inline, delete question, and found bugs
- A new place note opens inline in the card like an edit (no full-panel takeover).
- Deleting a note asks in a small bar under the note (`t-ex-ndel`, `noteAsk`), not in a modal; the text names the owner.
- Borders type chips no longer vanish: `rvListState` hid `#shTypes` in every mode of the shapes tab.
- A menu that cannot open upward scrolls inside itself (`fitMenu` in kit.js); the panel no longer scrolls when the Year menu opens. An upward menu is placed above its button everywhere.
- The card body never scrolls sideways; the pinned-bar room is under `.ahm-editcard` cards too (Layers, Routes forms).
- Marker icons are centred in their tiles; the language filter shows one or two extra languages as chips instead of a "+N" picker.

## 2026-12-20 (round 4)
- Layers: the Add bar sits flush (`#tab-layers --bleed-b: 16px`); the colour block is the shared look row (`.ahm-lookrow` + `.ahm-colours` + custom colour circle).
- Language filter: one row only; chips that do not fit go to the "+N" picker (`fields.langFilter`, `pillFit`).
- Icon buttons (`.ex-ib`): one focus look (tint, no clipped ring). Tab tiles (`.mr-tile > img`): icon centred.
- Date format menu (`kit.fitMenu`): looks at every clipping ancestor (tab body, dock, card), so it is not cut in inline, dock or full mode.

## 2026-12-20 (round 5)
- List bars (Add border/river/route/layer, Finish, Close...) are `position: fixed` like the form bars; `.body` keeps 84px clearance (sticky left them floating with rows under them).
- Borders/Rivers: an open form waits per tab (`sh.park` in `shSetMode`) and returns on re-entry; Rivers no longer shows "Add border"; the type chips come back on Borders after a Rivers visit (`shRenderTypes` sets `hidden`).
- `.ex-ib`: no focus tint or ring.

## 2026-12-21
- Icon buttons (`.ex-ib`): the hover box is back and drawn whole. The Explore card clipped its left edge (`.ex-b` overflow); inline cards no longer clip there, dock/full get 6px side padding.
## 2026-12-11 T-094 fix: panel reopens at its width, rail keeps its logo, tabs keep their open cards, one confirm bar, base map tiles keep their size
- My pinned-bar code overwrote --side-w, the width variable of the layout: after a collapse the panel reopened at 60 px (now --pin-w); the 280 px minimum of the header pushed the logo out of the rail (now only while open); Borders and Rivers each keep their open card; dialogs.confirm is a bar pinned at the bottom of the panel, the same as Delete this river (the modal dialog is gone); the base map tiles wrap instead of shrinking. Verify: node tests/js/run.js.
