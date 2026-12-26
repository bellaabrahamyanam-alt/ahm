// Which parts of the Routes tab show: from the machine state and the facts of the moment. The views only render this.
import { can } from '../../../logic/rules.mjs';
import { viewOf } from '../../../logic/view.mjs';
import { routeKind } from './kind.mjs';

/** `card`: the route of the open card exists. `result`: the path finder has an answer on screen. */
export function screen(state, { canEdit, loaded, loadError, card, total, count, result }) {
  const view = viewOf(state, routeKind, { canEdit }).main,
    list = view === 'list',
    open = card && list,
    found = result && !open,
    loading = !loaded && !loadError,
    ready = loaded && !loadError,
    some = ready && total > 0;
  return {
    view,
    add: list && !found && can('add', state, { canEdit, lookOnly: routeKind.lookOnly }),
    intro: !open && !found,
    search: (loading || some) && !found,
    types: some && !found,
    loading,
    list: ready && !found,
    none: ready && !total,
    nomatch: some && !count && !open && !found,
  };
}
