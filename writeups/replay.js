// Turns the list of steps on a project page into a player. Commands type themselves, then the results appear.
(() => {
  const root = document.querySelector('.replay');
  const steps = [...root.querySelectorAll('.steps > li')], board = root.querySelector('.board');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  let now = 0, playing = false, turn = 0;

  const bar = make('div', { className: 'bar' });
  const play = make('button', { type: 'button', className: 'go', textContent: 'Play' });
  const back = make('button', { type: 'button', textContent: 'Back' });
  const next = make('button', { type: 'button', textContent: 'Next' });
  const where = make('p', { className: 'where' });
  bar.append(play, back, next, where);
  const rail = make('ol', { className: 'rail' });
  steps.forEach((step, i) => {
    const button = make('button', { type: 'button' }), item = make('li', {});
    button.dataset.n = i + 1;
    button.append(make('span', { textContent: step.querySelector('h3').textContent }));
    button.addEventListener('click', () => { pause(); show(i, true); });
    item.append(button);
    rail.append(item);
  });
  const box = root.querySelector('.stagebox');
  box.prepend(bar, rail);
  root.classList.add('live');

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // The board collects what each step showed.
  function update(i) {
    const mode = steps[i].dataset.doors;
    if (mode) {
      const doors = board.querySelector('.doors');
      doors.classList.toggle('more', /odd|gone/.test(mode));
      doors.querySelectorAll('i').forEach((door) => {
        const extra = door.classList.contains('extra');
        door.className = (extra ? 'extra ' : '') + (extra ? (mode.includes('gone') ? 'gone' : mode.includes('odd') ? 'odd' : '') : mode.split(' ')[0]);
      });
    }
    board.querySelectorAll('.finds span').forEach((f) => f.classList.toggle('found', Number(f.dataset.at) <= i + 1));
    const note = steps[i].dataset.note;
    if (note) board.querySelector('p').textContent = note;
  }

  async function show(i, animate) {
    const mine = ++turn;
    now = i;
    steps.forEach((s, n) => { s.classList.toggle('now', n === i); s.inert = n !== i; s.querySelectorAll('.hush').forEach((l) => l.classList.remove('hush')); s.querySelectorAll('[data-full]').forEach((c) => { c.textContent = c.dataset.full; }); });
    [...rail.children].forEach((item, n) => {
      item.className = n < i ? 'past' : '';
      if (n === i) item.firstChild.setAttribute('aria-current', 'step'); else item.firstChild.removeAttribute('aria-current');
    });
    if (rail.scrollWidth > rail.clientWidth) rail.scrollTo({ left: rail.children[i].offsetLeft - rail.clientWidth / 2 });
    where.textContent = `Step ${i + 1} of ${steps.length}`;
    back.disabled = i === 0;
    next.disabled = i === steps.length - 1;
    if (animate && !still.matches) {
      const lines = [...steps[i].querySelectorAll('.screen > *')];
      lines.forEach((l) => l.classList.add('hush'));
      await sleep(250);
      for (const line of lines) {
        if (turn !== mine) return;
        if (line.classList.contains('cmd')) {
          const text = line.dataset.full = line.dataset.full || line.textContent;
          line.textContent = '';
          line.classList.remove('hush');
          for (let n = 1; n <= text.length; n += 2) {
            if (turn !== mine) { line.textContent = text; return; }
            line.textContent = text.slice(0, n + 1);
            await sleep(24);
          }
          await sleep(260);
        } else { line.classList.remove('hush'); await sleep(300); }
      }
    }
    if (turn !== mine) return;
    update(i);
    if (!playing) return;
    // Leave enough time to read before moving on.
    await sleep(1500 + steps[i].textContent.trim().split(/\s+/).length * 130);
    if (turn !== mine || !playing) return;
    if (i + 1 < steps.length) show(i + 1, true); else pause();
  }
  function pause() { playing = false; play.textContent = now === steps.length - 1 ? 'Play again' : 'Play'; }
  play.addEventListener('click', () => {
    if (playing) { turn++; show(now, false); pause(); return; }
    playing = true;
    play.textContent = 'Pause';
    show(now === steps.length - 1 ? 0 : now, true);
  });
  back.addEventListener('click', () => { pause(); show(now - 1, true); });
  next.addEventListener('click', () => { pause(); show(now + 1, true); });
  show(0, false);
})();
