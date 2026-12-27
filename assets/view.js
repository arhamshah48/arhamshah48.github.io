// The site has two views: the colourful one, and a classic one with the same text and without the extras. Each stylesheet
// marked with data-view belongs to one of them. This runs before the page is drawn, so the other view never flashes up.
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

  // Resolves once this site's own stylesheets for the view are there. The font can come later.
  function loaded() {
    return Promise.all(sheets.filter((sheet) => sheet.dataset.view === view && !sheet.sheet && sheet.href.startsWith(location.origin))
      .map((sheet) => new Promise((done) => { sheet.onload = done; sheet.onerror = done; })));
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
    // Until its stylesheets are there, nothing shows, instead of a page without any style.
    root.style.visibility = 'hidden';
    loaded().then(() => { root.style.visibility = ''; });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const buttons = [...document.querySelectorAll('.view')], sections = [...document.querySelectorAll('main section')];
    async function change() {
      // The visitor stays in the section they were reading.
      // On the pages of the classic view, sections stand side by side. The first one of the row counts.
      const tops = sections.map((section) => section.getBoundingClientRect().top);
      const here = sections[tops.indexOf(Math.max(...tops.filter((top) => top < innerHeight / 4)))];
      view = view === 'classic' ? 'colourful' : 'classic';
      remember();
      await loaded();
      apply();
      here?.scrollIntoView({ behavior: 'instant' });
      // The switch that was pressed belongs to the view that is gone. Its counterpart takes over the focus.
      buttons.find((button) => button.getClientRects().length)?.focus({ preventScroll: true });
    }
    buttons.forEach((button) => {
      button.setAttribute('aria-checked', String(view === 'classic'));
      button.hidden = false;
      button.addEventListener('click', change);
    });
  });
})();
