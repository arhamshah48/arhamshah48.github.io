// The computer on the first screen. Its menu opens everyday security problems in plain words, and a game. Each choice
// plays a note, and the keyboard below moves with the music.
import { $, el } from '../demos/ui.js';
import { createMusic, whiteKey } from './music.js';
import { ROUNDS } from './scam-rounds.js';

const PLAYED = 5; // Rounds in one game.
const options = [...document.querySelectorAll('#options button')], pianoKeys = document.querySelectorAll('.keys i');
const topics = [...document.querySelectorAll('.topic')];

// ---------------------------------------------------------------- Spot the scam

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

  function fill(...content) {
    $('game').replaceChildren(...content);
    $('game').firstChild.focus({ preventScroll: true });
  }

  function ask(n) {
    const { ask: title, real, scam, why } = rounds[n];
    const answer = el('div', { class: 'verdict', role: 'status' });
    const buttons = shuffle([real, scam]).map((text) => el('button', { type: 'button', onclick: () => choose(text) }, text));

    function choose(text) {
      const right = text === scam;
      if (right) score += 1;
      music[right ? 'right' : 'wrong']();
      buttons.forEach((button) => {
        button.disabled = true;
        if (button.textContent === scam) button.classList.add('scam');
      });
      const last = n === PLAYED - 1;
      const next = el('button', { type: 'button', class: 'next', onclick: () => (last ? finish() : ask(n + 1)) }, last ? 'See your score' : 'Next');
      answer.append(el('p', {}, el('b', {}, right ? 'You got it. ' : 'That one is real. '), why));
      answer.after(next);
      next.focus({ preventScroll: true });
    }
    fill(el('p', { class: 'ask', tabindex: -1 }, el('b', {}, `${title}. Which is the scam?`), el('span', {}, `${n + 1} of ${PLAYED}`)),
      el('div', { class: 'choices' }, buttons), answer);
  }

  function finish() {
    music.finish();
    fill(el('p', { class: 'score', tabindex: -1 }, `You spotted ${score} of ${PLAYED}.`),
      el('p', {}, score === PLAYED ? 'Nothing gets past you.' : 'These tricks work on everyone. That’s why my job exists.'),
      el('p', { class: 'after' }, el('button', { type: 'button', class: 'next', onclick: play }, 'Play again'),
        el('a', { href: 'demos/alert-triage.html', target: '_blank', rel: 'noopener', 'aria-describedby': 'new-tab' }, 'Try a security shift')));
  }

  ask(0);
}

// ---------------------------------------------------------------- the menu and the music

const still = matchMedia('(prefers-reduced-motion: reduce)');
let watching = false;
const switches = [...document.querySelectorAll('.sound')], sections = [...document.querySelectorAll('main section')];

const music = createMusic({
  // The section in the middle of the screen decides which instrument plays the melody.
  section: () => sections.findLastIndex((section) => section.getBoundingClientRect().top < innerHeight / 2),
  // The keyboard plays along.
  onNote(pitch) {
    const key = pianoKeys[whiteKey(pitch) + (pitch >= 72 ? 7 : 0)];
    if (key && !still.matches) key.animate([{ backgroundColor: '#ffe27a', transform: 'translateY(4px)' }, { backgroundColor: '#fff', transform: 'none' }], 380);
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
addEventListener('viewchange', ({ detail }) => music.hush(detail === 'classic'));

// On wide screens the menu stays next to what it opened. On smaller ones the answer takes its place until it is closed.
const intro = $('intro'), wide = matchMedia('(min-width: 1001px)');
function show(name) {
  $('game').hidden = name !== 'game';
  topics.forEach((topic) => { topic.hidden = topic.id !== `topic-${name}`; });
  options.forEach((option) => option.setAttribute('aria-pressed', String(option.dataset.run === name)));
}
function close() {
  const chosen = options.find((option) => option.getAttribute('aria-pressed') === 'true');
  intro.classList.remove('open');
  options.forEach((option) => option.setAttribute('aria-pressed', 'false'));
  chosen?.focus({ preventScroll: true });
}
$('close').addEventListener('click', close);
intro.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !wide.matches && intro.classList.contains('open')) close();
});
options.forEach((option, i) => {
  option.disabled = false;
  option.addEventListener('click', () => {
    music.key(i);
    show(option.dataset.run);
    intro.classList.add('open');
    if (option.dataset.run === 'game') play();
    else if (!wide.matches) $('close').focus({ preventScroll: true });
    if (innerHeight < 541) $('screen').scrollIntoView({ block: 'nearest' }); // A phone on its side.
  });
});
if (wide.matches) options[0].setAttribute('aria-pressed', 'true');
