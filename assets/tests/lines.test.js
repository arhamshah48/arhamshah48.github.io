// Tests for the engraved lines of the classic view.
import assert from 'node:assert/strict';
import test from 'node:test';
import { drawRibbon, drawRings, places, ribbonAt, ringAt } from '../lines.js';

// Stands in for a canvas and keeps every line that is drawn.
function sheet() {
  const lines = [];
  return { lines, beginPath: () => lines.push([]), lineTo: (x, y) => lines.at(-1).push([x, y]), stroke() {} };
}
function drawn(draw, ...rest) { const paper = sheet(); draw(paper, ...rest); return paper.lines; }

test('letters become their places in the alphabet, and everything else is left out', () => {
  assert.deepEqual(places('Arham Shah'), [1, 18, 8, 1, 13, 19, 8, 1, 8]);
  assert.deepEqual(places('Z-9 a'), [26, 1]);
});

test('every ring closes: its end meets its start', () => {
  for (let place = 1; place <= 26; place += 1) assert.ok(Math.abs(ringAt(place, 0, 1) - ringAt(place, Math.PI * 2, 1)) < 1e-9);
});

test('letters in a ribbon meet, and no line leaves the ribbon', () => {
  for (let place = 1; place <= 26; place += 1) {
    assert.ok(Math.abs(ribbonAt(place, 0, 2) - ribbonAt(place, 1, 2)) < 1e-9);
    for (let x = 0; x <= 1; x += 0.01) assert.ok(Math.abs(ribbonAt(place, x, 2)) <= 1);
  }
  drawn(drawRibbon, 'Education', 1200, 80).flat().forEach(([x, y]) => assert.ok(x >= 0 && x <= 1200.001 && y >= 0 && y <= 80));
});

test('there is one ring for every letter', () => {
  const perRing = drawn(drawRings, 'a', 0, 0, 400).length;
  assert.equal(drawn(drawRings, 'Arham Shah', 0, 0, 400).length, 9 * perRing);
});

test('the same word gives the same pattern, and one other letter changes it', () => {
  const draw = (word) => JSON.stringify(drawn(drawRings, word, 0, 0, 400));
  assert.equal(draw('Arham Shah'), draw('arham shah'));
  assert.notEqual(draw('Arham Shah'), draw('Arham Shaw'));
});
