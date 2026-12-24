// Shows the menu after the first section and marks the section on the screen.
(() => {
  const menu = document.getElementById('menu'), row = menu.firstElementChild;
  const links = [...row.querySelectorAll('a:not(.me)')];
  const sections = links.map((link) => document.querySelector(link.getAttribute('href')));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, last;
  function update() {
    frame = 0;
    menu.classList.toggle('on', sections[0].getBoundingClientRect().top <= menu.offsetHeight + 1);
    const line = innerHeight * 0.4;
    let now = -1;
    sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= line) now = i; });
    if (now === last) return;
    last = now;
    links.forEach((link, i) => { if (i === now) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    // On a phone the row is wider than the screen, so the marked link moves into view.
    if (now >= 0 && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: links[now].offsetLeft - (row.clientWidth - links[now].offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
    }
  }
  const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
})();
