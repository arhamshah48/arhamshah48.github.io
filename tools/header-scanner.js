// HeaderHound: reads the response headers a visitor pastes and shows a grade. Nothing leaves the page.
import { $, el } from '../demos/ui.js';
import { grade, parseHeaders } from './header-rules.js';

const STATES = { pass: 'Good', warn: 'Could be better', fail: 'Missing' };
// Two made-up websites, so visitors can try the tool without a terminal.
const EXAMPLES = {
  strong: `HTTP/2 200
content-type: text/html; charset=utf-8
strict-transport-security: max-age=63072000; includeSubDomains; preload
content-security-policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: camera=(), microphone=(), geolocation=()
cross-origin-opener-policy: same-origin`,
  weak: `HTTP/1.1 200 OK
Content-Type: text/html
Server: Apache/2.4.1
Strict-Transport-Security: max-age=300
Content-Security-Policy: script-src * 'unsafe-inline' 'unsafe-eval'
X-XSS-Protection: 1; mode=block`
};

function say(title, text) {
  $('results').hidden = true;
  $('message').replaceChildren(el('strong', {}, title), text);
  $('message').hidden = false;
}

function show({ score, letter, results }, status, count) {
  const number = (state) => String(results.filter((result) => result.state === state).length);
  $('message').hidden = true;
  $('grade').textContent = letter;
  $('grade').className = letter;
  $('score').textContent = `${score} / 100`;
  $('checked').textContent = `${count} header${count === 1 ? '' : 's'} read` + (status >= 300 && status < 400
    ? '. This reply only sends visitors to another address, so check that address too.' : '');
  Object.keys(STATES).forEach((state) => { $(state).textContent = number(state); });
  $('checks').replaceChildren(...results.map(({ name, why, value, state, tip }) =>
    el('li', { class: state },
      el('div', { class: 'top' }, el('h2', {}, name), el('span', { class: 'state' }, STATES[state])),
      el('p', {}, why),
      el('p', { class: value ? 'value' : 'value none' }, value || 'Not found'),
      el('p', { class: 'tip' }, tip))));
  $('results').hidden = false;
  $('results').focus({ preventScroll: true });
  $('results').scrollIntoView({ block: 'start' });
}

function check() {
  const { status, headers } = parseHeaders($('headers').value);
  const count = Object.keys(headers).length;
  if (count) show(grade(headers), status, count);
  else say('No headers found', 'Paste lines such as “x-frame-options: DENY”. The steps below show how to copy them from a website.');
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  check();
});
$('samples').addEventListener('click', (event) => {
  const { example } = event.target.dataset;
  if (!example) return;
  $('headers').value = EXAMPLES[example];
  check();
});
