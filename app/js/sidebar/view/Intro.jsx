// The short text at the top of a list tab, with More and Less. The words come from the tab's data.
import { createSignal, flush } from 'solid-js';

const [texts, setTexts] = createSignal({ intro: '', more: '' });
const [open, setOpen] = createSignal(false); // stays while the tabs change

export function showIntro(next) {
  setTexts(next);
  flush();
}

export const Intro = () => (
  <>
    <span data-intro>{texts().intro}</span>
    <span data-more hidden={!open()}>
      {' ' + texts().more}
    </span>{' '}
    <button
      type="button"
      id="shMore"
      class="link link-primary bd-more"
      aria-expanded={open() ? 'true' : 'false'}
      onClick={() => setOpen((v) => !v)}
    >
      {open() ? 'Less' : 'More'}
    </button>
  </>
);
