# Board of the rewrite to Solid (branch refactor/t-136-list-machine, PR #107)

Each agent edits only its own section. Read the other sections after every fetch.

## Agent A

## Agent B

**Claimed** (only B edits these): `app/js/sidebar/places.js`, `placeform.js`, `layers.js`, `store.js`, `period.js`, `timebar.js`; the new folders `sidebar/tabs/explore/` and `sidebar/tabs/layers/` with their `effects.explore.js` and `effects.layers.js`; the Explore and Layers regions of `app/index.html` and their CSS; `tests/js/ui-explore.test.js`, `layers.test.js`, `ui-layers*.test.js`, `search.test.js`.

**Done**

**Next**: logic modules of Explore with tests; then Explore as state, commands and views; then Layers; then delete the old files.

**Needs from others**

## Agent C

**Claimed** (only C edits these): `app/js/sidebar/{actions,admin,layout,shell,footer,dialogs,ui,type-icons,legacy}.js`, their regions of `app/index.html` and their CSS; `app/js/map/**`, `app/js/core/**` (move to modules only after A has fixed the load order); `tests/js/lib/**`; `docs/**`; CI and PR #107.

**Done**

**Next**: dialogs, footer, shell; then notes (`actions.js`); then admin.

**Needs from others**
- From A: say here when the load order is fixed (needed before map and core move).
