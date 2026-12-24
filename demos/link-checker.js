// Link and QR Code Checker: reads what the visitor enters, applies the rules and shows the result.
import { $, el, copy } from './ui.js';
import { check, defang } from './link-rules.js';

const SAMPLES = [
  ['Fake sign-in page', 'https://paypal.com.account-check.example/verify/login'],
  ['Swapped letters', 'https://rnicrosoft.example/password'],
  ['Hidden destination', 'http://www.google.com@192.0.2.10/refund'],
  ['Unexpected app file', 'https://parcel-update.example/tracker.apk'],
  ['Fake refund payment', 'upi://pay?pa=refund-desk@examplebank&pn=Refund%20Support&am=4999&cu=INR'],
  ['Ordinary page', 'https://www.example.com/about']
];
const STATE_NAMES = { risk: 'Risk', care: 'Caution', ok: 'No issue' };
// The QR reader does better at some sizes than others, so a picture is tried at several.
const QR_SIZES = [1000, 500, 1800, 700, 1400, 300];

function say(text) {
  $('message').textContent = text;
  $('message').hidden = !text;
}

function checkList(checks) {
  return el('ul', { class: 'checks' }, checks.map(({ state, name, why }) =>
    el('li', {}, el('span', { class: `state ${state}` }, STATE_NAMES[state]), el('div', {}, el('h3', {}, name), el('p', {}, why)))));
}

// Shows the address with its main domain highlighted, because that part decides where the link leads.
function highlighted({ url, host, domain }) {
  const endOfHost = url.indexOf('/', 8);
  const hostAt = url.indexOf(host, url.lastIndexOf('@', endOfHost) + 1);
  const domainAt = hostAt + host.length - domain.length;
  return el('p', { class: 'address' }, 'Main domain highlighted: ', el('br'),
    url.slice(0, domainAt), el('b', {}, domain), url.slice(domainAt + domain.length));
}

function linkDetails(result) {
  const report = [
    `Result: ${result.title}`, `Link: ${result.safe}`, `Main domain: ${defang(result.domain)}`,
    ...result.checks.filter(({ state }) => state !== 'ok').map(({ state, name }) => `${STATE_NAMES[state]}: ${name}`)
  ].join('\n');
  return [
    highlighted(result), checkList(result.checks), el('h3', {}, 'Report'),
    el('p', { class: 'small' }, 'The link is written so it can’t be clicked by accident.'), el('pre', {}, report),
    el('button', { type: 'button', onclick: (event) => copy(event.currentTarget, report) }, 'Copy report')
  ];
}

function paymentDetails(result) {
  return [
    el('dl', { class: 'details' }, result.details.map(([name, value]) =>
      el('div', {}, el('dt', {}, name), el('dd', {}, value.slice(0, 200))))),
    checkList(result.checks)
  ];
}

function show(raw, fromQR = false) {
  const result = check(raw), panel = $('result');
  if (result.error) {
    panel.hidden = true;
    panel.replaceChildren();
    say(fromQR ? `The QR code contains plain text and no link: ${raw.slice(0, 200)}` : result.error);
    return;
  }
  say('');
  const details = { url: linkDetails, payment: paymentDetails }[result.kind] || (() => [el('pre', {}, raw.slice(0, 500))]);
  panel.replaceChildren(
    el('div', { class: `verdict ${result.verdict}` }, el('h2', {}, result.title), el('p', {}, result.summary)),
    ...details(result));
  panel.hidden = false;
  panel.focus({ preventScroll: true });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  panel.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
}

// Returns the text in a QR code, or null. jsQR comes from the script tag before this module.
function readQR(image) {
  const canvas = el('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  for (const size of QR_SIZES) {
    const scale = Math.min(1, size / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    context.fillStyle = '#fff'; // Transparent pictures need a white background.
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    const found = window.jsQR(data, width, height);
    if (found && found.data) return found.data;
  }
  return null;
}

async function checkImage(source) {
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
  } catch {
    say('That image couldn’t be opened. Try a PNG or JPG.');
    return;
  }
  const text = readQR(image);
  if (text) {
    $('link').value = text;
    show(text, true);
  } else {
    $('result').hidden = true;
    say('No QR code was found in that image. Try a clearer, closer picture.');
  }
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  show($('link').value);
});
$('qr').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  await checkImage(url);
  URL.revokeObjectURL(url);
  event.target.value = '';
});
$('sample-qr').addEventListener('click', () => checkImage('sample-qr.png'));
$('samples').append(...SAMPLES.map(([name, link]) => el('button', {
  type: 'button',
  onclick: () => { $('link').value = link; show(link); }
}, name)));
