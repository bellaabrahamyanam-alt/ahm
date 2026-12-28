// The list view of the tab: intro, path finder, search, type chips, count, the rows and the empty, loading and error states.
// Which part shows is decided by logic/screen.mjs.
import { SearchField } from '../../../view/SearchField.jsx';
import { createSignal } from 'solid-js';
import { Icon } from '../../../view/Icon.jsx';
import { filterType, fitList, reset, retry, search } from '../commands.js';
import { routeKind } from '../logic/kind.mjs';
import { facts, parts } from '../store.js';
import { PathFinder } from './PathFinder.jsx';
import { RouteList } from './RouteList.jsx';

export function RouteMain() {
  const text = routeKind.texts;
  const [more, setMore] = createSignal(false);
  const chip = (e) => {
    const b = e.target.closest('[data-t]');
    if (b) filterType(b.dataset.t);
  };
  return (
    <div id="rtMain" onInput={(e) => e.target.id === 'rtQ' && search()}>
      <div class="rt-intro" id="rtIntro" hidden={!parts().intro}>
        <Icon class="mr-i" href="#rt-info" />
        <p>
          <span>{text.intro}</span>{' '}
          <span id="rtIntroMore" hidden={!more()}>
            {text.more}
          </span>{' '}
          <button
            type="button"
            id="rtMore"
            class="link link-primary rt-more"
            aria-expanded={more() ? 'true' : 'false'}
            onClick={() => setMore((v) => !v)}
          >
            {more() ? 'Less' : 'More'}
          </button>
        </p>
      </div>
      <div id="rtFinderHost">
        <PathFinder />
      </div>
      <div class="ahm-contents" style={{ display: 'contents' }} hidden={!parts().search}>
        <SearchField id="rtQ" placeholder={text.search} label={text.searchLabel} />
      </div>
      <div id="rtTypes" class="ex-chips" hidden={!parts().types} onClick={chip}>
        {facts().chips}
      </div>
      <div class="rt-countline" hidden={!parts().types}>
        <output id="rtCount">
          <b>{facts().count}</b> <span>{'of ' + facts().total + ' routes'}</span>
        </output>
        <button type="button" class="ex-ib" title={text.fit} aria-label={text.fit} id="rtFit" onClick={() => fitList()}>
          <Icon class="ex-i" href="#mr-fit" />
        </button>
      </div>
      <div id="rtLoading" class="rt-loading" role="status" aria-label={text.loading} hidden={!parts().loading}>
        <div class="skeleton" />
        <div class="skeleton" />
        <div class="skeleton" />
      </div>
      <div id="rtLoadErr" hidden={!facts().loadError}>
        <div class="alert alert-error alert-soft rt-alert" role="alert">
          <Icon class="mr-i" href="#mr-alert" />
          <span id="rtLoadErrText">{facts().loadError}</span>
        </div>
        <button type="button" id="rtRetry" class="btn btn-neutral rt-sm" onClick={() => retry()}>
          <Icon class="mr-i" href="#rt-history" />
          Try again
        </button>
      </div>
      <ul id="rtList" class="rt-list" hidden={!parts().list}>
        <RouteList />
      </ul>
      <div id="rtNone" class="rt-none" hidden={!parts().none}>
        <span class="rt-bigico">
          <Icon class="mr-i" href="#mr-nav" />
        </span>
        <b>{text.none}</b>
        <p>{text.noneHint}</p>
      </div>
      <div id="rtNoMatch" class="rt-nomatch" hidden={!parts().nomatch}>
        <span class="rt-midico">
          <Icon class="mr-i" href="#rt-search" />
        </span>
        <b>{text.noMatch}</b>
        <p>Try fewer filters.</p>
        <button type="button" id="rtReset" class="btn btn-neutral rt-sm" onClick={() => reset()}>
          Reset filters
        </button>
      </div>
    </div>
  );
}
