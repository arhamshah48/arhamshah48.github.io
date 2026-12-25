// Tests for the turning chair at the end of the homepage.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { degreesLeft } from '../chair.js';

test('the chair turns by 270 degrees and ends facing the visitor', () => {
  for (const extra of [0, 800]) {
    assert.equal(degreesLeft(1000, extra, 1000), 270);
    assert.equal(degreesLeft(-extra, extra, 1000), 0);
  }
});

test('the back is turned when the section fills the screen', () => {
  assert.equal(degreesLeft(0, 800, 1000), 180);
});

test('scrolling down never turns the chair back', () => {
  for (const extra of [0, 800]) {
    let before = 270;
    for (let top = 1000; top >= -extra; top -= 10) {
      const now = degreesLeft(top, extra, 1000);
      assert.ok(now <= before, `top ${top}`);
      before = now;
    }
  }
});
