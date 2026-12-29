// The keypad of the classic homepage. The links work without this file. It types my name once on arrival, lets the same
// letters on a real keyboard press the keys, and marks the part on the screen on the small keypad at the top.
(() => {
  const keypad = document.querySelector('.keypad'), bar = keypad.querySelector('.bar'), now = keypad.querySelector('.now');
  const parts = [...keypad.querySelectorAll('.part')], links = [...bar.querySelectorAll('li a')], keys = [...keypad.querySelectorAll('.scene a')];
  const classic = () => document.documentElement.dataset.view === 'classic';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let typed = false;

  // The part on the screen, or -1 on the first screen.
  const current = () => parts.findLastIndex((part) => part.getBoundingClientRect().top < innerHeight / 2);

  function mark() {
    if (!classic()) return;
    const here = current();
    bar.classList.toggle('on', scrollY > innerHeight * 0.6);
    links.forEach((link, i) => { if (i === here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    now.textContent = links[here]?.getAttribute('aria-label') ?? '';
  }

  function press(i) {
    keys[i].classList.add('down');
    setTimeout(() => keys[i].classList.remove('down'), 190);
  }

  function type() {
    mark();
    if (typed || !classic() || still.matches || scrollY > 10) return;
    typed = true;
    keys.forEach((_, i) => setTimeout(press, 700 + i * 230, i));
  }

  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  addEventListener('viewchange', type);
  addEventListener('load', type);

  // My name has two A's. The letter goes to the second one only from the first.
  addEventListener('keydown', ({ key, ctrlKey, metaKey, altKey, repeat }) => {
    if (!classic() || ctrlKey || metaKey || altKey || repeat) return;
    const to = { a: current() === 0 ? 3 : 0, r: 1, h: 2, m: 4 }[key.toLowerCase()];
    if (to === undefined) return;
    press(to);
    parts[to].scrollIntoView();
  });
})();
