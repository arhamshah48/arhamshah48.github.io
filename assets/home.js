// Small touches for the homepage.
(() => {
  // Links within the page glide. Arriving from another page goes straight to the right section.
  addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('glide'), 400));

  // Drawings only move while they are on the screen.
  const watcher = new IntersectionObserver((entries) => entries.forEach((entry) =>
    entry.target.classList.toggle('away', !entry.isIntersecting)));
  document.querySelectorAll('.clip, .portrait, .skyline').forEach((drawing) => watcher.observe(drawing));
})();
