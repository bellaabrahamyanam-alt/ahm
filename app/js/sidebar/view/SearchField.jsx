// The shared search field: the Solid form of searchField() of searchfield.js, same markup. The clear button is shown and works through the
// listeners of searchfield.js (data-clearfor); call searchFieldSync() after setting the value from code.

/** props: id, placeholder, label (else the placeholder), required (in a form). */
export const SearchField = (props) => (
  <div class="ex-search">
    <svg class="ex-i" aria-hidden="true">
      <use href="#ex-search" />
    </svg>
    <div class="field">
      <input
        type="search"
        autocomplete="off"
        id={props.id}
        placeholder={props.placeholder}
        required={!!props.required}
        aria-label={props.label || props.placeholder}
      />
      <button type="button" class="clear" title="Clear" aria-label="Clear" hidden data-clearfor={props.id}>
        <svg class="ex-i ex-s" aria-hidden="true">
          <use href="#ex-x" />
        </svg>
      </button>
    </div>
  </div>
);
