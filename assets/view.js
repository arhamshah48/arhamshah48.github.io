// The site has two views: the colourful one, and a classic one without the extras. Each stylesheet marked with data-view
// belongs to one of them. The classic homepage is a report, which is part of the page and hidden in the colourful view.
// This runs before the page is drawn, so the other view never flashes up.
// The choice is kept in the browser. A link that ends in ?view=classic opens the site in that view.
(() => {
  const root = document.documentElement, sheets = [...document.querySelectorAll('link[data-view]')];
  const colour = document.querySelector('meta[name=theme-color]'), usual = colour?.content;
  let view = 'colourful';

  // Some browsers block storage. The switch then works for the page that is open.
  function remember() { try { localStorage.setItem('view', view); } catch { /* Nothing to do. */ } }
  function remembered() { try { return localStorage.getItem('view'); } catch { return null; } }

  function apply() {
    root.dataset.view = view;
    sheets.forEach((sheet) => { sheet.media = sheet.dataset.view === view ? 'all' : 'not all'; });
    if (colour) colour.content = view === 'classic' ? '#ffffff' : usual;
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
  view = (asked || remembered()) === 'classic' ? 'classic' : 'colourful';
  if (asked) {
    remember();
    address.searchParams.delete('view');
    history.replaceState(null, '', address);
  }
  if (view === 'classic') {
    apply();
    // Until its stylesheets are there, nothing shows, instead of a page without any style. After three seconds the page
    // shows in any case.
    const reveal = () => { root.style.visibility = ''; };
    root.style.visibility = 'hidden';
    loaded().then(reveal);
    setTimeout(reveal, 3000);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const buttons = [...document.querySelectorAll('.view')], sections = [...document.querySelectorAll('main section')];
    const parts = [...document.querySelectorAll('[data-for]')];

    // Each part of the report names the sections it stands for.
    function show(id) {
      const part = parts.find((one) => one.dataset.for.split(' ').includes(id)), sheet = part?.closest('.sheet');
      if (view === 'colourful' || !part) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
      else (sheet.offsetHeight <= innerHeight + 2 ? sheet : part).scrollIntoView({ behavior: 'instant' });
    }
    // In the report, the address of a section leads to its part.
    function follow() { if (view === 'classic' && parts.length && location.hash) show(location.hash.slice(1)); }

    async function change() {
      // The visitor stays in the section they were reading. Where parts stand side by side, the first one counts.
      const all = view === 'classic' && parts.length ? parts : sections, tops = all.map((one) => one.getBoundingClientRect().top);
      const here = all[tops.indexOf(Math.max(...tops.filter((top) => top < innerHeight / 4)))];
      view = view === 'classic' ? 'colourful' : 'classic';
      remember();
      await loaded();
      apply();
      if (here) show(here.id || here.dataset.for.split(' ')[0]);
      // The switch that was pressed belongs to the view that is gone. Its counterpart takes over the focus.
      buttons.find((button) => button.getClientRects().length)?.focus({ preventScroll: true });
    }
    loaded().then(follow);
    addEventListener('hashchange', follow);
    // A second click on the same link changes no address.
    document.querySelector('.report')?.addEventListener('click', ({ target }) => { if (target.closest('a[href^="#"]')?.hash === location.hash) follow(); });

    buttons.forEach((button) => {
      button.setAttribute('aria-checked', String(view === 'classic'));
      button.hidden = false;
      button.addEventListener('click', change);
    });
  });
})();
