// The site has two views: a classic one, which new visitors get, and a colourful one with the extras. Each stylesheet marked
// with data-view belongs to one of them. The classic homepage is a keypad, which is part of the page and hidden in the
// colourful view. This runs before the page is drawn, so the other view never flashes up.
// The choice is kept in the browser. A link that ends in ?view=colourful or ?view=classic opens the site in that view.
(() => {
  const root = document.documentElement, sheets = [...document.querySelectorAll('link[data-view]')];
  const colour = document.querySelector('meta[name=theme-color]');
  let view = 'classic';

  // Some browsers block storage. The switch then works for the page that is open.
  function remember() { try { localStorage.setItem('view', view); } catch { /* Nothing to do. */ } }
  function remembered() { try { return localStorage.getItem('view'); } catch { return null; } }

  function apply() {
    root.dataset.view = view;
    sheets.forEach((sheet) => { sheet.media = sheet.dataset.view === view ? 'all' : 'not all'; });
    if (colour) colour.content = view === 'classic' ? '#e0e4ed' : '#f9a477';
    document.querySelectorAll('.view').forEach((button) => button.setAttribute('aria-checked', String(view === 'classic')));
    dispatchEvent(new CustomEvent('viewchange', { detail: view }));
  }

  // Resolves once this site's own stylesheets for the view are there. The font can come later. More than one part of this
  // file waits for them, so each adds a listener of its own.
  function loaded() {
    return Promise.all(sheets.filter((sheet) => sheet.dataset.view === view && !sheet.sheet && sheet.href.startsWith(location.origin))
      .map((sheet) => new Promise((done) => { for (const end of ['load', 'error']) sheet.addEventListener(end, done, { once: true }); })));
  }

  const address = new URL(location.href), asked = address.searchParams.get('view');
  view = (asked || remembered()) === 'colourful' ? 'colourful' : 'classic';
  if (asked) {
    remember();
    address.searchParams.delete('view');
    history.replaceState(null, '', address);
  }
  apply();
  if (view === 'colourful') {
    // Its stylesheets start switched off and can arrive late. Until they are there, nothing shows, instead of a page
    // without any style. After three seconds the page shows in any case.
    const reveal = () => { root.style.visibility = ''; };
    root.style.visibility = 'hidden';
    loaded().then(reveal);
    setTimeout(reveal, 3000);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const buttons = [...document.querySelectorAll('.view')], sections = [...document.querySelectorAll('main > section')];
    const parts = [...document.querySelectorAll('.keypad .part')];
    let from = '';

    // Each part of the keypad names the sections it stands for, so that an address such as #projects works in both views.
    const partFor = (id) => parts.find((part) => part.dataset.for.split(' ').includes(id));
    function twin(id) {
      if (view === 'classic') return partFor(id)?.id;
      const names = parts.find((part) => part.id === id)?.dataset.for.split(' ');
      return names?.includes(from) ? from : names?.[0];
    }
    function go(id) {
      const place = document.getElementById(id);
      if (place) place.scrollIntoView({ behavior: 'instant' });
      else scrollTo({ top: 0, behavior: 'instant' });
    }
    // Only an address that belongs to the other view needs help. The browser follows the rest by itself.
    function follow() { const id = twin(location.hash.slice(1)); if (id) go(id); }

    async function change() {
      // The visitor stays in the place they were reading.
      const here = (view === 'classic' ? parts : sections).findLast((place) => place.getBoundingClientRect().top < innerHeight / 2)?.id;
      view = view === 'classic' ? 'colourful' : 'classic';
      remember();
      await loaded();
      apply();
      if (parts.length) go(twin(here));
      if (view === 'classic') from = here;
      // The switch that was pressed belongs to the view that is gone. Its counterpart takes over the focus.
      buttons.find((button) => button.getClientRects().length)?.focus({ preventScroll: true });
    }
    loaded().then(follow);
    addEventListener('hashchange', follow);

    buttons.forEach((button) => {
      button.setAttribute('aria-checked', String(view === 'classic'));
      button.hidden = false;
      button.addEventListener('click', change);
    });
  });
})();
