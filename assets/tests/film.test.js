// Tests for the film at the end of the homepage.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { FRAMES, loadingOrder, pictureAt } from '../film.js';

test('the film starts at the first picture, never goes backwards and ends at the last', () => {
  assert.equal(pictureAt(0), 0);
  let before = 0;
  for (let time = 0; time < 5000; time += 10) {
    const now = pictureAt(time);
    assert.ok(now === before || now === before + 1, `time ${time}`);
    before = now;
  }
  assert.equal(before, FRAMES - 1);
});

test('every picture exists and loads once', () => {
  assert.deepEqual(loadingOrder().sort((a, b) => a - b), Array.from({ length: FRAMES }, (_, n) => n));
  for (let n = 0; n < FRAMES; n += 1) {
    for (const folder of ['desk', 'desk/small']) {
      assert.ok(existsSync(new URL(`../${folder}/${String(n).padStart(3, '0')}.webp`, import.meta.url)), `${folder} ${n}`);
    }
  }
});
