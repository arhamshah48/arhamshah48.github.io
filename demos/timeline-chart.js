// Draws sign-in events through the day: stacked bars for each half hour, with a numbered marker where each
// incident starts. A table below the chart holds the same numbers.
import { el, table } from './ui.js';

const HALF_HOUR = 30 * 60 * 1000, HOUR = 2 * HALF_HOUR;
const HEIGHT = 230, LEFT = 34, TOP = 34, BOTTOM = 26; // The plot sits inside these margins, in pixels.
const MOST_SLOTS = 400; // About eight days. More bars than this would be too thin to read.

const svg = (tag, props, ...children) => el(tag, { svg: true, ...props }, ...children);
const clock = (time) => new Date(time).toISOString().slice(11, 16);

// Turns rows of { time, kind, count } into a map from time to { good, bad }.
function toSlots(rows) {
  const slots = new Map();
  rows.forEach(({ time, kind, count }) => {
    const key = Date.parse(time), slot = slots.get(key) || { good: 0, bad: 0 };
    slot[kind] = count;
    slots.set(key, slot);
  });
  return slots;
}

function tickSize(most) {
  if (most > 40) return 20;
  return most > 16 ? 10 : 5;
}

function chart(slots, times, incidents, width) {
  const from = Math.floor(times[0] / HOUR) * HOUR;
  const count = (times[times.length - 1] + HALF_HOUR - from) / HALF_HOUR;
  const most = Math.max(...[...slots.values()].map(({ good, bad }) => good + bad));
  const tick = tickSize(most), highest = Math.ceil(most / tick) * tick;
  const slotWidth = (width - LEFT) / count, barWidth = Math.max(2, Math.min(24, slotWidth - 2));
  const x = (time) => LEFT + (time - from) / HALF_HOUR * slotWidth;
  const y = (value) => TOP + (HEIGHT - TOP - BOTTOM) * (1 - value / highest);

  const drawing = svg('svg', {
    viewBox: `0 0 ${width} ${HEIGHT}`, role: 'img',
    'aria-label': 'Sign-in events through the day. The table below holds the same numbers.'
  });
  const tip = el('div', { class: 'tip', hidden: true });

  for (let value = 0; value <= highest; value += tick) {
    drawing.append(
      svg('line', { x1: LEFT, x2: width, y1: y(value), y2: y(value), class: 'rule' }),
      svg('text', { x: LEFT - 8, y: y(value) + 4, 'text-anchor': 'end' }, String(value)));
  }
  const labelEvery = width < 560 ? 12 : 6;
  for (let i = 0; i <= count; i += labelEvery) {
    const time = from + i * HALF_HOUR;
    if (x(time) < width - 20) drawing.append(svg('text', { x: x(time), y: HEIGHT - 6 }, clock(time)));
  }

  times.forEach((time) => {
    const { good, bad } = slots.get(time), left = x(time) + 1;
    if (good) {
      drawing.append(svg('rect', { x: left, width: barWidth, y: y(good), height: y(0) - y(good), class: 'good', rx: 2 }));
    }
    if (bad) {
      const gap = good ? 2 : 0; // Keeps the two colours apart.
      drawing.append(svg('rect', {
        x: left, width: barWidth, y: y(good + bad), height: Math.max(1, y(good) - y(good + bad) - gap), class: 'bad-bar', rx: 2
      }));
    }
    // An invisible area as tall as the plot, so thin bars are easy to point at.
    drawing.append(svg('rect', {
      x: x(time), width: slotWidth, y: TOP, height: HEIGHT - TOP - BOTTOM, class: 'hit',
      onpointerenter: () => {
        tip.hidden = false;
        tip.textContent = `${clock(time)}: ${good} worked, ${bad} failed or rejected`;
        tip.style.left = `${Math.min(width - 230, Math.max(0, x(time) - 100))}px`;
      },
      onpointerleave: () => { tip.hidden = true; }
    }));
  });

  // Markers that would overlap are moved to the right.
  let last = -Infinity;
  incidents.map((incident, i) => ({ start: Date.parse(incident.alerts[0].start), number: i + 1 }))
    .sort((a, b) => a.start - b.start)
    .forEach(({ start, number }) => {
      const centre = Math.max(x(start), last + 24, LEFT + 10);
      last = centre;
      drawing.append(
        svg('line', { x1: x(start), x2: x(start), y1: 26, y2: y(0), class: 'mark' }),
        svg('circle', { cx: centre, cy: 13, r: 11, class: 'dot' }),
        svg('text', { x: centre, y: 18, 'text-anchor': 'middle', class: 'dot-n' }, String(number)));
    });
  return el('div', { class: 'plot' }, drawing, tip);
}

export function drawTimeline(chartBox, tableBox, { chart: rows, incidents }) {
  const slots = toSlots(rows), times = [...slots.keys()].sort((a, b) => a - b);
  const explain = (text) => {
    chartBox.replaceChildren(el('p', {}, text));
    tableBox.replaceChildren();
  };
  if (!times.length) {
    explain('There is nothing to draw.');
    return;
  }
  if ((times[times.length - 1] - times[0]) / HALF_HOUR > MOST_SLOTS) {
    explain('This log covers many days, so only the incidents below are shown.');
    return;
  }
  const legend = el('p', { class: 'legend' },
    el('span', { class: 'k good' }), 'Worked', el('span', { class: 'k bad-bar' }), 'Failed or rejected');
  chartBox.replaceChildren(legend, chart(slots, times, incidents, Math.max(300, chartBox.clientWidth || 900)));
  tableBox.replaceChildren(table(['Half hour', 'Worked', 'Failed or rejected'],
    times.map((time) => [clock(time), String(slots.get(time).good), String(slots.get(time).bad)]), 'Events in each half hour'));
}
