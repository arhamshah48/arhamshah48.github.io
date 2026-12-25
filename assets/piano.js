// The piano on the homepage. Each key plays its note, and I explain one everyday security problem in a speech bubble.
import { $, el } from '../demos/ui.js';
import { createMusic, whiteKey } from './music.js';
import { ROUNDS } from './scam-rounds.js';

const PLAYED = 5; // Rounds in one game.
const keys = [...document.querySelectorAll('.keys button')], topics = [...document.querySelectorAll('.topic')];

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
        el('a', { href: 'demos/alert-triage.html' }, 'Try a security shift')));
  }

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

// A pressed key swaps the text next to me for the speech bubble. Closing it brings the text back.
const intro = $('intro'), bubble = $('bubble');
function show(name) {
  intro.classList.toggle('talking', Boolean(name));
  bubble.hidden = !name;
  $('game').hidden = name !== 'game';
  topics.forEach((topic) => { topic.hidden = topic.id !== `topic-${name}`; });
  keys.forEach((key) => key.setAttribute('aria-pressed', String(key.dataset.run === name)));
}
function close() {
  const pressed = keys.find((key) => key.getAttribute('aria-pressed') === 'true');
  show(null);
  pressed?.focus({ preventScroll: true });
}
$('close').addEventListener('click', close);
intro.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !bubble.hidden) close();
});

keys.forEach((key, i) => {
  key.disabled = false;
  key.addEventListener('click', () => {
    music.key(i);
    show(key.dataset.run);
    if (key.dataset.run === 'game') play();
    if (innerHeight < 541) bubble.scrollIntoView({ block: 'nearest' }); // A phone on its side.
    if (!still.matches) {
      key.querySelector('.tone').animate([{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.2 },
        { opacity: 0, transform: 'translate(14px,-90px) rotate(14deg)' }], { duration: 1100, easing: 'ease-out' });
    }
  });
});
