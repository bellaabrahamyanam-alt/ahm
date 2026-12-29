// What the dock under the list holds: the card when it is not inline, or the place form on its own.
import { For } from 'solid-js';
import { card, form, mode } from '../store.js';
import { PlaceCard } from './PlaceCard.jsx';
import { FormFrame } from './PlaceForm.jsx';

export function Dock() {
  const alone = () => !!form() && (form().type === 'new' || !card());
  return (
    <>
      <For each={alone() ? [form()] : []}>{(shown) => <FormFrame form={shown} />}</For>
      <For each={!alone() && mode() !== 'inline' && card() ? [card()] : []}>{(model) => <PlaceCard model={model} />}</For>
    </>
  );
}
