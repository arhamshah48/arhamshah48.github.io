// Tests for the film at the end of the homepage.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { FRAMES, loadingOrder, played } from '../film.js';

test('the film starts below the screen and ends at the bottom of the page', () => {
  for (const extra of [0, 800]) {
    assert.equal(played(1000, extra, 1000), 0);
    assert.equal(played(-extra, extra, 1000), 1);
  }
});

test('scrolling down never plays the film backwards', () => {
  for (const extra of [0, 800]) {
    let before = 0;
    for (let top = 1000; top >= -extra; top -= 10) {
      const now = played(top, extra, 1000);
      assert.ok(now >= before, `top ${top}`);
      before = now;
    }
  }
});

test('every picture exists and loads once', () => {
  assert.deepEqual(loadingOrder().sort((a, b) => a - b), Array.from({ length: FRAMES }, (_, n) => n));
  for (let n = 0; n < FRAMES; n += 1) {
    for (const folder of ['film', 'film/small']) {
      assert.ok(existsSync(new URL(`../${folder}/${String(n).padStart(2, '0')}.webp`, import.meta.url)), `${folder} ${n}`);
    }
  }
});
