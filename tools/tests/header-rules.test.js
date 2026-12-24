// Tests for HeaderHound's scoring. Run every JavaScript test from the repository root: node --test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { grade, parseHeaders, RULES } from '../header-rules.js';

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

test('headers from curl are read', () => {
  const { status, headers } = parseHeaders('HTTP/2 200 \r\ncontent-type: text/html\r\nX-Frame-Options: DENY\r\n\r\n');
  assert.equal(status, 200);
  assert.deepEqual(headers, { 'content-type': 'text/html', 'x-frame-options': 'DENY' });
});

test('after a redirect, only the last reply counts', () => {
  const { status, headers } = parseHeaders('HTTP/1.1 301 Moved\nServer: old\n\nHTTP/2 200\nx-frame-options: DENY\n');
  assert.equal(status, 200);
  assert.deepEqual(headers, { 'x-frame-options': 'DENY' });
});

test('values on the next line and repeated headers are read', () => {
  const { headers } = parseHeaders('server:\nnginx\nset-cookie: a=1\nset-cookie: b=2');
  assert.deepEqual(headers, { server: 'nginx', 'set-cookie': 'a=1, b=2' });
});

test('an address or ordinary text is not mistaken for headers', () => {
  for (const text of ['', 'https://example.com', 'hello there']) assert.deepEqual(parseHeaders(text).headers, {}, text);
});
