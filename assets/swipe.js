// On phones every section is a page, and a swipe to the side turns it, as in a story. Bars at the top show where you are.
// The browser does the sideways scrolling itself. This adds the bars, and turns the page for people who swipe up, too.
(() => {
  const main = document.querySelector('main'), sections = [...main.children], steps = document.getElementById('steps');
  const sideways = matchMedia('(max-width: 760px) and (min-height: 541px)');
  const bars = [...steps.children];
  let page = 0, turnedAt = 0, from = null;

  function show(n) {
    page = n;
    bars.forEach((bar, i) => {
      bar.classList.toggle('seen', i <= n);
      if (i === n) bar.setAttribute('aria-current', 'true'); else bar.removeAttribute('aria-current');
    });
    steps.classList.toggle('light', sections[n].classList.contains('purple'));
  }
  main.addEventListener('scroll', () => {
    if (!sideways.matches) return;
    const n = Math.round(main.scrollLeft / main.clientWidth);
    if (n !== page && sections[n]) show(n);
  }, { passive: true });
  show(0);

  function turn(by) {
    const next = Math.min(sections.length - 1, Math.max(0, page + by));
    main.scrollTo({ left: next * main.clientWidth }); // The style sheet decides whether it glides.
  }

  // Something inside the page that still scrolls up or down keeps its own swipes.
  function scrolls(target) {
    for (let box = target; box && box !== main; box = box.parentElement) {
      if (box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY)) return true;
    }
    return false;
  }

  main.addEventListener('touchstart', ({ touches, target }) => {
    from = sideways.matches && touches.length === 1 && !scrolls(target) ? { x: touches[0].clientX, y: touches[0].clientY } : null;
  }, { passive: true });
  main.addEventListener('touchend', ({ changedTouches: [end] }) => {
    if (!from) return;
    const across = Math.abs(end.clientX - from.x), up = from.y - end.clientY;
    from = null;
    if (Math.abs(up) > 50 && Math.abs(up) > across * 1.5) turn(Math.sign(up));
  }, { passive: true });

  // A narrow window on a computer has a wheel and a keyboard instead.
  main.addEventListener('wheel', ({ deltaX, deltaY, target, timeStamp }) => {
    if (!sideways.matches || Math.abs(deltaY) < 10 || Math.abs(deltaX) > Math.abs(deltaY) || scrolls(target)) return;
    if (timeStamp - turnedAt < 700) return;
    turnedAt = timeStamp;
    turn(Math.sign(deltaY));
  }, { passive: true });
  addEventListener('keydown', ({ key, target }) => {
    const by = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[key];
    if (by && sideways.matches && target === document.body) turn(by);
  });
})();
