// The menu of a clicked point of the map. Pure.

/** border: the name of the border under the point, or ''. A visitor sees "Add place" greyed, last. */
export const pointActions = (canEdit, border) => [
  ...(border ? [{ id: 'border', icon: 'area', label: 'Open border: ' + border }] : []),
  ...(canEdit ? [{ id: 'add', icon: 'plus', label: 'Add place here' }] : []),
  { id: 'from', icon: 'route-from', label: 'Route from here' },
  { id: 'to', icon: 'route-to', label: 'Route to here' },
  ...(canEdit ? [] : [{ id: 'add', icon: 'lock', label: 'Add place here', disabled: true }]),
];
export const pointHint = (canEdit, loggedIn) => (canEdit ? '' : loggedIn ? 'Adding places is limited to administrators.' : 'Log in to add places.');
