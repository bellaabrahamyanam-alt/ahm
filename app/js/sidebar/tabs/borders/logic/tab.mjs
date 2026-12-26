// What differs between the Borders and the Rivers tab (docs/15, "Kind fields"). `types` reads a core global when asked.

export const borderTab = {
  group: 'border',
  types: () => BORDER_TYPES,
  texts: {
    intro: 'Borders of countries, regions and other areas, and lines. Colour them and show their names on the map.',
    more: 'They can be transparent, belong to layers and follow the period filter of Explore.',
    search: 'Search borders',
    placeholder: 'Search borders…',
    fit: 'Zoom the map to the borders in the list',
    word: 'borders',
  },
  hideChipsUnder: 0,
  lookOnly: false,
  formInRow: true,
  geometry: ['area', 'line'],
  addLabel: () => 'Add border',
  newTitle: (geometry) => (geometry === 'area' ? 'New border (area)' : 'New border (line)'),
  editTitle: 'Edit border',
};

export const riverTab = {
  ...borderTab,
  group: 'river',
  types: () => RIVER_TYPE_LIST,
  texts: {
    intro: 'Find a river by name, then draw the part you need by clicking two points on it.',
    more: 'Colour them, set the width and show their names on the map. They can belong to layers and follow the period filter of Explore.',
    search: 'Search rivers',
    placeholder: 'Search rivers…',
    fit: 'Zoom the map to the rivers in the list',
    word: 'rivers',
  },
  hideChipsUnder: 2,
  lookOnly: true,
  geometry: ['line'],
  addLabel: (canEdit) => (canEdit ? 'Add river' : 'Find a river'),
  newTitle: () => 'New river',
  editTitle: 'Edit river',
};
