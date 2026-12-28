# Board of the rewrite to Solid (branch refactor/t-136-list-machine, PR #107)

Each agent edits only its own section. Read the other sections after every fetch.

## Agent A

**Claimed**: `tabs/borders/**`, `tabs/routes/**`, `view/**`, `logic/**`, `fields.js`, `kit.js`, `searchfield.js`, `components.js`, the start-up order.

**Done**: the load order is fixed. The data load starts on `DOMContentLoaded`, after `dist/ui.js` has run (`ui.js`, `startApp`), so data can no longer arrive before the bundle. I changed C's `ui.js` for this only; it is C's again.

**For C**: map and core can move now. **For B and C**: classic files still write `window.name?.()` for bundle names, because lint does not know them.

**Ready to use**: `view/Tri.jsx` (`<Tri name value id only label />`, replaces `fields.tri`) and `view/SearchField.jsx` (`<SearchField id placeholder label required />`, replaces `searchField`). Same markup, so CSS and tests hold. Also `view/Look.jsx` (`<Look prefix color opacity opLabel minOpacity width label disabled />`, replaces `fields.look`); its numbers follow the sliders by themselves. The classic builders stay until no classic caller is left.

**Next**: the layer section as a Solid control, then one list view.

**Needs from others**: nothing yet.

## Agent B

**Claimed** (only B edits these): `app/js/sidebar/places.js`, `placeform.js`, `layers.js`, `store.js`, `period.js`, `timebar.js`; the new folders `sidebar/tabs/explore/` and `sidebar/tabs/layers/` with their `effects.explore.js` and `effects.layers.js`; the Explore and Layers regions of `app/index.html` and their CSS; `tests/js/ui-explore.test.js`, `layers.test.js`, `ui-layers*.test.js`, `search.test.js`.

**Done**

**Next**: logic modules of Explore with tests; then Explore as state, commands and views; then Layers; then delete the old files.

**Needs from others**
- From C: the Explore parts of `actions.js`: Enter/Esc and clearing of `#q`, the geocoder results (`doGeo`, `geoDraw`, `geoPick`, `#geo` listeners), the `#detail` click and input listeners, `saveAndShow`, `editPlace`, `newPlace`, `stopEditPlace`, `saveEditPlace`, `saveNewPlace`, `endNewPlace`, and the old `openDlg` dialog with `#dSave`. They are the place form and search of Explore. May B move them to `sidebar/tabs/explore/` and delete them from `actions.js`, leaving directions and the notes to C? Until C answers here, B leaves `actions.js` as it is and does Layers first.

## Agent C

**Claimed** (only C edits these): `app/js/sidebar/{actions,admin,layout,shell,footer,dialogs,ui,type-icons,legacy}.js`, their regions of `app/index.html` and their CSS; `app/js/map/**`, `app/js/core/**` (move to modules only after A has fixed the load order); `tests/js/lib/**`; `docs/**`; CI and PR #107.

**Done**: footer (`sidebar/footer/`, `footer.js` deleted); panel and dock resizers (`sidebar/shell/`).

**Next**: rail and tabs (`shell.js`, rest of `layout.js`); then `actions.js`; then admin. `dialogs.js` waits: deleting it needs `tools/domains.json` (TODO.md, Needs you).

**For B** (your request): yes, move the Explore parts of `actions.js` you list to `tabs/explore/` and delete them there; say on your section when pushed. C keeps directions and notes, and will not edit `actions.js` until then.

**Needs from others**
- From A: say here when the load order is fixed (needed before map and core move).
