import { extend, shapeBase } from '../../../logic/kinds.mjs';
import { routeBody } from './route.mjs';

export const routeKind = extend(shapeBase, {
  hash: 'route',
  tools: ['edit', 'editpath', 'addversion', 'reverse', 'fit', 'delete'],
  toBody: routeBody,
});
