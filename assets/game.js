// Crack the Code. The safe plays a short tune, and the visitor plays it back. Each round adds one note.
// The keys also light up, so the game works without sound.
(() => {
  const begin = document.getElementById('begin'), status = document.getElementById('status');
  const safe = document.getElementById('safe'), wheel = safe.querySelector('.wheel');
  const bolts = [...safe.querySelectorAll('.bolt')], panel = document.querySelector('.notes');
  const keys = [...panel.querySelectorAll('button')];
  const FIRST = 3, ROUNDS = bolts.length;
  let code = [], played = 0, round = 0, tries = 0, game = 0;

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  function ready(on) {
    panel.classList.toggle('ready', on);
    keys.forEach((key) => { key.setAttribute('aria-disabled', String(!on)); });
  }
  function press(key, ms) {
    window.PIANO.play(Number(key.dataset.note));
    key.classList.add('on');
    setTimeout(() => key.classList.remove('on'), ms);
  }
  async function show(text) {
    const mine = game;
    ready(false);
    played = 0;
    status.textContent = text;
    await wait(1100);
    for (const n of code) {
      if (mine !== game) return;
      press(keys[n], 340);
      await wait(520);
    }
    if (mine !== game) return;
    status.textContent = `Your turn. Play back ${code.length} notes.`;
    ready(true);
  }
  function add() {
    let next;
    // Never the same note three times in a row.
    do next = Math.floor(Math.random() * keys.length);
    while (code.length > 1 && next === code[code.length - 1] && next === code[code.length - 2]);
    code.push(next);
  }
  function start() {
    game += 1;
    window.PIANO.hush();
    code = []; round = 0; tries = 0;
    while (code.length < FIRST) add();
    safe.classList.remove('unlocked');
    wheel.style.transform = '';
    bolts.forEach((bolt) => bolt.classList.remove('lit'));
    begin.textContent = 'Start again';
    show('Round 1 of 5. Watch the keys.');
  }
  async function solved() {
    const mine = game;
    ready(false);
    bolts[round].classList.add('lit');
    round += 1;
    wheel.style.transform = `rotate(${round * 90}deg)`;
    const options = Math.pow(keys.length, code.length).toLocaleString('en-CA');
    if (round < ROUNDS) {
      status.textContent = `Correct. A ${code.length}-note code has ${options} combinations.`;
      await wait(1900);
      if (mine !== game) return;
      add();
      show(`Round ${round + 1} of ${ROUNDS}. One more note.`);
      return;
    }
    await wait(500);
    if (mine !== game) return;
    safe.classList.add('unlocked');
    window.SONG.lastNote.forEach((pitch) => window.PIANO.play(pitch, 1.6));
    status.textContent = `The safe is open${tries ? '' : ', with no wrong notes'}! Your last code had ${options} combinations, up from 64. Passwords work the same way: longer is stronger.`;
    begin.textContent = 'Play again';
  }
  keys.forEach((key, n) => key.addEventListener('click', () => {
    // The keys stay focusable while the safe is playing, but only count on the visitor's turn.
    if (!panel.classList.contains('ready')) return;
    press(key, 180);
    if (n !== code[played]) {
      tries += 1;
      show('Wrong note. Here is the code again.');
      return;
    }
    played += 1;
    if (played === code.length) solved();
  }));
  begin.addEventListener('click', start);
})();
