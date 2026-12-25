// Tests for the tune on the homepage.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { whiteKey } from '../music.js';
import { BARS, CHORDS } from '../song.js';

test('every bar has known chords, and its notes come in order', () => {
  for (const [i, { chords, melody }] of BARS.entries()) {
    assert.ok(chords.length === 1 || chords.length === 2, `bar ${i + 1}`);
    for (const chord of chords) assert.ok(CHORDS[chord], `bar ${i + 1}: ${chord}`);
    const beats = melody.map(([, beat]) => beat);
    assert.deepEqual(beats, [...new Set(beats)].sort((a, b) => a - b), `bar ${i + 1}`);
    assert.ok(beats.every((beat) => beat >= 0 && beat < 4), `bar ${i + 1}`);
  }
});

test('the melody stays in a comfortable range, without shrill notes', () => {
  for (const { melody } of BARS) {
    for (const [pitch] of melody) assert.ok(pitch >= 60 && pitch <= 84, String(pitch));
  }
});

test('no main note rubs against its chord', () => {
  for (const [i, { chords, melody }] of BARS.entries()) {
    for (const [pitch, beat] of melody.filter(([, start]) => start % 2 === 0)) {
      const [[root], notes] = CHORDS[beat >= 2 && chords[1] ? chords[1] : chords[0]];
      assert.ok([root, ...notes].every((note) => (pitch - note + 120) % 12 !== 1), `bar ${i + 1}, beat ${beat}`);
    }
  }
});

test('white keys are found in every octave', () => {
  assert.deepEqual([60, 62, 64, 65, 67, 69, 71].map(whiteKey), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(whiteKey(84), 0);
  assert.equal(whiteKey(73), -1);
});
