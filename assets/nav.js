// The Menu button opens the control room, a wall with a picture of every section.
// A red light marks the section you came from. On wider screens an arrow leads back to the top.
(() => {
  const menu = document.getElementById('menu'), wall = document.getElementById('wall'), up = document.getElementById('up');
  const links = [...wall.querySelectorAll('li a')];
  const sections = links.map((link) => document.querySelector(link.hash));

  // The section on the screen. One that the visitor chose counts while its top is in view.
  // The last one counts once the page can scroll no further.
  function current() {
    const main = document.querySelector('main');
    if (main.scrollWidth > main.clientWidth + 1) { // On phones the sections stand side by side.
      const lefts = sections.map((section) => section.getBoundingClientRect().left);
      const chosen = links.findIndex((link) => link.hash === location.hash);
      if (Math.abs(lefts[chosen]) < innerWidth / 2) return chosen;
      return sections.findIndex((section, i) => section.parentElement === main && Math.abs(lefts[i]) < innerWidth / 2);
    }
    const tops = sections.map((section) => section.getBoundingClientRect().top);
    const chosen = links.findIndex((link) => link.hash === location.hash);
    if (tops[chosen] > -80 && tops[chosen] < innerHeight - 80) return chosen;
    if (sections.at(-1).getBoundingClientRect().bottom <= innerHeight + 2) return sections.length - 1;
    const line = Math.min(innerHeight * 0.4, 280);
    let found = -1;
    tops.forEach((top, i) => {
      const inside = i > 0 && sections[i - 1].contains(sections[i]); // Education is a card in the experience section.
      if (top <= line && !inside) found = i;
    });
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

  new IntersectionObserver(([first]) => up.classList.toggle('on', !first.isIntersecting && first.boundingClientRect.top < 0), { rootMargin: '-25% 0px 0px' })
    .observe(document.getElementById('intro'));
})();
