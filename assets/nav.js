// The Menu button opens the control room, a wall with a picture of every section.
// The red cable runs from the operator's headset to the screen you point at, or to the section you came from.
(() => {
  const menu = document.getElementById('menu'), wall = document.getElementById('wall');
  const plug = document.getElementById('plug'), rope = document.getElementById('rope'), band = document.getElementById('band');
  const room = wall.querySelector('.room'), wire = wall.querySelector('.wire'), list = wall.querySelector('ul');
  const links = [...list.querySelectorAll('a')];
  const sections = links.map((link) => document.querySelector(link.hash));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let here = -1, pick = -1, at, before = 0, frame;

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

  // The cable keeps to the gaps between the screens: up the middle, along a row, then into the socket.
  function draw(time = 0) {
    frame = 0;
    const step = 1 - Math.exp(-Math.min(time - before, 60) / 80);
    before = time;
    wire.style.visibility = pick < 0 ? 'hidden' : '';
    if (pick < 0 || !wall.open) return;
    const base = room.getBoundingClientRect(), socket = links[pick].querySelector('i').getBoundingClientRect(), hat = band.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(list).rowGap) / 2;
    const goal = [socket.left + socket.width / 2 - base.left, socket.top + socket.height / 2 - base.top, links[pick].getBoundingClientRect().bottom - base.top + gap];
    if (!at || still.matches) at = goal;
    at = at.map((n, i) => (Math.abs(goal[i] - n) < 0.4 ? goal[i] : n + (goal[i] - n) * step));
    const [x, y, row] = at, middle = base.width / 2, foot = hat.width ? hat.top - base.top + 3 : base.height + 12;
    const side = Math.sign(x - middle) || 1, r = Math.min(9, Math.abs(x - middle) / 2);
    rope.setAttribute('d', `M${middle} ${foot}V${row + r}Q${middle} ${row} ${middle + side * r} ${row}H${x - side * r}Q${x} ${row} ${x} ${row - r}V${y}`);
    plug.setAttribute('transform', `translate(${x} ${y})`);
    if (at.some((n, i) => n !== goal[i])) queue();
  }
  function queue() { if (!frame) frame = requestAnimationFrame(draw); }
  function choose(i) { if (i !== pick) { pick = i; queue(); } }

  menu.addEventListener('click', () => {
    if (!wall.querySelector('.shot > *')) build();
    here = pick = current();
    at = null;
    links.forEach((link, i) => { if (i === here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    wall.showModal();
    wall.scrollTop = 0;
    draw();
  });
  links.forEach((link, i) => {
    link.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') choose(i); });
    link.addEventListener('focus', () => choose(i));
  });
  list.addEventListener('pointerleave', () => choose(here));
  addEventListener('resize', () => { at = null; if (wall.open) queue(); });
  wall.addEventListener('click', (event) => { if (event.target.closest('a, button')) wall.close(); });
  menu.hidden = false;
})();
