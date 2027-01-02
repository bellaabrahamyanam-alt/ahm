// One row of a list tab: mark, heading, visibility switch, chevron, and the body of the open row. What differs between tabs is data.
import { Icon } from './Icon.jsx';
import { Tri } from './Tri.jsx';

/** The class names of each kind of row, as their CSS and tests know them. */
export const SHAPE_ROW = { item: 'bd-item', opened: 'bd-open', row: 'bd-head', mark: 'mr-tile', markAttrs: { 'data-icon': '' }, heading: 'bd-ht', chevron: 'mr-i bd-chev', body: 'bd-body' };
export const ROUTE_ROW = { item: 'rt-item', opened: 'rt-open', row: 'rt-row', mark: 'mr-tile rt-mk', markAttrs: {}, heading: 'rt-ht', chevron: 'mr-i rt-chev', body: 'rt-body' };

/**
 * props: kind, id, open (the body shows), expanded, visible ('show'|'hide'), color, mark (the icon), markTitle, children (the lines of
 * the heading), body, and the listeners itemOn, rowOn and headingOn.
 */
export const ListRow = (props) => (
  <li
    class={[props.kind.item, { [props.kind.opened]: props.open }]}
    data-sid={props.id}
    style={props.color ? { '--c': props.color } : undefined}
    {...(props.itemOn || {})}
  >
    <div class={props.kind.row} {...(props.rowOn || {})}>
      <span class={props.kind.mark} title={props.markTitle} {...props.kind.markAttrs}>
        {props.mark}
      </span>
      <div class={props.kind.heading} role="button" tabindex="0" aria-expanded={props.expanded ? 'true' : 'false'} {...(props.headingOn || {})}>
        {props.children}
      </div>
      <span class="ahm-trihost" data-tri>
        <Tri name={'vis-' + props.id} value={props.visible} id={props.id} />
      </span>
      <Icon class={props.kind.chevron} href="#mr-chev" />
    </div>
    <div class={props.kind.body} hidden={!props.open}>
      {props.body}
    </div>
  </li>
);
