import { $, el, table, copy, python } from './ui.js';
import { SAMPLES } from './email-samples.js';

const run = python($('status'));
const TITLE = { high: 'Treat this as phishing', care: 'Check before you act', low: 'No warning signs found' };
const NEXT = {
  high: 'Don’t click, reply or open the attachment. Report it, then delete it.',
  care: 'Confirm with the sender another way, such as a phone number you already have.',
  low: 'The sender checks and content look normal. Stay alert if it asks for something unusual.'
};
const LEVEL = { risk: 'Warning', care: 'Caution', ok: 'Good sign' };
let latest = 0;

const wait = (s) => s < 0 ? `${Math.abs(s)} seconds before the last stop` : s < 90 ? `${s} second${s === 1 ? '' : 's'} later` : `${Math.round(s / 60)} minutes later`;

async function examine(move) {
  const turn = ++latest;
  $('report').setAttribute('aria-busy', 'true');
  let r;
  try { r = await run('email_forensics', 'analyse', { raw: $('raw').value, company: $('company').value.trim() }); }
  catch (error) { if (turn === latest) $('report').replaceChildren(el('h2', {}, 'This email could not be read'), el('p', {}, error.message)); return; }
  finally { if (turn === latest) $('report').removeAttribute('aria-busy'); }
  if (turn !== latest) return;
  const all = [...r.indicators.domains, ...r.indicators.addresses, ...r.indicators.hashes];
  $('report').replaceChildren(
    el('div', { class: 'verdict ' + r.verdict }, el('h2', {}, TITLE[r.verdict]), el('p', {}, `Risk score ${r.score} of 100. ${NEXT[r.verdict]}`)),
    el('dl', { class: 'details' }, [['Subject', r.subject], ['Name shown', r.from_name || 'none'], ['Real address', r.from || 'none'], ['Replies go to', r.reply_to || 'the same address'], ['Date', r.date]]
      .map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v || 'not given')))),
    el('h2', { class: 'gap' }, 'Sender checks'),
    el('ul', { class: 'stamps' }, Object.entries(r.checks).map(([k, v]) => el('li', { class: v === 'pass' ? 'pass' : ['missing', 'none'].includes(v) ? 'none' : 'fail' }, el('strong', {}, k.toUpperCase()), v === 'none' ? 'not signed' : v === 'softfail' ? 'soft fail' : v))),
    el('h2', { class: 'gap' }, 'What stands out'),
    el('ul', { class: 'checks' }, r.findings.map((f) => el('li', {}, el('span', { class: 'state ' + f.level }, LEVEL[f.level]), el('div', {}, el('h3', {}, f.title), el('p', {}, f.why))))),
    el('h2', { class: 'gap' }, 'The route it took'),
    r.hops.length ? el('ol', { class: 'route' }, r.hops.map((h) => el('li', {}, el('strong', {}, h.from), h.ip && ` (${h.ip})`, el('br'), `handed it to ${h.by}`, h.when && el('span', { class: 'small' }, `${h.when.slice(0, 10)}, ${h.when.slice(11, 19)} UTC${h.delay === null ? '' : ', ' + wait(h.delay)}`)))) : el('p', {}, 'No delivery record was found.'),
    r.links.length > 0 && el('h2', { class: 'gap' }, 'Links'),
    r.links.length > 0 && table(['Text shown', 'Really opens', 'Notes'], r.links.map((l) => [l.text || '(plain link)', el('code', {}, l.url), l.notes.join(', ') || 'nothing unusual']), 'Links in the email'),
    r.files.length > 0 && el('h2', { class: 'gap' }, 'Attachments'),
    r.files.length > 0 && table(['File', 'What it really is', 'Notes'], r.files.map((f) => [f.name, `${f.type}, ${f.size.toLocaleString('en')} bytes`, f.notes.join(', ') || 'nothing unusual']), 'Attachments'),
    el('h2', { class: 'gap' }, 'Details for a report'), el('p', {}, 'Addresses are written so nobody can click them by accident.'),
    el('pre', {}, all.join('\n')),
    el('div', { class: 'row' }, el('button', { type: 'button', onclick: (e) => copy(e.currentTarget, all.join('\n')) }, 'Copy these details')));
  if (move) $('report').scrollIntoView({ block: 'start' });
}

SAMPLES.forEach((s, i) => $('samples').append(el('button', { type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false', onclick: () => choose(s, i) }, s.name)));
function choose(sample, index) {
  [...$('samples').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  $('raw').value = sample.text;
  $('company').value = sample.company;
  return examine(false);
}
$('go').addEventListener('click', () => examine(true));
$('raw').addEventListener('input', () => [...$('samples').children].forEach((b) => b.setAttribute('aria-pressed', 'false')));
$('file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (file.size > 15e6) { $('report').replaceChildren(el('p', {}, 'That file is larger than 15 MB, so it was not opened.')); return; }
  [...$('samples').children].forEach((b) => b.setAttribute('aria-pressed', 'false'));
  $('raw').value = await file.text();
  examine(true);
});
choose(SAMPLES[0], 0);
