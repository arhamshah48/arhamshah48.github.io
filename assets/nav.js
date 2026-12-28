// The Menu button opens the control room, a wall with a picture of every section.
// A red light marks the section you came from. On wider screens an arrow leads back to the top.
(() => {
  const menu = document.getElementById('menu'), wall = document.getElementById('wall'), up = document.getElementById('up');
  const links = [...wall.querySelectorAll('li a')];
  const sections = links.map((link) => document.querySelector(link.hash));

  // The section on the screen. One that the visitor chose counts while its top is in view.
  // The last one counts once the page can scroll no further.
  function current() {
    const tops = sections.map((section) => section.getBoundingClientRect().top);
    const chosen = links.findIndex((link) => link.hash === location.hash);
    if (tops[chosen] > -80 && tops[chosen] < innerHeight - 80) return chosen;
    if (sections.at(-1).getBoundingClientRect().bottom <= innerHeight + 2) return sections.length - 1;
    const line = Math.min(innerHeight * 0.4, 280);
    let found = -1;
    tops.forEach((top, i) => { if (top <= line) found = i; });
    return found;
  }

  // The pictures are copies of drawings already on the page, made the first time the wall opens.
  const pictures = [
    ['#projects .clip'], ['#demos .clip', '250 0 270 170'], ['#experience .clip'], ['#education .clip'],
    ['#experience .card + .card .clip', '430 395 460 290', 'xMinYMid slice'], ['#contact .film img'],
  ];
  function build() {
    links.forEach((link, i) => {
      const [from, view, fit = 'xMidYMid slice'] = pictures[i], picture = document.querySelector(from).cloneNode(true);
      ['id', 'role', 'aria-label'].forEach((name) => picture.removeAttribute(name));
      picture.setAttribute('aria-hidden', 'true');
      picture.classList.remove('away');
      if (view) { picture.setAttribute('viewBox', view); picture.setAttribute('preserveAspectRatio', fit); }
      link.querySelector('.shot').append(picture);
    });
  }

  menu.addEventListener('click', () => {
    if (!wall.querySelector('.shot > *')) build();
    const here = current();
    links.forEach((link, i) => { if (i === here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    wall.showModal();
    wall.querySelector('h2').focus(); // Otherwise phones draw a ring around the first button.
    wall.scrollTop = 0;
  });
  wall.addEventListener('click', (event) => { if (event.target.closest('a, button')) wall.close(); });
  menu.hidden = false;

  // Phones show a strip of the page behind their own buttons, and pulling past the end shows more of it. It takes the
  // colour of the section on the screen, so that no white edge appears below it.
  const root = document.documentElement, screens = [...document.querySelectorAll('main section')];
  let shown = screens[0];
  function paint() {
    const { backgroundColor } = getComputedStyle(shown);
    root.style.backgroundColor = backgroundColor === 'rgba(0, 0, 0, 0)' ? '' : backgroundColor;
  }
  const middle = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) shown = entry.target; });
    paint();
  }, { rootMargin: '-50% 0px -50% 0px' });
  screens.forEach((section) => middle.observe(section));
  addEventListener('viewchange', paint);

  new IntersectionObserver(([first]) => {
    // The classic view hides the section, which then measures 0 and counts as past, so the buttons are there after the
    // switch to the colourful view.
    const past = !first.isIntersecting && first.boundingClientRect.top <= 0;
    up.classList.toggle('on', past);
    menu.parentElement.classList.toggle('past', past);
  }, { rootMargin: '-25% 0px 0px' })
    .observe(document.getElementById('intro'));
})();
