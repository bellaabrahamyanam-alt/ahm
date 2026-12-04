# Clickable prototype

Open `prototype-standalone.html` (one file, double click). Needs no server, no Figma.

- Click tabs, rows, buttons, the rail, the language "+N", Period | Moment. Each opens the matching screen (68 in total).
- Switches, checkboxes, pills, CE/BCE, Exact/Range and "remove name" change in place.
- Back: button or Esc. Start: s1. Hints (H): outlines every clickable area. Screens: list of all 68, with search.
- A control with no screen shows "No action in this prototype" (map actions, sort, zoom, undo).
- URL hash opens a screen directly, for example `prototype-standalone.html#s22`.

Rebuild after design changes: `python3 build_prototype.py`.

Limits: it is the mockup screens linked together, not an app. Typing in fields, dropdown menus and accordions that exist only as separate screens are not simulated.

## v11 consistency scale
Icon button 32 · item tile 32 · field 36 (input, select, search, filter button) · in-card button 36 · form action button 44 · chip, pill, add chip 28 · panel title 17 serif · item title 15 serif · sans 11/12/13/14 · radius 4/8/12 (chips half height). Shown in components sheet c15.
