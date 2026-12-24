import { $, el, table, python } from './ui.js';

const run = python($('status'));
const knobs = $('knobs');
const NAMES = ['Password guessing', 'Password spraying', 'Stolen session', 'MFA fatigue'];
const RESULT = { failure: 'failed', success: 'worked', denied: 'rejected', approved: 'approved' };
const ACTION = { sign_in: 'Sign-in', mfa_push: 'MFA prompt', role_change: 'Role change', mail_rule: 'Mail rule' };
const EXAMPLE = `# Flag anyone who signs in between midnight and 5 a.m.
def my_rule(events):
    late = [e for e in sign_ins(events, "success") if e.time.hour < 5]
    for user, visits in group(late, lambda e: e.user).items():
        yield visits, f"{user} signed in at {visits[0].time:%H:%M}"
`;
let seed = 7, log = '', answers = null, custom = null, practice = null, latest = 0;
$('code').value = EXAMPLE;

const many = (n, word) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : word.endsWith('s') ? 'es' : 's'}`;
const clock = (iso) => iso.slice(11, 16);

function settings() {
  const data = new FormData(knobs);
  return {
    fail_limit: +data.get('fail_limit'), spray_accounts: +data.get('spray_accounts'),
    window_minutes: +data.get('window_minutes'), mfa_prompts: +data.get('mfa_prompts'),
    trusted_ips: data.get('vpn') ? ['192.0.2.77'] : []
  };
}

async function hunt() {
  const turn = ++latest;
  const s = settings();
  [s.fail_limit, s.spray_accounts, s.window_minutes, s.mfa_prompts].forEach((v, i) => { $('o' + (i + 1)).textContent = v; });
  const result = await run('threat_hunter', 'hunt', { text: log, settings: s, answers, custom }, 6);
  if (turn === latest) show(result);
  return result;
}

function show(r) {
  $('game').removeAttribute('aria-busy');
  const s = r.score;
  if (s) {
    const extra = s.false_alarms, done = !s.missed.length && !extra;
    $('score').textContent = done ? 'All 4 attacks caught, with no false alarms. Nicely tuned.'
      : `${s.caught.length} of 4 attacks caught, with ${extra || 'no'} false alarm${extra === 1 ? '' : 's'}`;
    $('score').classList.toggle('won', done);
  } else $('score').textContent = r.incidents.length ? `${r.incidents.length} incident${r.incidents.length > 1 ? 's' : ''} found in your log` : 'Nothing suspicious found in your log';
  $('counts').textContent = `${many(r.events, 'event')}, ${many(r.accounts, 'account')} and ${many(r.addresses, 'address')}. ${many(r.alerts, 'alert')} joined into ${many(r.incidents.length, 'incident')}.${r.skipped ? ` ${many(r.skipped, 'line')} could not be read, because the format is unknown.` : ''}`;
  $('attacks').hidden = !s;
  $('attacks').replaceChildren(...(s ? NAMES.map((n) => el('li', { class: s.caught.includes(n) ? 'yes' : 'no' }, el('strong', {}, s.caught.includes(n) ? 'Caught' : 'Missed'), n)) : []));
  $('found').textContent = `Incidents (${r.incidents.length})`;
  const open = $('incidents').querySelector('details[open]')?.dataset.title;
  $('incidents').replaceChildren(...r.incidents.map((i, n) => incident(i, n, open ? open === i.title : n === 0)));
  if (!r.incidents.length) $('incidents').append(el('p', {}, 'No incidents with these settings.'));
  chart(r);
}

function incident(i, n, open) {
  return el('details', { class: 'incident ' + i.severity, open, 'data-title': i.title },
    el('summary', {}, el('span', { class: 'n' }, String(n + 1)), el('span', {}, el('strong', {}, i.title), el('span', { class: 'small' }, `${i.severity[0].toUpperCase() + i.severity.slice(1)}, score ${i.score}, started at ${clock(i.alerts[0].start)}`))),
    i.alerts.map((a) => el('div', { class: 'alert' },
      el('p', {}, el('strong', {}, a.message), ' ', el('code', {}, a.technique)),
      el('details', {}, el('summary', {}, `See the evidence (${a.count} event${a.count === 1 ? '' : 's'})`),
        table(['Time', 'Account', 'Event', 'Address', 'City'], a.events.map((e) => [e.time.slice(11, 19), e.user, `${ACTION[e.action] || e.action} ${RESULT[e.result] || e.result}`, e.ip || '-', e.city || '-']), 'Evidence'),
        a.count > a.events.length && el('p', { class: 'small' }, 'First four and last four events shown.')))),
    el('h3', {}, 'First steps'), el('ul', {}, i.steps.map((x) => el('li', {}, x))));
}

// Stacked bars for each half hour, with a numbered marker where each incident starts.
function chart(r) {
  const holder = $('chart');
  const slots = new Map();
  r.chart.forEach((c) => { const t = Date.parse(c.time); const s = slots.get(t) || { good: 0, bad: 0 }; s[c.kind] = c.count; slots.set(t, s); });
  if (!slots.size) { holder.replaceChildren(el('p', {}, 'There is nothing to draw.')); $('chart-table').replaceChildren(); return; }
  const times = [...slots.keys()].sort((a, b) => a - b), step = 18e5;
  const from = Math.floor(times[0] / 36e5) * 36e5, to = times[times.length - 1] + step;
  if ((to - from) / step > 400) { holder.replaceChildren(el('p', {}, 'This log covers many days, so only the incidents below are shown.')); $('chart-table').replaceChildren(); return; }
  const count = (to - from) / step, W = Math.max(300, holder.clientWidth || 900), H = 230, left = 34, top = 34, bottom = 26;
  const most = Math.max(...[...slots.values()].map((s) => s.good + s.bad)), tick = most > 40 ? 20 : most > 16 ? 10 : 5, high = Math.ceil(most / tick) * tick;
  const x = (t) => left + (t - from) / step * (W - left) / count, y = (v) => top + (H - top - bottom) * (1 - v / high), w = Math.max(2, Math.min(24, (W - left) / count - 2));
  const S = (tag, props, ...kids) => el(tag, { svg: true, ...props }, ...kids);
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Sign-in events through the day. The table below holds the same numbers.' });
  for (let v = 0; v <= high; v += tick) svg.append(S('line', { x1: left, x2: W, y1: y(v), y2: y(v), class: 'rule' }), S('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, String(v)));
  const every = W < 560 ? 12 : 6;
  for (let i = 0; i <= count; i += every) { const t = from + i * step; if (x(t) < W - 20) svg.append(S('text', { x: x(t), y: H - 6 }, new Date(t).toISOString().slice(11, 16))); }
  const tip = el('div', { class: 'tip', hidden: true });
  times.forEach((t) => {
    const s = slots.get(t), cx = x(t) + 1, base = y(0);
    if (s.good) svg.append(S('rect', { x: cx, width: w, y: y(s.good), height: base - y(s.good), class: 'good', rx: 2 }));
    if (s.bad) svg.append(S('rect', { x: cx, width: w, y: y(s.good + s.bad), height: Math.max(1, y(s.good) - y(s.good + s.bad) - (s.good ? 2 : 0)), class: 'bad-bar', rx: 2 }));
    svg.append(S('rect', { x: x(t), width: (W - left) / count, y: top, height: H - top - bottom, class: 'hit',
      onpointerenter: () => { tip.hidden = false; tip.textContent = `${new Date(t).toISOString().slice(11, 16)}: ${s.good} worked, ${s.bad} failed or rejected`; tip.style.left = Math.min(W - 230, Math.max(0, x(t) - 100)) + 'px'; },
      onpointerleave: () => { tip.hidden = true; } }));
  });
  let last = -99;
  r.incidents.map((i, n) => [Date.parse(i.alerts[0].start), n]).sort((a, b) => a[0] - b[0]).forEach(([t, n]) => {
    const px = Math.max(x(t), last + 24, left + 10); last = px;
    svg.append(S('line', { x1: x(t), x2: x(t), y1: 26, y2: y(0), class: 'mark' }), S('circle', { cx: px, cy: 13, r: 11, class: 'dot' }), S('text', { x: px, y: 18, 'text-anchor': 'middle', class: 'dot-n' }, String(n + 1)));
  });
  holder.replaceChildren(el('p', { class: 'legend' }, el('span', { class: 'k good' }), 'Worked', el('span', { class: 'k bad-bar' }), 'Failed or rejected'), el('div', { class: 'plot' }, svg, tip));
  $('chart-table').replaceChildren(table(['Half hour', 'Worked', 'Failed or rejected'], times.map((t) => [new Date(t).toISOString().slice(11, 16), String(slots.get(t).good), String(slots.get(t).bad)]), 'Events in each half hour'));
}

async function newDay(number) {
  seed = number;
  [log, answers] = await run('threat_hunter', 'make_shift', { seed });
  practice = { log, answers };
  $('back').hidden = true;
  $('file-says').textContent = '';
  await hunt();
}

const problem = (error) => { $('score').textContent = error.message; };
let wait;
knobs.addEventListener('input', () => { $('tip').textContent = ''; clearTimeout(wait); wait = setTimeout(() => hunt().catch(problem), 120); });
knobs.addEventListener('submit', (e) => e.preventDefault());
$('fresh').addEventListener('click', () => { $('tip').textContent = ''; newDay(seed + 1 + Math.floor(Math.random() * 900)).catch(problem); });
$('reset').addEventListener('click', () => { knobs.reset(); $('tip').textContent = ''; hunt().catch(problem); });
$('hint').addEventListener('click', async () => {
  const { score } = await hunt();
  $('tip').textContent = !score ? 'Hints work on the practice day only.'
    : score.missed.includes('Password spraying') ? 'One attacker tries many accounts, slowly. Lower the number of accounts, or look back over more minutes.'
      : score.missed.length ? 'A limit is too high for one of the attacks. Lower it a little at a time.'
        : score.false_alarms && !settings().trusted_ips.length ? 'Two people seem to reach Vancouver in minutes. Look at the address they used.'
          : score.false_alarms ? 'Someone’s phone still has an old password, and Monday-morning typing isn’t perfect. Raise a limit slightly.'
            : 'Nothing left to fix. Try a new day, because good rules should keep working.';
});

$('run').addEventListener('click', async () => {
  const before = custom;
  custom = $('code').value;
  $('code-says').textContent = 'Running…';
  try {
    const r = await hunt();
    const mine = r.incidents.flatMap((i) => i.alerts).filter((a) => a.technique === 'Custom').length;
    $('code-says').textContent = mine ? `Your rule raised ${mine} alert${mine > 1 ? 's' : ''}. Find them under Incidents.` : 'Your rule ran and found nothing.';
    $('remove').hidden = false;
  } catch (error) { custom = before; $('code-says').textContent = error.message; }
});
$('remove').addEventListener('click', () => { custom = null; $('remove').hidden = true; $('code-says').textContent = 'Your rule was removed.'; hunt().catch(problem); });

$('file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (file.size > 8e6) { $('file-says').textContent = 'That file is larger than 8 MB. Try a smaller part of it.'; return; }
  log = await file.text();
  answers = null;
  try {
    const r = await hunt();
    $('file-says').textContent = r.events ? `Read ${file.name}. The results above now come from your file.` : `No sign-in events were found in ${file.name}.`;
  } catch (error) { $('file-says').textContent = error.message; }
  $('back').hidden = false;
});
$('back').addEventListener('click', () => { ({ log, answers } = practice); $('back').hidden = true; $('file-says').textContent = ''; hunt().catch(problem); });
$('save').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([practice ? practice.log : log], { type: 'application/x-ndjson' }));
  el('a', { href: url, download: `practice-day-${seed}.jsonl` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

newDay(seed).catch(problem);
