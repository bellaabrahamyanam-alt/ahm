import { createSignal } from 'solid-js';

/** The search: a status ({ kind, text, retry }) or the results. Written by commands.js. */
export const [search, setSearch] = createSignal({ status: null, rows: [] });
