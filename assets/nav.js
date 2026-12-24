// The menu button opens the control room, a wall with a picture of every section.
// Beside it, the red cable plugs into the socket of the section on the screen.
(() => {
  const menu = document.getElementById('menu'), wall = document.getElementById('wall');
  const plug = document.getElementById('plug'), rope = document.getElementById('rope');
  const links = [...menu.querySelectorAll('a')];
  const sections = links.map((link) => document.querySelector(link.hash));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, now = -1, at, before = 0;

  // Draws the cable from the monitor to the marked socket. Returns true while the plug is still moving.
  function draw(time) {
    // The plug covers the same share of the distance each second, however fast the screen refreshes.
    const step = 1 - Math.exp(-Math.min(time - before, 60) / 95);
    before = time;
    if (now < 0) return false;
    const link = links[now], tall = menu.offsetHeight > menu.offsetWidth;
    const socket = getComputedStyle(link, '::before'), size = (name) => parseFloat(socket[name]);
    const goal = [link.offsetLeft + link.offsetWidth / 2, link.offsetTop + size('top') + size('borderTopWidth') + size('height') / 2];
    if (!at || still.matches) at = goal;
    at = at.map((n, i) => (Math.abs(goal[i] - n) < 0.4 ? goal[i] : n + (goal[i] - n) * step));
    const [x, y] = at, desk = menu.querySelector('button'), from = desk.offsetTop + desk.offsetHeight / 2;
    if (tall) {
      const down = from + 30;
      rope.setAttribute('d', `M${desk.offsetLeft} ${from}C-6 ${from} -6 ${from + 6} -6 ${down}V${Math.max(down, y - 34)}C-6 ${y + 6} 4 ${y + 18} ${x} ${y}`);
    } else {
      const right = desk.offsetLeft + desk.offsetWidth, up = links[0].offsetLeft + 2;
      rope.setAttribute('d', `M${right} ${from}C${up} ${from} ${right} 2 ${up} 2H${Math.max(up, x - 34)}C${x - 12} 2 ${x - 4} 6 ${x} ${y}`);
    }
    plug.setAttribute('transform', `translate(${x} ${y})`);
    return at[0] !== goal[0] || at[1] !== goal[1];
  }

  function update(time = 0) {
    frame = 0;
    const line = Math.min(innerHeight * 0.4, 280);
    let next = -1;
    sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= line) next = i; });
    if (next >= 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) next = sections.length - 1;
    menu.classList.toggle('on', next >= 0);
    if (next !== now) {
      now = next;
      if (now < 0) at = null;
      links.forEach((link, i) => {
        link.classList.toggle('past', i < now);
        if (i === now) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
      });
    }
    if (draw(time)) queue();
  }
  function queue() { if (!frame) frame = requestAnimationFrame(update); }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { at = null; queue(); });
  if (document.fonts) document.fonts.ready.then(() => { at = null; queue(); });
  update();

  // The pictures are copies of drawings already on the page, made the first time the wall opens.
  const pictures = [
    ['#facts img'], ['#experience .clip'], ['#education .clip'], ['#experience .card + .card .clip', '430 395 460 290'],
    ['#projects .clip'], ['#demos .clip', '250 0 270 170'], ['#safe', '-70 -32 500 294'], ['#contact .art', '330 330 640 400'],
  ];
  function build() {
    wall.querySelector('ul').append(...links.map((link, i) => {
      const item = document.createElement('li'), a = item.appendChild(document.createElement('a'));
      const shot = a.appendChild(document.createElement('span')), name = a.appendChild(document.createElement('span'));
      const [from, view] = pictures[i], picture = document.querySelector(from).cloneNode(true);
      a.href = link.hash; name.textContent = link.textContent; name.className = 'name'; shot.className = 'shot';
      picture.removeAttribute('id'); picture.removeAttribute('role'); picture.removeAttribute('aria-label');
      picture.classList.remove('away', 'art');
      if (view) { picture.setAttribute('viewBox', view); picture.setAttribute('preserveAspectRatio', 'xMidYMid slice'); }
      if (picture.alt) picture.alt = ''; else picture.setAttribute('aria-hidden', 'true');
      shot.append(picture);
      return item;
    }));
  }
  menu.querySelector('button').addEventListener('click', () => {
    if (!wall.querySelector('li')) build();
    wall.querySelectorAll('li a').forEach((a, i) => { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    wall.showModal();
    wall.scrollTop = 0;
  });
  wall.addEventListener('click', (event) => { if (event.target.closest('a, button')) wall.close(); });
})();
