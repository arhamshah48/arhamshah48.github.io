// The keypad of the classic homepage. The links work without this file. It presses the keys once on arrival, lets the same
// letters on a real keyboard press them, and marks the part on the screen on the small keypad at the top.
(() => {
  const keypad = document.querySelector('.keypad'), bar = keypad.querySelector('.bar');
  const parts = [...keypad.querySelectorAll('.part')], links = [...bar.querySelectorAll('li a')], keys = [...keypad.querySelectorAll('.scene a')];
  const classic = () => document.documentElement.dataset.view === 'classic';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = false;

  // The part on the screen, or -1 on the first screen.
  const current = () => parts.findLastIndex((part) => part.getBoundingClientRect().top < innerHeight / 2);

  function mark() {
    if (!classic()) return;
    const here = current();
    bar.classList.toggle('on', scrollY > innerHeight * 0.6);
    links.forEach((link, i) => { if (i === here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
  }

  function press(i) {
    keys[i].classList.add('down');
    setTimeout(() => keys[i].classList.remove('down'), 190);
  }

  function show() {
    mark();
    if (shown || !classic() || still.matches || scrollY > 10) return;
    shown = true;
    keys.forEach((_, i) => setTimeout(press, 700 + i * 190, i));
  }

  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  addEventListener('viewchange', show);
  addEventListener('load', show);

  // Experience and Education share a letter. It goes to the second one only from the first.
  addEventListener('keydown', ({ key, ctrlKey, metaKey, altKey, repeat }) => {
    if (!classic() || ctrlKey || metaKey || altKey || repeat) return;
    const to = { p: 0, d: 1, e: current() === 2 ? 3 : 2, s: 4, c: 5 }[key.toLowerCase()];
    if (to === undefined) return;
    press(to);
    parts[to].scrollIntoView();
  });
})();
