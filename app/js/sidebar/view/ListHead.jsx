// The type chips and the count above the rows. The chips are ready nodes of the shared chip builder, with their click.
import { list } from './listModel.js';

export const Chips = () => <>{list().chips}</>;
export const Count = () => (
  <>
    <b>{list().n}</b> <span>{list().rest}</span>
  </>
);
