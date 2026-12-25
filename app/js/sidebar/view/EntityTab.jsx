// The shell of a list tab: intro, search, type chips, count, the list and its empty, loading and error states.
import { createEffect, createSignal } from 'solid-js';
import { Icon } from './Icon.jsx';

export function EntityTab(props) {
  const p = props.prefix;
  const text = props.texts;
  const [more, setMore] = createSignal(false);
  const search = searchField(p + 'Q', text.search, text.searchLabel);
  createEffect(
    () => props.state.search,
    (on) => {
      search.hidden = !on;
    }
  );
  const chip = (e) => {
    const b = e.target.closest('[data-t]');
    if (b) props.on.type(b.dataset.t);
  };
  return (
    <>
      <div
        id={p + 'Main'}
        hidden={props.state.view !== 'list'}
        onInput={(e) => e.target.id === p + 'Q' && props.on.search()}
      >
        <div class={p + '-intro'} id={p + 'Intro'} hidden={!props.state.intro}>
          <Icon class="mr-i" href={'#' + p + '-info'} />
          <p>
            <span>{text.intro}</span>{' '}
            <span id={p + 'IntroMore'} hidden={!more()}>
              {text.more}
            </span>{' '}
            <button
              type="button"
              id={p + 'More'}
              class={'link link-primary ' + p + '-more'}
              aria-expanded={more() ? 'true' : 'false'}
              onClick={() => setMore((v) => !v)}
            >
              {more() ? 'Less' : 'More'}
            </button>
          </p>
        </div>
        {props.finder}
        {search}
        <div id={p + 'Types'} class="ex-chips" hidden={!props.state.types} onClick={chip}>
          {props.state.chips}
        </div>
        <div class={p + '-countline'} hidden={!props.state.types}>
          <output id={p + 'Count'}>
            <b>{props.state.count}</b> <span>{props.state.rest}</span>
          </output>
          <button
            type="button"
            class="ex-ib"
            title={text.fit}
            aria-label={text.fit}
            id={p + 'Fit'}
            onClick={() => props.on.fit()}
          >
            <Icon class="ex-i" href="#mr-fit" />
          </button>
        </div>
        <div
          id={p + 'Loading'}
          class={p + '-loading'}
          role="status"
          aria-label={text.loading}
          hidden={!props.state.loading}
        >
          <div class="skeleton" />
          <div class="skeleton" />
          <div class="skeleton" />
        </div>
        <div id={p + 'LoadErr'} hidden={!props.state.error}>
          <div class={'alert alert-error alert-soft ' + p + '-alert'} role="alert">
            <Icon class="mr-i" href="#mr-alert" />
            <span id={p + 'LoadErrText'}>{props.state.error}</span>
          </div>
          <button type="button" id={p + 'Retry'} class={'btn btn-neutral ' + p + '-sm'} onClick={() => props.on.retry()}>
            <Icon class="mr-i" href={'#' + p + '-history'} />
            Try again
          </button>
        </div>
        <ul id={p + 'List'} class={p + '-list'} hidden={!props.state.list}>
          {props.list}
        </ul>
        <div id={p + 'None'} class={p + '-none'} hidden={!props.state.none}>
          <span class={p + '-bigico'}>
            <Icon class="mr-i" href="#mr-nav" />
          </span>
          <b>{text.none}</b>
          <p>{text.noneHint}</p>
        </div>
        <div id={p + 'NoMatch'} class={p + '-nomatch'} hidden={!props.state.nomatch}>
          <span class={p + '-midico'}>
            <Icon class="mr-i" href={'#' + p + '-search'} />
          </span>
          <b>{text.noMatch}</b>
          <p>Try fewer filters.</p>
          <button type="button" id={p + 'Reset'} class={'btn btn-neutral ' + p + '-sm'} onClick={() => props.on.reset()}>
            Reset filters
          </button>
        </div>
      </div>
      <div id={p + 'Add'}>{props.add}</div>
      <div
        id={p + 'FormView'}
        class={[p + '-view', 'bd-form']}
        hidden={props.state.view !== 'form'}
        onClick={(e) => props.on.formClick(e.target)}
        onSubmit={(e) => e.preventDefault()}
      >
        {props.form}
      </div>
    </>
  );
}
