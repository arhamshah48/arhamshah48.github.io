// Shows the opening screen, unless this visit has already seen it or the link points at a section.
// It runs before the page is drawn, so the homepage never flashes behind the curtain.
try {
  if (!location.hash && !sessionStorage.getItem('seen')) document.documentElement.className = 'opening';
} catch { /* Private windows may block storage. The site then opens without the curtain. */ }
