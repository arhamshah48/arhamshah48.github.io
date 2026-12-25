// Tests for the homepage menu and the rounds of Spot the scam.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ROUNDS } from '../scam-rounds.js';

test('there are enough rounds for a game, and each one is complete', () => {
  assert.ok(ROUNDS.length >= 5);
  for (const round of ROUNDS) {
    for (const part of ['ask', 'real', 'scam', 'why']) assert.ok(round[part], `${part} of ${round.ask}`);
  }
});

test('no message appears twice, so every round has one right answer', () => {
  const messages = ROUNDS.flatMap(({ real, scam }) => [real, scam]);
  assert.equal(new Set(messages).size, messages.length);
});

test('every option in the menu has something to show', () => {
  const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const options = [...page.matchAll(/data-run="(\w+)"/g)].map(([, name]) => name);
  assert.equal(options.length, 7);
  for (const name of options) assert.ok(page.includes(name === 'game' ? 'id="game"' : `id="topic-${name}"`), name);
});
