// Tests for the checks behind the homepage keys and the rounds of Spot the attack.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHECKS, runCheck } from '../checks.js';
import { ROUNDS } from '../spot-rounds.js';

const run = async (name, input = CHECKS[name].sample) => {
  const { level, title, details } = await runCheck(name, input);
  return [level, title, ...details];
};

test('every sample gives the answer the homepage opens with', async () => {
  assert.deepEqual(await run('signins'), ['high', 'Possible break-in at 02:15', '3 failed tries, then success']);
  assert.deepEqual((await run('link')).slice(0, 2), ['high', 'High risk']);
  assert.equal((await run('headers'))[0], 'high');
  assert.deepEqual(await run('decode'), ['care', 'https://sign-in.example', 'It was hiding a link']);
  assert.deepEqual(await run('network'), ['low', '64 addresses', '192.168.10.0 to 192.168.10.63']);
});

test('the hash is SHA-256', async () => {
  assert.equal((await run('hash', 'abc'))[1], 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('a sign-in after two failed tries is not a break-in', async () => {
  const log = '09:00 failed 192.0.2.1\n09:01 failed 192.0.2.1\n09:02 success 192.0.2.1';
  assert.deepEqual(await run('signins', log), ['low', 'No break-in found']);
});

test('failed tries from different addresses are counted apart', async () => {
  const log = '09:00 failed 192.0.2.1\n09:01 failed 192.0.2.2\n09:02 failed 192.0.2.3\n09:03 success 192.0.2.1';
  assert.deepEqual(await run('signins', log), ['low', 'No break-in found']);
});

test('networks are counted from their first address, whatever their size', async () => {
  assert.deepEqual(await run('network', '10.20.30.200/24'), ['low', '256 addresses', '10.20.30.0 to 10.20.30.255']);
  assert.deepEqual(await run('network', '203.0.113.7/32'), ['low', '1 address', '203.0.113.7 to 203.0.113.7']);
  assert.equal((await run('network', '0.0.0.0/0'))[1], '4,294,967,296 addresses');
});

test('text that a check can’t read gets a hint instead of an error', async () => {
  const unreadable = { signins: 'hello', link: 'not a link', headers: 'hello', decode: '%%%', network: '10.0.0.999/40' };
  for (const [name, input] of Object.entries({ ...unreadable, hash: '' })) {
    const [level, title, hint] = await run(name, input);
    assert.deepEqual([level, title], ['care', 'Can’t read this yet'], name);
    assert.ok(hint, name);
  }
});

test('the code on the screen is short enough to read', () => {
  for (const { file, run: check } of Object.values(CHECKS)) {
    const lines = check.toString().split('\n');
    assert.ok(lines.length <= 11, `${file} has ${lines.length} lines`);
    for (const line of lines) assert.ok(line.length <= 60, `${file}: ${line}`);
  }
});

test('every round has one attack among three ordinary lines', () => {
  for (const { log, attack, normal, name, why } of ROUNDS) {
    assert.equal(new Set([attack, ...normal]).size, 4, log);
    assert.ok(name && why, log);
  }
});
