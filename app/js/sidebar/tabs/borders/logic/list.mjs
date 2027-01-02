// The words of the Borders and Rivers list. Pure.

/** What stands in place of the rows. `all` counts the objects of the tab before search and filters. */
export function emptyStatus({ loaded, all, word }) {
  if (!loaded) return { kind: 'loading', text: 'Loading…' };
  return { kind: 'empty', text: all ? `No ${word} match. Try fewer filters.` : `No ${word} yet.` };
}

/** The lines under the name of a row. `versions` counts the other versions, `also` is an old name the search found. */
export function rowWords({ type, kind, when, versions, also }) {
  const time = versions ? `${versions + 1} versions` : when;
  return { sub: [type, kind, time].filter(Boolean).join(' · '), alias: also ? 'also called ' + also : '' };
}
