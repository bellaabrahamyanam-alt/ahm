export const Icon = (props) => (
  <svg class={props.class} aria-hidden="true">
    <use href={props.href} />
  </svg>
);
