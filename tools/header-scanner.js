// HeaderHound: asks a helper service for a website and shows a grade for its security headers.
import { $, el } from '../demos/ui.js';
import { grade, headersWereHidden } from './header-rules.js';

// A browser can't read another site's headers directly, so this public service fetches the page and passes them on.
const HELPER = 'https://corsproxy.io/?';
const STATES = { pass: 'Good', warn: 'Could be better', fail: 'Missing' };

function say(title, text) {
  $('message').replaceChildren(el('strong', {}, title), text);
  $('message').hidden = false;
}

function show(address, { score, letter, results }) {
  const count = (state) => String(results.filter((result) => result.state === state).length);
  $('grade').textContent = letter;
  $('grade').className = letter;
  $('score').textContent = `${score} / 100`;
  $('checked').textContent = address;
  Object.keys(STATES).forEach((state) => { $(state).textContent = count(state); });
  $('checks').replaceChildren(...results.map(({ name, why, value, state, tip }) =>
    el('li', { class: state },
      el('div', { class: 'top' }, el('h2', {}, name), el('span', { class: 'state' }, STATES[state])),
      el('p', {}, why),
      el('p', { class: value ? 'value' : 'value none' }, value || 'Not found'),
      el('p', { class: 'tip' }, tip))));
  $('results').hidden = false;
}

async function scan(input) {
  $('message').hidden = true;
  $('results').hidden = true;
  let address;
  try {
    address = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`).href;
  } catch {
    say('That address can’t be read', 'Try something like https://example.com.');
    return;
  }

  $('loading').hidden = false;
  $('scan').disabled = true;
  try {
    const response = await fetch(HELPER + encodeURIComponent(address));
    if (!response.ok) throw new Error(`The answer was ${response.status}`); // These headers may be the helper's own.
    const headers = Object.fromEntries(response.headers);
    if (headersWereHidden(headers)) {
      say('No grade this time', 'The helper service didn’t pass on this website’s security headers, so a grade would be a guess. ' +
        'To see them yourself, run curl -I with the address, or open the Network tab in your browser’s developer tools.');
    } else {
      show(address, grade(headers));
    }
  } catch {
    say('That website couldn’t be checked', 'The helper service may be down, or it may not be allowed to fetch this address.');
  } finally {
    $('loading').hidden = true;
    $('scan').disabled = false;
  }
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  scan($('address').value.trim());
});
$('samples').addEventListener('click', (event) => {
  const { url } = event.target.dataset;
  if (!url) return;
  $('address').value = url;
  scan(url);
});
