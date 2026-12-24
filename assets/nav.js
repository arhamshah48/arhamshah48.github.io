// The menu is a patch panel: the red cable plugs into the section on the screen.
// The small monitor on it opens the control room, a wall with a picture of every section.
(() => {
  const menu = document.getElementById('menu'), wall = document.getElementById('wall');
  const plug = document.getElementById('plug'), rope = document.getElementById('rope'), label = menu.querySelector('.here');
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
    const goal = [link.offsetLeft + link.offsetWidth / 2, link.offsetTop + parseFloat(getComputedStyle(link, '::before').top) + 13];
    if (!at || still.matches) at = goal;
    at = at.map((n, i) => (Math.abs(goal[i] - n) < 0.4 ? goal[i] : n + (goal[i] - n) * step));
    const [x, y] = at, desk = menu.querySelector('button'), mid = desk.offsetLeft + desk.offsetWidth / 2;
    const from = desk.offsetTop + (tall ? 24 : 14);
    rope.setAttribute('d', tall
      ? `M${mid - 18} ${from}C-6 ${from} -6 ${from + 8} -6 ${from + 32}V${Math.max(from + 32, y - 40)}C-6 ${y + 6} 4 ${y + 20} ${x} ${y}`
      : `M${mid} ${from}C${mid} 0 ${mid + 6} 2 ${mid + 26} 2H${Math.max(mid + 26, x - 34)}C${x - 12} 2 ${x - 4} 6 ${x} ${y}`);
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
      links.forEach((link, i) => { if (i === now) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
      place();
    }
    if (draw(time)) queue();
  }
  // On a phone only the marked section has room for its name.
  function place() {
    if (now < 0) return;
    label.textContent = links[now].textContent;
    const middle = links[now].offsetLeft + links[now].offsetWidth / 2, width = label.offsetWidth;
    label.style.left = `${Math.max(6, Math.min(menu.offsetWidth - width - 6, middle - width / 2))}px`;
  }
  function queue() { if (!frame) frame = requestAnimationFrame(update); }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { at = null; place(); queue(); });
  if (document.fonts) document.fonts.ready.then(place);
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
