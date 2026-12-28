/** The block of a card while its data is on the way. */
export const Loading = () => (
  <div data-state>
    <div class="ahm-col" role="status" aria-busy="true">
      <div class="skeleton ahm-skel" />
      <div class="skeleton ahm-skel" />
      <div class="skeleton ahm-skel" />
    </div>
  </div>
);
