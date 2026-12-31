// The desk of the classic homepage. The links work without this file. It types the title of a key on the monitor, lets the
// same letters on a real keyboard press the keys, and marks the part on the screen in the menu bar.
(() => {
  const keypad = document.querySelector('.keypad'), bar = keypad.querySelector('.bar'), list = bar.querySelector('ul');
  const parts = [...keypad.querySelectorAll('.part')], links = [...bar.querySelectorAll('li a')], keys = [...keypad.querySelectorAll('.board a')];
  const pick = bar.querySelector('.pick'), letter = pick.querySelector('b'), title = pick.querySelector('span');
  const board = keypad.querySelector('.board'), line = board.querySelector('.screen span'), hint = line.textContent;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), LETTER = 24, READ = 320; // milliseconds
  let shown = hint, typing, leaving, ready = 0, through = false;
  const classic = () => document.documentElement.dataset.view === 'classic';

  // The part on the screen, or -1 on the first screen.
  const current = () => parts.findLastIndex((part) => part.getBoundingClientRect().top < innerHeight / 2);

  function mark() {
    if (!classic()) return;
    const here = current();
    bar.classList.toggle('on', scrollY > innerHeight * 0.6);
    if (!bar.classList.contains('on')) unfold(false);
    links.forEach((link, i) => { if (i === here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); });
    if (here < 0) return;
    list.style.setProperty('--left', `${links[here].offsetLeft}px`);
    list.style.setProperty('--wide', `${links[here].offsetWidth}px`);
    name(keys[here].title, links[here].dataset.key);
  }

  // The menu of a phone: the button names the part on the screen and flows to the width of the title. It opens the list.
  function name(text, key) {
    if (title.textContent === text && pick.style.width) return;
    const before = pick.offsetWidth;
    title.textContent = text;
    letter.textContent = key;
    pick.setAttribute('aria-label', `${text}, all sections`);
    pick.style.width = 'max-content';
    const after = pick.offsetWidth;
    if (!after) { pick.style.width = ''; return; } // hidden on a computer
    pick.style.width = `${before}px`;
    pick.getBoundingClientRect();
    pick.style.width = `${after}px`;
  }

  function unfold(yes) {
    bar.classList.toggle('open', yes);
    pick.setAttribute('aria-expanded', yes);
  }

  function write(text) {
    clearInterval(typing);
    shown = line.textContent = text;
  }

  // Types the text on the monitor, unless it is there already.
  function type(text) {
    if (text === shown) return;
    write(still.matches ? text : '');
    shown = text;
    ready = performance.now() + READ + (still.matches ? 0 : text.length * LETTER);
    if (!still.matches) typing = setInterval(() => {
      line.textContent = text.slice(0, line.textContent.length + 1);
      if (line.textContent === text) clearInterval(typing);
    }, LETTER);
  }

  // The page moves on once the title can be read, or after the longest wait.
  function press(i, longest = Infinity) {
    keys[i].classList.add('down');
    setTimeout(() => keys[i].classList.remove('down'), 190);
    type(keys[i].title);
    clearTimeout(leaving);
    leaving = setTimeout(() => {
      through = true;
      keys[i].click();
      through = false;
    }, current() < 0 ? Math.min(longest, ready - performance.now()) : 0);
  }

  pick.addEventListener('click', () => unfold(!bar.classList.contains('open')));
  bar.addEventListener('click', ({ target }) => { if (target.closest('a')) unfold(false); });
  bar.addEventListener('focusout', ({ relatedTarget }) => { if (relatedTarget && !bar.contains(relatedTarget)) unfold(false); });
  addEventListener('pointerdown', ({ target }) => { if (!bar.contains(target)) unfold(false); });
  bar.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape' || !bar.classList.contains('open')) return;
    unfold(false);
    pick.focus();
  });

  board.addEventListener('pointerover', ({ target }) => { const key = target.closest('a'); if (key) type(key.title); });
  board.addEventListener('click', (event) => {
    const i = keys.indexOf(event.target.closest('a'));
    if (through || i < 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // The last key downloads the resume, so the page stays where it is.
    if (i === parts.length) { type(keys[i].title); return; }
    event.preventDefault();
    press(i);
  });
  // The list presses the same keys: a mouse holds the key of its row down, and a row that is pressed presses its key.
  keypad.querySelectorAll('.facts > li').forEach((row, i) => {
    row.addEventListener('pointerenter', ({ pointerType }) => {
      if (pointerType !== 'mouse') return;
      keys[i].classList.add('down');
      type(keys[i].title);
    });
    row.addEventListener('pointerleave', () => keys[i].classList.remove('down'));
    row.querySelector('h2 a').addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      press(i, 380);
    });
  });
  // While the keys land, see intro.js, the monitor names each of them.
  board.addEventListener('animationend', ({ animationName, target }) => {
    if (animationName !== 'cover') return;
    write(target.title);
    if (target === keys.at(-1)) setTimeout(() => { if (shown === target.title) type(hint); }, 700);
  });

  // When a second link is pressed while the page still glides to the first one, the browser sometimes stops at the first.
  // Once the page rests, it goes on to the last link, unless the visitor has moved the page in the meantime.
  let goal = null;
  keypad.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.defaultPrevented) goal = document.querySelector(link.hash);
  });
  addEventListener('scrollend', () => {
    if (goal && Math.abs(goal.getBoundingClientRect().top) > 2) goal.scrollIntoView();
    goal = null;
  });
  ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach((name) => addEventListener(name, () => { goal = null; }, { passive: true, capture: true }));

  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', () => { pick.style.width = ''; mark(); });
  addEventListener('viewchange', mark);
  addEventListener('load', mark);

  addEventListener('keydown', ({ key, ctrlKey, metaKey, altKey, repeat }) => {
    if (!classic() || ctrlKey || metaKey || altKey || repeat) return;
    const to = 'wepdsc'.indexOf(key.toLowerCase());
    if (to < 0 || key.length > 1) return;
    press(to);
  });
})();
