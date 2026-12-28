// The story on the first card of the classic view. The line below it has one stop for each step.
(() => {
  const steps = [...document.querySelectorAll('.step')], line = document.querySelector('.line');
  const stops = [...line.children], onward = document.querySelector('.onward');
  let now = 0;

  function go(to) {
    now = to;
    steps.forEach((step, i) => step.classList.toggle('on', i === now));
    stops.forEach((stop, i) => {
      stop.classList.toggle('done', i < now);
      if (i === now) stop.setAttribute('aria-current', 'step'); else stop.removeAttribute('aria-current');
    });
    onward.textContent = now === steps.length - 1 ? 'Start over' : 'Next';
  }

  stops.forEach((stop, i) => stop.addEventListener('click', () => go(i)));
  onward.addEventListener('click', () => go((now + 1) % steps.length));
  line.addEventListener('keydown', ({ key }) => {
    const to = now + ({ ArrowRight: 1, ArrowLeft: -1 }[key] ?? 0);
    if (to === now || !steps[to]) return;
    go(to);
    stops[to].focus();
  });
})();
