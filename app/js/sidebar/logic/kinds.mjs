// Kinds: what differs between the object types (plan section 4). A new type is a new kind, not a new view.
export const extend = (base, over) => ({ ...base, ...over });

export const shapeBase = {
  tools: ['fit', 'edit', 'editpath', 'addversion', 'delete'],
  /** `common` is the body every shape sends. */
  toBody: (shape, common, patch = {}) => ({ ...common, ...patch }),
};
