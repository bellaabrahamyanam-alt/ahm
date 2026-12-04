# Design reference

**Current (v11, 2026-12-03, improved design, 78 frames):**
- `prototype-standalone.html` = the exact reference: 78 screens in plain HTML/CSS, every real size and colour. Open it, or use `node tools/ui.js proto sNN out.png` and `node tools/ui.js protocss sNN ".selector"` (see `docs/design-migration/06-visual-fidelity.md`). `PROTOTYPE-v11.md` is the author's note (scale: icon button 32, field 36, in-card button 36, form action button 44, chip 28, panel title 17 serif, item title 15 serif, radii 4/8/12).
- `png-v11/` = the same 78 screens as pictures at 1x (the author's originals were 2x). The number in a file name is the screen id (`sNN`), mapped in `docs/design-migration/04-design-frame-map.md`.

**Old (obsolete, do not use):** `sidebar.html`, `sidebar.css`, `sidebar.js`, `render.py` = the first prototype (v1, 19 frames). Frames v2 (68) were replaced by v11 (same numbering, plus s101, s103-s111).
