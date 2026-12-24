// Tests for HeaderHound's scoring. Run every JavaScript test from the repository root: node --test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { grade, headersWereHidden, RULES } from '../header-rules.js';

const STRONG = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'content-security-policy': "default-src 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=()',
  'cross-origin-opener-policy': 'same-origin'
};
const stateOf = (name, headers) => grade(headers).results.find((result) => result.name === name).state;

test('a site with every header gets full marks', () => {
  assert.deepEqual([grade(STRONG).score, grade(STRONG).letter], [100, 'A']);
});

test('a site with no security headers fails', () => {
  assert.equal(grade({ 'content-type': 'text/html' }).letter, 'F');
});

test('no rule gives more points than it is worth', () => {
  for (const headers of [STRONG, {}, { server: 'nginx/1.18.0' }]) {
    for (const { name, points, most } of grade(headers).results) assert.ok(points >= 0 && points <= most, name);
  }
  assert.equal(RULES.reduce((sum, { most }) => sum + most, 0), 100);
});

test('weak values are warnings', () => {
  assert.equal(stateOf('Strict-Transport-Security', { 'strict-transport-security': 'max-age=300' }), 'warn');
  assert.equal(stateOf('Content-Security-Policy', { 'content-security-policy': "script-src 'unsafe-inline'" }), 'warn');
  assert.equal(stateOf('Referrer-Policy', { 'referrer-policy': 'no-referrer-when-downgrade' }), 'warn');
  assert.equal(stateOf('Server', { server: 'nginx/1.18.0' }), 'warn');
});

test('frame-ancestors counts as protection against framing', () => {
  assert.equal(stateOf('X-Frame-Options', { 'content-security-policy': "frame-ancestors 'self'" }), 'pass');
  assert.equal(stateOf('X-Frame-Options', {}), 'fail');
});

test('a reply without any security header information is recognised', () => {
  assert.equal(headersWereHidden({ 'content-type': 'text/html', 'cache-control': 'no-store' }), true);
  assert.equal(headersWereHidden({ 'content-type': 'text/html', server: 'nginx' }), false);
});
