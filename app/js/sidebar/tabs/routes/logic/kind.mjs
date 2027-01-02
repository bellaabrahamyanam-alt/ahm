// The Routes kind: what differs from the other list tabs, as data.
import { extend, shapeBase } from '../../../logic/kinds.mjs';
import { routeBody } from './route.mjs';

export const routeKind = extend(shapeBase, {
  hash: 'route',
  group: 'route',
  formInRow: false, // the form takes the whole tab
  lookOnly: false, // a reader has no add panel
  tools: ['edit', 'editpath', 'addversion', 'reverse', 'fit', 'delete'],
  texts: {
    intro: 'Historical routes: trade routes, marches, migrations, journeys and roads. One-way routes have arrows.',
    more: 'A route runs through places and free waypoints; routes that share a place chain into journeys. They can belong to layers and follow the period filter of Explore.',
    search: 'Search routes…',
    searchLabel: 'Search routes',
    fit: 'Zoom the map to the routes in the list',
    loading: 'Loading routes',
    none: 'No routes yet',
    noneHint:
      'Draw a route through places or along rivers. You can also find a path between two places once routes exist.',
    noMatch: 'No routes match.',
  },
  // the tool buttons of the card: [icon, title, rule of logic/rules.mjs]; no rule: anyone may
  buttons: {
    edit: ['#mr-pencil', 'Edit names, type and dates', 'edit'],
    editpath: ['#rt-nodes', 'Edit path', 'redraw'],
    addversion: ['#rt-history', 'New version…: move the points to the path for another time', 'redraw'],
    reverse: ['#rt-swap', 'Reverse: run the other way', 'reverse'],
    fit: ['#mr-fit', 'Fit map'],
    delete: ['#ex-trash', 'Delete this route', 'remove'],
  },
  drawTitles: { new: 'Drawing the route', edit: 'Editing the path', version: 'New version: move the points' },
  finishLabels: { new: 'Finish', edit: 'Save path', version: 'Next: dates' },
  addLabel: 'Add route',
  newTitle: 'Save the route',
  editTitle: 'Edit route',
  undated: 'no dates',
  geometry: 'line',
  formType: 'trade', // the type a new form starts with
  credit: { before: 'The path follows modern roads: © ', after: ' (ODbL), via OSRM. Edit the path to match the historical one.' },
  toBody: routeBody,
});
