# 15. One state machine for the list tabs (T-136, trial)

Owner's technique: describe the state machine, the data and the rules; render from them. Trial on Routes and Borders only.

## Why
Each tab keeps its own flags and flows (`rts` in `tabs/routes/commands.js`; Borders inside `shapes.js`), so the same list, card, drawing and form code is written per tab and the code keeps growing.

## Three parts
1. **Machine**, one for every tab, pure, in `app/js/sidebar/logic/machine.mjs`: `step(state, event, data) -> state`. It returns the same state when the event is not allowed. No DOM, no map, no server.
2. **Kinds**, data only, one per tab in `tabs/<kind>/`: texts, fields, card tools, drawing options, server body, special slots.
3. **Rules**, one table: `can(action, state, data)`. Views (hidden, disabled, error text) and `step` ask the same table. No second copy of a condition anywhere.

```js
const next = {
  list:    { open: 'card', draw: 'drawing', add: 'adding' },
  adding:  { draw: 'drawing', added: 'card', close: 'list' },
  card:    { close: 'list', edit: 'form', redraw: 'drawing', newVersion: 'drawing', remove: 'list' },
  drawing: { finish: 'form', cancel: 'list' },
  form:    { save: 'card', back: 'drawing', discard: 'list' },
};
```

State is one value: `{ name, id, mode, pending, asking }`. It replaces `open`, `form`, `draw`, `pending`, `asking`.

The table is the shape, not the full truth: `cancel`, `discard` and `close` return to the card they came from when there is one, "Edit path" goes from `drawing` to a save without the form, and `discard`/`cancel` of a drawn line ask first. The tests of today's behaviour decide.

## Rules of the code
- One view per state (`list`, `adding`, `card`, `drawing`, `form`) in `sidebar/view/`; side effects (map, history, server) run on transitions, in `effects*.js` and the one command file.
- No `if (kind === ...)` in shared code. A difference is a field of the kind or a slot the kind fills.
- Special parts stay special: the path finder (Routes); OpenStreetMap search, file import and river segments (Borders).
- Old code is deleted in the same PR that replaces it. No second path, no option "for later".
- The layer rules of `tests/js/sidebar.test.js` hold. A tab never imports another tab.
- Classic callers keep their names through a `bridge.js`; search for callers before removing a name.

## Order of work
1. Before any code: list the Borders-only functions of `shapes.js` and their line count, and write it here. Code that Rivers or Routes also use is not Borders-only.
2. Machine and rules with Node tests.
3. Move Routes onto it; delete what it replaces.
4. Move Borders onto it; delete the Borders-only code of `shapes.js`.
5. Measure and report.

## The technique (owner, 2026-12-26; wins over older text here)
The state machine and the data describe a tab; the screen is rendered from them. What differs between tabs is data in a kind object, not an `if` in shared code. Views are reactive: no render-once nodes, no DOM writes, no show or hide by hand. Special parts stay special.

One shared `Tab` (`view/Tab.jsx`) takes a kind and the tab's own machine state. Each tab owns one state value, so an open form or card waits there while another tab is shown; nothing is parked or moved.

### State to view (Borders, Rivers, then Routes)
| state | main view | pinned footer (`can`) |
|---|---|---|
| `list` | `List`: intro, search, chips, count, rows | Add (`add`) |
| `adding` | `kind.slots.Adding` | none |
| `card` | `List` with the card in the open row | `kind.slots.CardFoot`, else Add |
| `drawing` | `kind.slots.Draw(mode)` | Finish (`finish`), Cancel |
| `form`, mode `edit`, `kind.formInRow` | `List` with the form in the open row | Save, Cancel |
| `form`, other | `Form` | Save, Cancel |

`asking` is a flag on any state: the confirmation is shown over it.

### Kind fields: Borders and Rivers
| field | Borders | Rivers | why it differs |
|---|---|---|---|
| `group`, `types` | `border`, `BORDER_TYPES` | `river`, `RIVER_TYPE_LIST` | which objects the tab lists |
| `texts` | intro, search, fit, empty: borders | same keys for rivers | words |
| `hideChipsUnder` | 0 | 2 | one river type: nothing to filter by |
| `lookOnly` | false | true | a reader may open the river finder |
| `addLabel` | "Add border" | "Add river", reader: "Find a river" | words and rights |
| `newTitle`, `editTitle` | "New border (area or line)", "Edit border" | "New river", "Edit river" | words |
| `formType` | from the form | preset `RIVER_TYPE_LIST[0]` | one river type |
| `geometry` | area or line | line only | drawing tools offered |
| `drawDefaults` | none | follow a river on, first visit | rivers are traced, not clicked point by point |
| `rowSub` | type, kind, dates | adds the number of versions when open | versions matter for rivers |
| `states` (empty, loading, error, no match) | one status row | own panels, Retry reloads the page | Rivers has its own designs |
| card: `names`, `nameStyle` | other names, tags | all names, line | as today |
| card: `editIcon`, `deleteTitle`, `undated` | `#rt-nodes`, "Delete", "no dates" | `#rv-pen`, "Delete this river", "whole period" | words |
| card: `readerHides` | false | true | a reader sees no look or membership on rivers |
| card: `credit`, `locked` | outline credit, none | course credit, "Log in to change rivers." | source and rights |
| card: `deleteConfirm` | dialog | bar in the footer | different confirmation |
| `body` (server) | common body | common body | no difference |

### Slots (special parts)
| slot | Borders | Rivers | Routes |
|---|---|---|---|
| `ListTop` | none | "Select rivers" tool (rectangle, area name, selection) | path finder |
| `Adding` | OpenStreetMap search, draw area or line, GeoJSON file | find a river by name | none |
| `Draw` | point count and errors | follow a river: segments, repair, two-step guide | route drawing, follow roads |
| `CardFoot` | none | delete bar; selection footer | none |

`deleteMark`, `cardClass` and `nameStyle` in today's kind files exist for click handlers and CSS. `deleteMark` goes away when the views call commands.

### Names other scripts call (keep in `bridge.js`, as `window.name?.()`)
`shOpen` (ui, places, layers), `shRefresh` (places), `shRenderView` (layout, layers), `shSetMode` (layout), `shSet` (ui), `shIcon` and `shIcons` (admin), `shIconNode`, `shBody`, `shBox`, `shUrl`, `shPush`, `shNewUuid`, `shCancelDraw` (the other tabs' `legacy.js`), and the object `sh` itself. The callers of `sh` must be searched again when it is removed.

Routes publishes from `tabs/routes/bridge.js`: `rts` and the `rt*` names; `rtFindFrom(placeId)` is for the "findpath" action of `places.js`.

## Borders-only code of `shapes.js` (step 1, at `7c61036`)
Rivers runs on the same list, card, form and drawing code, so most of `shapes.js` is not Borders-only.

| Borders-only code | Lines in `shapes.js` | Count |
|---|---|---|
| `shRenderGeo`, `shSearch`, `shOsmNames` (OpenStreetMap search) | 893-930 | 38 |
| `shAddOsm` | 935-948 | 14 |
| `shRenderAdd`: the add panel and "Add border" branches | 875-883 | 9 |
| `#tab-shapes` listeners: result preview, `closeadd`, `search`, `geoadd`, `drawarea`, `drawline`, Enter in `#shGeoQ` | 976, 978-982, 986, 987, 989-991, 999 | 12 |
| `SH_TEXT.borders`, `sh.geo`, `sh.geoQ` | 109, 15, 16 | 3 |
| **Total** | | **76** |

Not Borders-only, because Rivers calls them: `shImport`, `shMsg`, `shCreate`, `data-shadd="open"`, `"import"`, `"undo"`, `"finish"`, `"canceldraw"`.

What this means for the gate:
- Before = 1497 + 132 + 76 = 1705. 80% is 1364.
- Routes + shared are 1629 today. The first condition needs them to lose at least 265 lines **and** the Borders tab to take 0.
- Removing 76 lines and the Borders-only templates cannot pay for a Borders tab, so the second condition fails too.
- Both conditions fail as long as Rivers keeps the shared code. A Borders tab on the machine would also be a second path next to it.

## Widened to Borders and Rivers (owner answered T-137 with 2, in the chat)
Rivers moves with Borders, so the shared code of `shapes.js` can be deleted. The gate, counted the same way:
- Before = 1497 (Routes) + 132 (shared) + 1100 (`shapes.js`) + 402 (`rivers.js`) = 3131. 80% is 2504.
- Routes + shared are 1699 now, so Borders, Rivers and any new shared code have 805 lines to replace 1502.

Tests that pin the old place of the code, and must change before it can be deleted (T-138):
- `ui-borders`: more than 20 functions between two markers of `shapes.js`, the `t-bd-*` templates and `data-searchfield="shGeoQ"` in `index.html`.
- `ui-rivers`: at least 8 rivers functions in `shapes.js`, none building markup from strings.

## Gate
Counted with `wc -l` on the sources (not `app/dist`), in the repository's usual formatting; joining lines does not count.

Baseline at `ecd69b2`: Routes (`tabs/routes/`, `effects.routes.js`) 1497 lines; shared `sidebar/view/` and `sidebar/logic/` 132; `shapes.js` 1100; all of `app/js` and `app/index.html` 12131.

The trial passes only if both hold:
- Routes + Borders after (with all new shared code) is at most 80% of Routes + shared + Borders-only before.
- All of `app/js` + `app/index.html` is smaller than 12131.

If either fails: do not merge; push the branch and tell the owner the numbers.

## Done when
`ui-routes` and `ui-borders` assertions pass unchanged, CI is green, the gate holds, and no replaced code is left.

## Not in the trial
Rivers, Explore, Layers, More. No new features, no change to the server or to stored data.

## Where the code is (2027-01-02)
| Part | Place |
| --- | --- |
| State machine, rules, which view a state shows | `sidebar/logic/{machine,rules,view}.mjs` |
| The one view of a list tab, and the shared pickers | `sidebar/view/` |
| Borders and Rivers | `sidebar/tabs/borders/` (its `*.screen.js` files are still old-style code) |
| Routes, Explore, Layers, More | `sidebar/tabs/` |
| Header, footer, Moment bar, notes | `sidebar/{shell,footer,moment,notes}/` |

`sidebar/shapes.js`, `rivers.js` and `routes.js` no longer exist; the sections below that name them describe the code at the time of the trial. A name published on `window` must differ from every element id: until `ui.js` has run, `window.name` answers with the element (`tests/js/sidebar.test.js` refuses this).
