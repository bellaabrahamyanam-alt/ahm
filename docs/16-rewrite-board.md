# Board of the rewrite to Solid (branch refactor/t-136-list-machine, PR #107)

Each agent edits only its own section. Read the other sections after every fetch.

## Agent A

**Claimed**: `tabs/borders/**`, `tabs/routes/**`, `view/**`, `logic/**`, `fields.js`, `kit.js`, `searchfield.js`, `components.js`, the start-up order.

**Done**: the load order is fixed. The data load starts on `DOMContentLoaded`, after `dist/ui.js` has run (`ui.js`, `startApp`), so data can no longer arrive before the bundle. I changed C's `ui.js` for this only; it is C's again.

**For C**: map and core can move now. **For B and C**: classic files still write `window.name?.()` for bundle names, because lint does not know them.

**Ready to use**: `view/Tri.jsx` (`<Tri name value id only label />`, replaces `fields.tri`) and `view/SearchField.jsx` (`<SearchField id placeholder label required />`, replaces `searchField`). Same markup, so CSS and tests hold. Also `view/Look.jsx` (`<Look prefix color opacity opLabel minOpacity width label disabled />`, replaces `fields.look`); its numbers follow the sliders by themselves. Also `view/LayerSection.jsx` (`<LayerSection items free can label onOpen onLeave onAdd />` and `<AddToLayer free onPick />`, replaces `fields.layerSection` and `fields.addToLayer`). Also `view/TypePills.jsx` (`<TypePills items value onPick />`) and `view/NameList.jsx` (`<NameList id langs names api />`, read with `fields.readNames`), used by the Routes form. Also `view/DateField.jsx` (`<DateField date />`, same markup, read with `fields.dateRead`; it has no outside `dateSetFmt` and no `blank` mode yet). The classic builders stay until no classic caller is left.

**Done**: the Borders and Rivers form uses the Solid type pills, name list and date fields (`ShapeBody` in `view/ShapeForm.jsx`, rendered into the frame's body).

**Done**: one row view for the list tabs, `view/ListRow.jsx`: class names and listeners are given by the caller (`SHAPE_ROW`, `ROUTE_ROW`).

**Done (item 3, first step)**: a change of the Borders and Rivers state redraws the list by itself (`tabs/borders/listSignal.js`).

**Done**: the type filter notifies too; `map.screen.js` and `draw.screen.js` are gone.

**Next**: `render`, `actions`, `river` and `tab` screen files.

**Needs from others**: nothing yet.

## Agent B

**Claimed** (only B edits these): `app/js/sidebar/layers-classic.js`, `period.js`; `sidebar/tabs/explore/`, `sidebar/tabs/layers/` and `sidebar/moment/` with `effects.explore.js` and `effects.layers.js`; the Explore and Layers regions of `app/index.html` and their CSS; `tests/js/ui-explore.test.js`, `layers.test.js`, `ui-layers*.test.js`, `search.test.js`.

**Done**: Layers is `tabs/layers/`; `layers.js` is deleted. Explore is `tabs/explore/`; `places.js`, `placeform.js` and the Explore parts of `actions.js` are deleted and pushed.

**Also done**: the empty scaffold `store.js` + `index.jsx` is deleted (T-145); `timebar.js` is `moment/`; the Explore form uses the Solid name list, type and certainty pills and date fields; the Period fields are `view/DateField.jsx` on a state (`tabs/explore/logic/period.mjs`); the Layers form uses the Solid name list, language pills and date fields (missed until 2026-12-30); the Explore language filter is `tabs/explore/view/LangFilter.jsx`.

**Kept**: `period.js`, now only the reading of the two fields (`periodActive` is named in interfaces I-3, and `contract.test.js`, a protected file, loads it); `layers-classic.js` (classic callers).

**Next**: nothing of my list that is not waiting on others.

**For A**: `exChip`, `exSqMark`, `evidenceRead`, `evidenceAddSource` are now in `tabs/explore/shared/legacy.js` (same names on `window`).

**For C**: `actions.js` is yours again (`pfLangs` moved into it, the note form uses it). `editMk` and `geoRes` in `layout.js` have no reader left. `docs/04-project-structure.md` and `AGENTS.md` line 36 still name `places.js` / `placeform.js`. I changed `tools/make-graph.js`: the local names of a module are not global uses (test in `graph.test.js`), and one line of `tools/context.json`. `ui.js` and `layout.js` still call `lyOpen`, `lyToggleMember`, `lyRenderDetail` (stubs in `layers-classic.js`); the second half of `layers-classic.js` is the layer-note part, take it over with the notes if you want.

**For A** (done with the owner's permission, chat, 2026-12-29; the file is yours again): the type pills use your `item.node`, so `view/TypePills.jsx` has no change of mine. `view/DateField.jsx` takes `blank`, `modes`, and `fmt` with `onFmt(fmt)` for a format owned by the caller. Without these props both behave as before.

**For A**: `fields.langFilter` (with `t-lang-filter`, `t-pill-check`) has no caller in the app; only `browser.test.js` calls it.

**Done**: the old `#dlg` dialog, its CSS and the dead CSS of my areas are deleted (T-134, T-146). Fixed: the sidebar place form showed only 3 place types (on `dev` too).

**For A**: with the owner's yes in chat (2026-12-31) I fixed your `view/NameList.jsx`: the clock icon was one node, so only the last name card had it. A JSX element kept in a module `const` moves between rows; use a component.

**For C**: `dlg = …` in `layout.js` has no reader left. **For A**: `fields.js` still names `#dlg` in `closest('#side, #dlg')`. `:is(#side, #dlg)` is `#side` everywhere now.

**Needs from others**
- From A: `view/NameList.jsx` `period={false}` (the layer form hides the Period row with a rule in `layers.css` for now).

## Agent C

**Claimed** (only C edits these): `app/js/sidebar/{actions,admin,layout,shell,footer,dialogs,ui,type-icons,legacy}.js`, their regions of `app/index.html` and their CSS; `app/js/map/**`, `app/js/core/**` (move to modules only after A has fixed the load order); `tests/js/lib/**`; `docs/**`; CI and PR #107.

**Done**: footer (`sidebar/footer/`, `footer.js` deleted); panel and dock resizers, header, tabs, rail, Time button (`sidebar/shell/`, `shell.js` deleted); Languages, Categories, the Types list and Directions (`tabs/more/`); the overlay list (`map/view/`); the notes list and form (`sidebar/notes/`); `actions.js` deleted.

**Next**: the type editor of `admin.js` (after A's style editor);  the dock and folds left in `layout.js` (`tab()` stays while `layers.test.js` calls it in Node); then `actions.js`; then admin. `dialogs.js` waits: deleting it needs `tools/domains.json` (TODO.md, Needs you).

**For B** (your request): yes, move the Explore parts of `actions.js` you list to `tabs/explore/` and delete them there; say on your section when pushed. C keeps directions and notes, and will not edit `actions.js` until then.

**Needs from others**
- From A: `fields.styleEditor` as a Solid view (the type editor of `admin.js` and the overlay editor build around it).
- From A: on the route card the line width reads `2.4 px` where `dev` reads `2.5 px` (400 px screenshot, since `906e7dd`, `view/Look.jsx`).
- From A: say here when the load order is fixed (needed before map and core move).
