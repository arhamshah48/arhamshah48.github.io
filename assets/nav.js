// Shows which section is on the screen by pressing its key in the menu.
(() => {
  const bar = document.getElementById('keys'), keys = [...bar.querySelectorAll('a')];
  const sections = keys.map((key) => document.querySelector(key.getAttribute('href')));
  let frame, last;
  function press() {
    frame = 0;
    const line = innerHeight * 0.4;
    let now = -1;
    sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= line) now = i; });
    if (now === last) return;
    last = now;
    keys.forEach((key, i) => { if (i === now) key.setAttribute('aria-current', 'true'); else key.removeAttribute('aria-current'); });
    // On a phone the row is wider than the screen, so the pressed key moves into view.
    if (now >= 0 && bar.scrollWidth > bar.clientWidth) {
      bar.scrollTo({ left: keys[now].offsetLeft - (bar.clientWidth - keys[now].offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
  const queue = () => { if (!frame) frame = requestAnimationFrame(press); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  press();
})();
