# 08 Modern HTML/CSS: use the platform instead of JavaScript (owner request 2026-12-03)

Goal: less JS, less custom CSS. Where a native feature does the job, use it. Nothing here may break a browser that lacks the feature: **every use is progressive enhancement with a working fallback, and the behaviour is tested.** The list below comes from the owner's reference talk (16 CSS features + the button `command` property); the notes on support and fit are the main agent's, from knowledge up to mid-2026 — **support must be checked, not assumed** (see "How to check").

## How to check, how to fall back (mandatory for every feature you use)
1. Check support in the sandbox browser you test with: `CSS.supports('...')` / `'commandForElement' in HTMLButtonElement.prototype` evaluated in the page (a test or `node tools/ui.js shot --js ...`), and say the result in the report. If the sandbox Chromium does not support a feature you cannot verify it; then either do not use it or keep it behind the fallback and say it was not verified.
2. Write the fallback first (the plain version that works in every current browser), then add the enhancement inside `@supports (...) { ... }` (CSS) or behind a one-line feature test (JS). No feature may be required for the screen to work.
3. Never use a feature whose absence changes what the user can do (only how it looks or how little JS runs).
4. Tests assert behaviour (menu opens, number shows, row ellipsised), not pixels, so both paths pass.
5. Look up exact syntax in MDN / the spec if you can reach it; if not, use only what you can verify with `CSS.supports` in the sandbox.

## The features and where they fit this app
| # | Feature | Use it for | Fallback |
|---|---|---|---|
| 1 | `margin-trim` | cards, lists and the panel body: no first/last child margin hacks (`:first-child{margin-top:0}`) | remove the margins on first/last child with `:first-child` / `:last-child` |
| 2 | `symbols()` (inline counter style) | numbered or lettered markers (A, B, C for route points, numbered steps) without a `@counter-style` block | `@counter-style` rule |
| 3 | `progress()` | map a value to 0-1 in CSS: bar fill, thin range fill (replaces the `mrFill` JS), histogram heights | the existing JS fill, or inline custom property set once |
| 4 | `light-dark()` with images | not needed: the app has no dark mode; do not add one | - |
| 5 | `alpha()` / relative colour | translucent tint of a user-chosen colour (route, border, layer colour) | `color-mix(in srgb, <colour> 20%, transparent)` |
| 6 | `random()` | not needed | - |
| 7 | `text-overflow` / `line-clamp` | long names in one line with ellipsis (list rows, chips); note text clamped to 3 lines ("Show more") | `-webkit-line-clamp` + `overflow:hidden`; `text-overflow: ellipsis` on one line |
| 8 | `scroll-snap-type: both` | rarely: horizontal chip rows, version chips | plain scrolling |
| 9 | `sibling-index()` / `sibling-count()` | row numbers ("Places on the way" 1, 2, 3), staggered fade-in, "n of N" without JS | JS-free counters with `counter-increment`, or no number |
| 10 | gap decorations (`column-rule` / `row-rule` in flex and grid) | dividers between list rows, between chips, between joins | `border-top` on `li + li` |
| 11 | `contrast-color()` | text or tick colour on a user-chosen colour (swatches, colour dots, badges) | dark text with a white outline, or the colour's stored contrast |
| 12 | `shape()` | not needed (design uses simple radii) | - |
| 13 | `corner-shape` | not needed (design is plain 4/8/12 radii; do not restyle) | - |
| 14 | anchor positioning (`anchor-name`, `position-anchor`, `position-area`, `anchor()`) + `popover` | small menus attached to a button (language picker, "Add to a layer", point menu): no JS to place them | `position:absolute` under the button's wrapper |
| 15 | video pseudo-classes | not needed | - |
| 16 | `text-decoration-inset` | not needed | - |
| + | **Invoker commands**: `<button commandfor="id" command="show-modal">` / `request-close` / `close` / `toggle-popover` / `--custom` | open and close dialogs, popovers, folds, menus with no click handler | one delegated click handler that does the same, installed only if `!('commandForElement' in HTMLButtonElement.prototype)` |

Also use, where they fit and are supported: `<details name>` for exclusive folds, `popover` for menus, `<dialog>` for modals, `:has()` and nesting instead of state classes, `field-sizing: content` for growing textareas, `@starting-style` for fade-in, `text-wrap: balance`, `accent-color`, `<output>` for live values, container queries for the narrow panel, form validation attributes with `:user-invalid`.

## Rules that stay
- daisyUI (CDN) and the UI kit first (`07-ui-kit.md`); modern CSS is how you wire them with less JS, not a reason to write custom components.
- Custom CSS only in your own file, every rule starting with `#side`, class prefix of your tab; never a class name daisyUI owns.
- Do not change how the design looks: the prototype decides appearance (`06-visual-fidelity.md`).
- Report: a list "feature -> where used -> support check result in the sandbox -> fallback tested yes/no".
