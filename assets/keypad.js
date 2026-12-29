// The keyboard of the classic homepage. The links work without this file. It lets the same letters on a real keyboard press
// the keys, and marks the part on the screen in the menu bar.
(() => {
  const keypad = document.querySelector('.keypad'), bar = keypad.querySelector('.bar'), list = bar.querySelector('ul');
  const parts = [...keypad.querySelectorAll('.part')], links = [...bar.querySelectorAll('li a')], keys = [...keypad.querySelectorAll('.board a')];
  const classic = () => document.documentElement.dataset.view === 'classic';

  // The part on the screen, or -1 on the first screen.
  const current = () => parts.findLastIndex((part) => part.getBoundingClientRect().top < innerHeight / 2);

  function mark() {
    if (!classic()) return;
    const here = current();
    bar.classList.toggle('on', scrollY > innerHeight * 0.6);
    links.forEach((link, i) => { if (i === here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    if (here < 0) return;
    list.style.setProperty('--left', `${links[here].offsetLeft}px`);
    list.style.setProperty('--wide', `${links[here].offsetWidth}px`);
  }

  function press(i) {
    keys[i].classList.add('down');
    setTimeout(() => keys[i].classList.remove('down'), 190);
  }

  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  addEventListener('viewchange', mark);
  addEventListener('load', mark);

  addEventListener('keydown', ({ key, ctrlKey, metaKey, altKey, repeat }) => {
    if (!classic() || ctrlKey || metaKey || altKey || repeat) return;
    const to = 'wepdsc'.indexOf(key.toLowerCase());
    if (to < 0 || key.length > 1) return;
    press(to);
    parts[to].scrollIntoView();
  });
})();
