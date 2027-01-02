// The two kinds of this tab: what differs between a border card and a river card.
import { extend, shapeBase } from '../../../logic/kinds.mjs';

/** The names other than the shown one, one entry per spelling with all its languages. */
function otherNames(names, shown) {
  const grouped = new Map();
  for (const n of names.filter((x) => x.name !== shown))
    grouped.set(n.name, [...(grouped.get(n.name) || []), n.lang.toUpperCase()]);
  return [...grouped].map(([name, langs]) => ({ name, langs }));
}

/** Every name with its language, the shown one first. */
const allNames = (names, shown) =>
  [...names].sort((a, b) => (b.name === shown) - (a.name === shown)).map((n) => ({ name: n.name, langs: [n.lang] }));

/** The page of the OpenStreetMap object an outline was imported from, or ''. */
export function osmLink(source) {
  const osm = /^osm:(node|way|relation)\/(\d+)$/.exec(source || '');
  return osm ? `https://www.openstreetmap.org/${osm[1]}/${osm[2]}` : '';
}

export const borderKind = extend(shapeBase, {
  tools: ['edit', 'editshape', 'addversion', 'fit', 'delete'],
  cardClass: 'bd-in',
  names: otherNames,
  nameStyle: 'tags',
  editIcon: '#rt-nodes',
  deleteMark: 'data-shact', // the attribute that the click handler of the delete button reads
  deleteTitle: 'Delete',
  undated: 'no dates',
  readerHides: false, // a reader does not see the look and the membership
  credit: { class: 'bd-osm', before: 'Outline © ', after: ' (ODbL)' },
  locked: '',
});

export const riverKind = extend(borderKind, {
  cardClass: 'bd-in rv-in',
  names: allNames,
  nameStyle: 'line',
  editIcon: '#rv-pen',
  deleteMark: 'data-rvact',
  deleteTitle: 'Delete this river',
  undated: 'whole period',
  readerHides: true,
  credit: { class: 'rv-hint rv-credit', before: 'River course © ', after: ' (ODbL).' },
  locked: 'Log in to change rivers.',
});
