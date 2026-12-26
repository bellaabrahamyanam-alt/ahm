// The one message line of the add and drawing panels.
import { createSignal, flush } from 'solid-js';

const [message, setMessage] = createSignal({ text: '', tone: '' });

export function showMessage(text, info) {
  setMessage({ text: text || '', tone: info === null ? '' : info ? 'alert-info' : 'alert-error' });
  flush();
}

export const Message = (props) => (
  <p id="shAddMsg" class={[props.class, message().tone]} role={props.role}>
    {message().text}
  </p>
);
