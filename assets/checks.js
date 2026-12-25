// The checks behind the keys on the homepage. The screen shows the source of the function that is running, so each one
// has to stay short, and its lines should fit in 60 characters.
import { check } from '../demos/link-rules.js';
import { grade, parseHeaders } from '../tools/header-rules.js';

// Every check returns a level ("high", "care" or "low"), a headline and up to three details.
const report = (level, title, details = []) => ({ level, title, details });

function checkLink(link) {
  const { verdict, title, checks } = check(link);
  const signs = checks.filter((c) => c.state !== 'ok');
  return report(verdict, title, signs.map((c) => c.name));
}

function findBreakIn(log) {
  const failed = {};
  for (const line of log.split('\n')) {
    const [time, result, address] = line.split(' ');
    const tries = failed[address] || 0;
    if (result === 'failed') failed[address] = tries + 1;
    else if (tries >= 3) return breakIn(time, tries);
  }
  return report('low', 'No break-in found');
}

function gradeHeaders(text) {
  const { headers } = parseHeaders(text);
  const { letter, score, results } = grade(headers);
  const gaps = results.filter((r) => r.state === 'fail');
  let level = 'low';
  if (score < 75) level = score < 40 ? 'high' : 'care';
  const title = `Grade ${letter}, ${score} out of 100`;
  return report(level, title,
    [`${gaps.length} protections missing`]);
}

async function hashText(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return report('low', toHex(hash),
    ['Change one letter to change it all']);
}

function decodeText(text) {
  const bytes = toBytes(atob(text));
  const hidden = new TextDecoder().decode(bytes);
  if (/https?:/.test(hidden)) {
    return report('care', hidden, ['It was hiding a link']);
  }
  return report('low', hidden);
}

function sizeNetwork(range) {
  const [address, prefix] = range.split('/');
  const size = 2 ** (32 - prefix);
  const number = toNumber(address);
  const first = number - (number % size);
  const last = first + size - 1;
  return report('low', countAddresses(size),
    [`${toAddress(first)} to ${toAddress(last)}`]);
}

// Small steps the checks share or that would only add noise on the screen.
const breakIn = (time, tries) => report('high', `Possible break-in at ${time}`, [`${tries} failed tries, then success`]);
const countAddresses = (size) => `${size.toLocaleString('en-CA')} address${size === 1 ? '' : 'es'}`;
const toBytes = (text) => Uint8Array.from(text, (letter) => letter.charCodeAt(0));
const toHex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
const toNumber = (address) => address.split('.').reduce((sum, part) => sum * 256 + Number(part), 0);
const toAddress = (number) => [24, 16, 8, 0].map((bits) => (number >>> bits) & 255).join('.');

// What each key runs, the sample it starts with, and where to find the full tool.
export const CHECKS = {
  signins: {
    file: 'find-break-in.js', run: findBreakIn, label: 'Sign-in log',
    sample: '02:14 failed 203.0.113.9\n02:14 failed 203.0.113.9\n02:15 failed 203.0.113.9\n02:15 success 203.0.113.9',
    more: ['Hunt through a full day of logs', 'demos/threat-hunter.html']
  },
  link: {
    file: 'check-link.js', run: checkLink, label: 'Link to check', sample: 'https://paypal.com.account-check.example/verify/login',
    more: ['Open the full checker', 'demos/link-checker.html']
  },
  headers: {
    file: 'grade-headers.js', run: gradeHeaders, label: 'Website headers',
    sample: 'Content-Type: text/html\nX-Frame-Options: DENY\nServer: Apache/2.4.1',
    more: ['Grade a real website', 'tools/header-scanner.html']
  },
  decode: {
    file: 'decode.js', run: decodeText, label: 'Text from a suspicious email', sample: 'aHR0cHM6Ly9zaWduLWluLmV4YW1wbGU=',
    more: ['Take a whole email apart', 'demos/email-forensics.html']
  },
  hash: { file: 'hash.js', run: hashText, label: 'Any text', sample: 'Arham Shah' },
  network: { file: 'size-network.js', run: sizeNetwork, label: 'Network range', sample: '192.168.10.0/26' }
};

// What each check can read, and the hint for anything else.
const READABLE = {
  signins: [(text) => text.split('\n').every((line) => /^\S+ (failed|success) \S+$/.test(line)), 'Each line needs a time, a result and an address.'],
  link: [(text) => !check(text).error, 'Try something like example.com/page.'],
  headers: [(text) => Object.keys(parseHeaders(text).headers).length > 0, 'Paste lines such as “X-Frame-Options: DENY”.'],
  decode: [isBase64, 'This is not Base64 text. It uses letters, numbers, + and /, and often ends with =.'],
  hash: [() => true],
  network: [isRange, 'Write a range like 192.168.10.0/26.']
};

// Runs a check on what the visitor typed. Input that can't be read gets a hint in place of a wrong answer.
export async function runCheck(name, input) {
  const text = input.split('\n').map((line) => line.trim()).filter(Boolean).join('\n');
  const [canRead, hint] = text ? READABLE[name] : [() => false, `Type something under “${CHECKS[name].label}”.`];
  return canRead(text) ? CHECKS[name].run(text) : report('care', 'Can’t read this yet', [hint]);
}

function isBase64(text) {
  try { return Boolean(atob(text)); } catch { return false; }
}

function isRange(text) {
  const parts = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(text);
  return Boolean(parts) && parts.slice(1, 5).every((part) => part <= 255) && parts[5] <= 32;
}
