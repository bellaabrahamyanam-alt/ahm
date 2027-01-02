import { createSignal } from 'solid-js';

/** The search: a status ({ kind, text, retry }) or the results. Written by commands.js. */
export const [search, setSearch] = createSignal({ status: null, rows: [] });

/** "Select rivers": the selected rivers, this session only. `base` holds those of the base map by their "b:<name>" id. */
export const picked = { ids: new Set(), base: new Map(), only: false };

/** What the tool shows. Written by commands.js. */
export const [select, setSelect] = createSignal({
  open: false,
  rect: false,
  inside: false,
  hint: '',
  areas: [],
  message: '',
  count: '0 selected',
  only: false,
  any: false,
  rows: [],
  more: '',
  add: { label: '', off: true, hidden: true },
});
