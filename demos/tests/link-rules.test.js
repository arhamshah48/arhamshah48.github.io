// Tests for the link checker’s rules. Run every JavaScript test from the repository root: node --test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, defang } from '../link-rules.js';

// Writes one field of a shop's QR code: a two-digit tag, a two-digit length, then the value.
const field = (tag, value) => tag + String(value.length).padStart(2, '0') + value;
const warnings = (input) => check(input).checks.filter(({ state }) => state !== 'ok').map(({ name }) => name);

test('an ordinary link has no warnings', () => {
  assert.equal(check('https://www.example.com/about').verdict, 'low');
  assert.deepEqual(warnings('https://www.example.com/about'), []);
});

test('imitations of well-known names are found', () => {
  for (const host of ['paypal.com.account-check.example', 'rnicrosoft.example', 'gooogle.example', 'netfl1x.example']) {
    assert.ok(warnings(`https://${host}`).includes('Possible imitation'), host);
  }
});

test('official domains and ordinary words are not called imitations', () => {
  for (const host of ['www.paypal.com', 'amazon.ca', 'interact.example', 'pineapple.example']) {
    assert.ok(!warnings(`https://${host}`).includes('Possible imitation'), host);
  }
});

test('text before an @ sign does not hide the destination', () => {
  const result = check('http://www.google.com@192.0.2.10/refund');
  assert.equal(result.verdict, 'high');
  assert.equal(result.host, '192.0.2.10');
});

test('app downloads, redirects and shortened links are flagged', () => {
  assert.ok(warnings('https://parcel.example/tracker.apk').includes('File download'));
  assert.ok(warnings('https://shop.example/?next=https://other.example').includes('Redirect'));
  assert.ok(warnings('https://bit.ly/abc').includes('Shortened link'));
});

test('a link that runs code is high risk', () => {
  assert.equal(check('javascript:alert(1)').verdict, 'high');
});

test('a port is not mistaken for a scheme', () => {
  assert.equal(check('example.com:8080/page').kind, 'url');
});

test('UPI codes show the payee and the amount', () => {
  const result = check('upi://pay?pa=shop@bank&pn=Corner%20Shop&am=50&cu=INR');
  assert.equal(result.title, 'Payment code for Corner Shop');
  assert.deepEqual(result.details.slice(0, 3), [['Name', 'Corner Shop'], ['UPI ID', 'shop@bank'], ['Amount', 'INR 50']]);
});

test('payment codes that promise a refund are high risk, but similar names are not', () => {
  assert.equal(check('upi://pay?pa=desk@bank&pn=Refund%20Support').verdict, 'high');
  assert.equal(check('upi://pay?pa=shop@bank&pn=Enterprizes').verdict, 'care');
});

test('a damaged shop code is reported', () => {
  const code = field('00', '01') + field('26', field('00', 'bank') + field('01', 'shop@okbank')) +
    field('53', '356') + field('54', '12.50') + field('59', 'CORNER SHOP') + field('63', '0000');
  const result = check(code);
  assert.deepEqual(result.details[1], ['UPI ID', 'shop@okbank']);
  assert.ok(warnings(code).includes('Checksum does not match'));
});

test('open Wi-Fi codes need care', () => {
  assert.equal(check('WIFI:S:Cafe;T:nopass;;').verdict, 'care');
  assert.equal(check('WIFI:S:Cafe;T:WPA;P:secret;;').verdict, 'info');
});

test('unreadable input gives a message and no verdict', () => {
  for (const input of ['', 'hello world', 'https://']) assert.ok(check(input).error, input);
});

test('links in reports can’t be clicked', () => {
  assert.equal(defang('https://a.example/x'), 'hxxps://a[.]example/x');
});
