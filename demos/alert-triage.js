// Mobile Alert Triage: shows one alert at a time, checks each decision and ends with a shift report.
import { $, el, copy } from './ui.js';
import { ALERTS } from './triage-alerts.js';

let answers = {}; // Alert id -> { real, action }
let current = 0;

const verdictName = (real) => (real ? 'Real threat' : 'False alarm');
const allReviewed = () => Object.keys(answers).length === ALERTS.length;

function grade(alert) {
  const answer = answers[alert.id];
  return { verdict: answer.real === alert.real, action: answer.action === alert.best };
}

function showQueue() {
  $('queue').replaceChildren(...ALERTS.map((alert, i) => {
    const state = answers[alert.id] ? 'Reviewed' : 'New';
    return el('li', {}, el('button', { type: 'button', 'aria-current': i === current && 'true', onclick: () => open(i) },
      el('strong', {}, alert.title), el('span', {}, `${alert.id}, ${alert.time}. ${state}`)));
  }));
  $('progress').firstChild.textContent = `${Object.keys(answers).length} of ${ALERTS.length} reviewed`;
}

function choices(title, name, options, picked, locked) {
  return el('fieldset', {}, el('legend', {}, title), options.map((option, i) =>
    el('label', {},
      el('input', { type: 'radio', name, value: String(i), required: true, checked: picked === i, disabled: locked }),
      el('span', {}, option))));
}

// On wide screens the queue and the alert fit on the screen together, so the page scrolls to the queue above the alert.
function scrollToPanel(panel) {
  panel.focus({ preventScroll: true });
  const place = (matchMedia('(min-width: 1041px)').matches && panel.closest('.board')) || panel;
  const { top } = place.getBoundingClientRect();
  if (top < 0 || top > innerHeight * 0.3) place.scrollIntoView({ block: 'start' });
}

function decisionForm(alert, answer) {
  const verdict = answer && (answer.real ? 0 : 1);
  const form = el('form', {},
    choices('What is this?', 'real', ['Real threat', 'False alarm'], verdict, !!answer),
    choices('What should happen first?', 'action', alert.actions, answer && answer.action, !!answer));
  if (answer) return form;

  form.append(el('button', { class: 'main' }, 'Submit decision'));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    answers[alert.id] = { real: data.get('real') === '0', action: Number(data.get('action')) };
    open(current, true);
    const feedback = $('alert').querySelector('.feedback');
    feedback.focus({ preventScroll: true });
    feedback.scrollIntoView({ block: 'nearest' });
    if (allReviewed()) showReport();
  });
  return form;
}

function feedbackFor(alert) {
  const result = grade(alert);
  let heading = `This is a ${verdictName(alert.real).toLowerCase()}`;
  if (result.verdict) heading = result.action ? 'Good decision' : 'Correct classification, but a different first step is better';

  const next = ALERTS.findIndex((other) => !answers[other.id]);
  const button = allReviewed()
    ? el('button', { class: 'main', type: 'button', onclick: () => scrollToPanel($('summary')) }, 'View shift report')
    : el('button', { class: 'main', type: 'button', onclick: () => open(next) }, 'Next alert');
  return el('div', { class: 'feedback', tabindex: -1 },
    el('div', {},
      el('h3', {}, heading),
      !result.action && el('p', {}, `Best first step: ${alert.actions[alert.best]}.`),
      el('p', {}, alert.why),
      alert.attack && el('p', {}, `MITRE ATT&CK: ${alert.attack}`)),
    button);
}

function open(i, stay = false) {
  current = i;
  showQueue();
  const alert = ALERTS[i], answer = answers[alert.id], panel = $('alert');
  panel.replaceChildren(
    el('div', { class: 'alert-head' },
      el('h2', {}, alert.title),
      el('p', { class: 'small' }, `${alert.id}, ${alert.time}. Source: ${alert.source}`)),
    el('p', {}, alert.story),
    el('div', { class: 'case' },
      el('div', {},
        el('table', { class: 'table' }, el('tbody', {}, alert.facts.map(([name, value]) =>
          el('tr', {}, el('th', { scope: 'row' }, name), el('td', {}, value))))),
        el('details', {}, el('summary', {}, `Example ${alert.tool} search`), el('pre', {}, alert.query))),
      decisionForm(alert, answer)));
  if (answer) panel.append(feedbackFor(alert));
  if (!stay) scrollToPanel(panel);
}

function reportText() {
  return ['Simulated shift report', ...ALERTS.map((alert) => {
    const answer = answers[alert.id], result = grade(alert);
    const note = result.verdict && result.action ? '' : ' (Review recommended)';
    return `${alert.id} ${alert.title}: ${verdictName(answer.real)}. First step: ${alert.actions[answer.action]}.${note}`;
  })].join('\n');
}

function showReport() {
  const results = ALERTS.map(grade);
  const verdicts = results.filter((r) => r.verdict).length, actions = results.filter((r) => r.action).length;
  const missed = ALERTS.filter((a) => a.real && !answers[a.id].real).length;
  const extra = ALERTS.filter((a) => !a.real && answers[a.id].real).length;
  const report = reportText();
  $('summary').replaceChildren(
    el('h2', {}, 'Shift report'),
    el('p', {}, `You classified ${verdicts} of ${ALERTS.length} alerts correctly and chose the best first step for ${actions} of ${ALERTS.length}.`),
    el('p', {}, missed ? `${missed} real ${missed > 1 ? 'threats were' : 'threat was'} closed as a false alarm.` : 'No real threats were missed.'),
    el('p', {}, extra ? `${extra} false ${extra > 1 ? 'alarms were' : 'alarm was'} treated as a threat.` : 'No false alarms were escalated.'),
    el('pre', {}, report),
    el('div', { class: 'row' },
      el('button', { type: 'button', onclick: (event) => copy(event.currentTarget, report) }, 'Copy report'),
      el('button', { type: 'button', onclick: restart }, 'Start again')));
  $('summary').hidden = false;
}

function restart() {
  answers = {};
  $('summary').hidden = true;
  open(0);
}

open(0, true);
