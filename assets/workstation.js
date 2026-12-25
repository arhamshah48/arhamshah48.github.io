// The computer on the homepage. Each piano key plays its note, opens a small program, shows its source and runs it on the
// text in the box.
import { $, el } from '../demos/ui.js';
import { CHECKS, runCheck } from './checks.js';
import { createMusic, whiteKey } from './music.js';
import { ROUNDS } from './spot-rounds.js';

const PLAYED = 5; // Rounds in one game.
const MARKS = { high: '!', care: '?', low: '✓' };
const input = $('input'), result = $('result');
const keys = [...document.querySelectorAll('.keys button')];
let current, latest = 0, timer;

// ---------------------------------------------------------------- the programs

// Splits a line of JavaScript into strings, keywords, numbers, function names and the rest.
const TOKENS = /(`[^`]*`|'[^']*')|\b(function|const|let|for|of|return|if|else|new|async|await)\b|\b(\d+)\b|([A-Za-z]\w*)(?=\()/g;
const NAMES = ['string', 'word', 'number', 'call'];

function colour(line) {
  const parts = [];
  let from = 0;
  for (const found of line.matchAll(TOKENS)) {
    parts.push(line.slice(from, found.index));
    parts.push(el('span', { class: NAMES[found.slice(1).findIndex(Boolean)] }, found[0]));
    from = found.index + found[0].length;
  }
  return [...parts, line.slice(from)];
}

function showSource(run) {
  const lines = run.toString().split('\n');
  $('code').replaceChildren(...lines.map((line, i) => el('span', { class: 'line', style: `--n:${i}` }, colour(line), '\n')));
  $('screen').style.setProperty('--lines', lines.length);
}

async function showResult(fresh) {
  const turn = ++latest, { more } = CHECKS[current];
  const { level, title, details } = await runCheck(current, input.value);
  if (turn !== latest) return; // The visitor has typed more since.
  result.replaceChildren(el('div', { class: fresh ? 'answer fresh' : 'answer', 'data-level': level },
    el('p', { class: title.length > 40 ? 'title long' : 'title' }, el('i', { 'aria-hidden': true }, MARKS[level]), title),
    details.length > 0 && el('p', {}, details.slice(0, 3).join(', ')),
    more && el('a', { href: more[1] }, more[0])));
}

function open(name) {
  const { file, run, label, sample } = CHECKS[name];
  current = name;
  $('program').hidden = false;
  $('game').hidden = true;
  $('file').textContent = file;
  $('label').textContent = label;
  input.value = sample;
  input.rows = sample.split('\n').length;
  showSource(run);
  showResult(true);
}

input.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(showResult, 250);
});
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && input.rows === 1) event.preventDefault();
});

// ---------------------------------------------------------------- Spot the attack

function shuffle(list) {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

function play() {
  const rounds = shuffle(ROUNDS).slice(0, PLAYED);
  let score = 0;

  function show(...content) {
    $('game').replaceChildren(...content);
    $('game').firstChild.focus({ preventScroll: true });
  }

  function ask(n) {
    const { log, attack, normal, ordered, name, why } = rounds[n];
    const lines = ordered ? [attack, ...normal].sort() : shuffle([attack, ...normal]);
    const answer = el('div', { class: 'verdict', role: 'status' });
    const buttons = lines.map((line) => el('button', { type: 'button', onclick: () => choose(line) }, line));

    function choose(line) {
      const right = line === attack;
      if (right) score += 1;
      music[right ? 'right' : 'wrong']();
      buttons.forEach((button) => {
        button.disabled = true;
        if (button.textContent === attack) button.classList.add('attack');
        else if (button.textContent === line) button.classList.add('missed');
      });
      const last = n === PLAYED - 1;
      const next = el('button', { type: 'button', class: 'next', onclick: () => (last ? finish() : ask(n + 1)) }, last ? 'See your score' : 'Next log');
      answer.append(el('p', {}, el('b', {}, `${right ? 'Yes' : 'Not that one'}: ${name.toLowerCase().replace('sql', 'SQL')}. `), why));
      answer.after(next);
      next.focus({ preventScroll: true });
    }
    show(el('p', { class: 'ask', tabindex: -1 }, el('b', {}, `${log}: which line is the attack?`), el('span', {}, `${n + 1} of ${PLAYED}`)),
      el('div', { class: 'lines' }, buttons), answer);
  }

  function finish() {
    music.finish();
    show(el('p', { class: 'score', tabindex: -1 }, `You spotted ${score} of ${PLAYED}.`),
      el('p', {}, score === PLAYED ? 'Nothing got past you.' : 'Real logs have millions of lines, so good rules do the first pass.'),
      el('p', { class: 'after' }, el('button', { type: 'button', class: 'next', onclick: play }, 'Play again'),
        el('a', { href: 'demos/alert-triage.html' }, 'Take a full alert shift')));
  }

  $('program').hidden = true;
  $('game').hidden = false;
  $('file').textContent = 'spot-the-attack';
  ask(0);
}

// ---------------------------------------------------------------- the keys and the music

const still = matchMedia('(prefers-reduced-motion: reduce)');
let watching = false;
const switches = [...document.querySelectorAll('.sound')], sections = [...document.querySelectorAll('main > section')];

const music = createMusic({
  // The section in the middle of the screen decides which instrument plays the melody.
  section: () => sections.findLastIndex((section) => section.getBoundingClientRect().top < innerHeight / 2),
  // The piano plays along.
  onNote(pitch) {
    const key = keys[whiteKey(pitch)];
    if (key && !still.matches) key.querySelector('svg').animate([{ transform: 'none' }, { transform: 'translateY(-7px)' }, { transform: 'none' }], 260);
  },
  // Once there is music, a second switch follows the page whenever the one on the piano is out of sight.
  onStart() {
    if (watching) return;
    watching = true;
    new IntersectionObserver(([{ isIntersecting }]) => { document.querySelector('.corner .sound').hidden = isIntersecting; })
      .observe(document.querySelector('.panel'));
  }
});
switches.forEach((button) => button.addEventListener('click', () => {
  const on = music.toggle();
  switches.forEach((other) => other.setAttribute('aria-checked', String(on)));
}));
document.querySelector('.panel .sound').hidden = false;

// Until a key is pressed I stand in front of the screen. Closing the program brings me back.
const intro = $('intro'), screen = $('screen');
function close() {
  const pressed = keys.find((key) => key.getAttribute('aria-pressed') === 'true');
  intro.classList.remove('running');
  screen.inert = true;
  keys.forEach((key) => key.setAttribute('aria-pressed', 'false'));
  open(keys[0].dataset.run);
  pressed?.focus({ preventScroll: true });
}
$('close').addEventListener('click', close);
intro.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !screen.inert) close();
});

function press(key) {
  intro.classList.add('running');
  screen.inert = false;
  keys.forEach((other) => other.setAttribute('aria-pressed', String(other === key)));
  if (key.dataset.run === 'game') play();
  else open(key.dataset.run);
}
keys.forEach((key, i) => {
  key.disabled = false;
  key.addEventListener('click', () => {
    music.key(i);
    press(key);
    if (innerHeight < 541) screen.scrollIntoView({ block: 'nearest' }); // A phone on its side.
    if (!still.matches) {
      key.querySelector('.tone').animate([{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.2 },
        { opacity: 0, transform: 'translate(14px,-90px) rotate(14deg)' }], { duration: 1100, easing: 'ease-out' });
    }
  });
});
close();
result.setAttribute('aria-live', 'polite'); // Set after the first result, which nobody asked for.
