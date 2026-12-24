// The Menu button opens the control room, a wall with a picture of every section.
// Sound bars play on the section you came from. On wider screens an arrow leads back to the top.
(() => {
  const menu = document.getElementById('menu'), wall = document.getElementById('wall'), up = document.getElementById('up');
  const links = [...wall.querySelectorAll('li a')];
  const sections = links.map((link) => document.querySelector(link.hash));

  // The section on the screen. The last one counts once the page can scroll no further.
  function current() {
    const line = Math.min(innerHeight * 0.4, 280);
    let found = -1;
    sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= line) found = i; });
    return found >= 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2 ? sections.length - 1 : found;
  }

  // The pictures are copies of drawings already on the page, made the first time the wall opens.
  const pictures = [
    ['#facts .portrait', '-40 -8 880 550'], ['#experience .clip'], ['#education .clip'], ['#experience .card + .card .clip', '430 395 460 290'],
    ['#projects .clip'], ['#demos .clip', '250 0 270 170'], ['#safe', '-70 -32 500 294'], ['#contact .art', '330 330 640 400'],
  ];
  function build() {
    links.forEach((link, i) => {
      const [from, view] = pictures[i], picture = document.querySelector(from).cloneNode(true);
      ['id', 'role', 'aria-label'].forEach((name) => picture.removeAttribute(name));
      picture.setAttribute('aria-hidden', 'true');
      picture.classList.remove('away', 'art');
      if (view) { picture.setAttribute('viewBox', view); picture.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }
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

  new IntersectionObserver(([first]) => up.classList.toggle('on', !first.isIntersecting && scrollY > 0), { rootMargin: '-25% 0px 0px' })
    .observe(document.getElementById('intro'));
})();
