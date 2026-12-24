// The rules behind the link checker. Everything runs on the visitor's device and no link is ever opened.
// Each check has a state: "risk" (a strong warning sign), "care" (worth a second look) or "ok".

// Official domains for a few brands that are often imitated. This is a small sample, not a full list.
const BRANDS = {
  paypal: ['paypal.com'], google: ['google.com', 'google.ca', 'google.co.in'], microsoft: ['microsoft.com'],
  apple: ['apple.com'], amazon: ['amazon.com', 'amazon.ca', 'amazon.in'], netflix: ['netflix.com'],
  facebook: ['facebook.com'], instagram: ['instagram.com'], whatsapp: ['whatsapp.com'],
  linkedin: ['linkedin.com'], canadapost: ['canadapost.ca', 'canadapost-postescanada.ca'], interac: ['interac.ca']
};
const EXACT_ONLY = ['interac']; // One letter away from a normal word, so near matches are ignored.
const TWO_PART_ENDINGS = ['co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'co.in', 'gov.in', 'com.au', 'co.nz', 'co.jp', 'com.br',
  'gc.ca', 'on.ca', 'qc.ca', 'bc.ca'];
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'ow.ly', 'cutt.ly', 'rebrand.ly', 'buff.ly',
  't.ly', 'rb.gy'];
const ABUSED_ENDINGS = ['zip', 'mov', 'top', 'xyz', 'click', 'icu', 'cam', 'cfd', 'sbs', 'rest', 'tk', 'ml', 'ga', 'cf', 'gq'];
const ACCOUNT_WORDS = ['login', 'signin', 'verify', 'password', 'otp', 'unlock', 'suspended', 'billing', 'refund',
  'wallet', 'secure', 'confirm', 'reactivate'];
const RISKY_FILES = /\.(apk|exe|msi|scr|bat|cmd|js|vbs|jar|iso|dmg|zip|rar|7z|docm|xlsm|mobileconfig)$/i;
// Characters that look alike, and what they are meant to be read as.
const LOOK_ALIKES = [[/rn/g, 'm'], [/vv/g, 'w'], [/0/g, 'o'], [/[1|]/g, 'l'], [/3/g, 'e'], [/4/g, 'a'], [/5/g, 's'], [/7/g, 't']];

const NOT_A_LINK = 'That does not look like a web link. Try something like example.com/page.';
const SERIOUSNESS = { risk: 0, care: 1, ok: 2 };
const mostSeriousFirst = (checks) => [...checks].sort((a, b) => SERIOUSNESS[a.state] - SERIOUSNESS[b.state]);
const quoted = (words) => words.map((word) => `"${word}"`).join(', ');

// Makes a link safe to paste into a report.
export const defang = (link) => link.replace(/^http/i, 'hxxp').replace(/\./g, '[.]');

// ---------------------------------------------------------------- look-alike names

const unmask = (word) => LOOK_ALIKES.reduce((result, [fake, real]) => result.replace(fake, real), word);

// How many single-letter changes turn a into b (Levenshtein distance).
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}

function mainDomain(host) {
  const parts = host.split('.');
  return parts.slice(TWO_PART_ENDINGS.includes(parts.slice(-2).join('.')) ? -3 : -2).join('.');
}

function imitates(host, domain) {
  const labels = host.split('.').slice(0, -1);
  const words = labels.flatMap((label) => [...label.split('-'), label.replace(/-/g, '')]);
  for (const [brand, official] of Object.entries(BRANDS)) {
    if (official.includes(domain)) continue;
    const allowTypos = brand.length >= 6 && !EXACT_ONLY.includes(brand);
    for (const word of words) {
      if (word === brand) return { brand, how: 'name' };
      if (unmask(word) === brand) return { brand, how: 'swap' };
      if (allowTypos && word.length >= 6 && distance(word, brand) === 1) return { brand, how: 'typo' };
    }
  }
  return null;
}

// ---------------------------------------------------------------- payment codes

// A UPI ID looks like name@bank, with no dot after the @ sign.
const UPI_ID = /^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,64}$/i;
const UPI_APPS = /^(upi|gpay|tez|phonepe|paytmmp|paytm|bhim|credpay):/i;
const UPI_INTENT = /^intent:.*[;?&]scheme=(upi|gpay|tez|phonepe|paytmmp)\b/i; // How Android opens an app from a link.
const LURES = ['refund', 'cashback', 'prize', 'lottery', 'reward', 'winner', 'kyc', 'customercare', 'helpdesk',
  'helpline', 'support', 'verification', 'verify'];
const CURRENCIES = { 356: 'INR', 124: 'CAD', 840: 'USD', 978: 'EUR', 826: 'GBP', 702: 'SGD', 784: 'AED' };
// Some apps put a label like "PhonePe Merchant" in place of the real name.
const GENERIC_NAME = new RegExp('^(phonepe|paytm|google ?pay|gpay|bharatpe|amazon ?pay|bhim|upi|verified)?[\\s_-]*' +
  '(verified )?(merchant|user|customer|payee|na|n\\/a|null|undefined)$', 'i');

// Payment apps are loose about formatting, so decode twice if needed and allow a plain & inside a name.
function decode(value) {
  let text = value.replace(/\+/g, ' ');
  for (let i = 0; i < 2 && /%[0-9a-f]{2}/i.test(text); i++) {
    try {
      text = decodeURIComponent(text);
    } catch {
      text = text.replace(/%20/g, ' ').replace(/%26/g, '&');
      break;
    }
  }
  return text.trim();
}

function readFields(query) {
  const fields = {};
  query.replace(/#Intent;.*$/i, '').replace(/&amp;/gi, '&').split(/&(?=[a-z_]{2,15}=)/i).forEach((part) => {
    const at = part.indexOf('='), key = part.slice(0, at).toLowerCase();
    if (at > 0 && !(key in fields)) fields[key] = decode(part.slice(at + 1));
  });
  return fields;
}

// Shop QR codes follow the EMV standard: a two-digit tag, a two-digit length, then the value.
function readTags(text) {
  const tags = {};
  for (let i = 0; i < text.length;) {
    const header = /^(\d\d)(\d\d)/.exec(text.slice(i, i + 4));
    if (!header) return null;
    const end = i + 4 + Number(header[2]);
    if (end > text.length) return null;
    tags[header[1]] = text.slice(i + 4, end);
    i = end;
  }
  return tags;
}

// The CRC-16 check value that ends every EMV code.
function checksum(text) {
  let crc = 0xffff;
  for (const character of text) {
    crc ^= character.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Matches the start of words, so a shop called "Enterprizes" is not flagged for "prize".
function findLures(text) {
  const words = text.split(/[^a-z]+/), joined = text.replace(/[^a-z@]+/g, '');
  return LURES.filter((lure) => words.some((word) => word.startsWith(lure)) ||
    (/^(customer|help)/.test(lure) && joined.includes(lure)));
}

function describePayment({ upi, id, name, amount, currency, note, repeats, noPayee, damaged }) {
  const checks = [];
  const add = (state, title, why) => checks.push({ state, name: title, why });
  const text = [id, name, note].join(' ').toLowerCase();
  const lures = findLures(text);
  const brand = Object.keys(BRANDS).find((b) => text.split(/[^a-z0-9]+/).some((word) => word === b || unmask(word) === b));
  const priced = amount !== '' && Number(amount) > 0;
  const generic = GENERIC_NAME.test(name), named = name && !generic;

  add('care', 'Money leaves your account', upi
    ? 'Scanning this code and entering your UPI PIN sends money. You never need to scan a code or enter your PIN to receive money.'
    : 'This code is for paying someone. You don’t need to approve a payment to receive money.');
  if (lures.length) {
    add('risk', 'Refund or support wording', `The code mentions ${quoted(lures)}. Scammers use payment codes labelled as refunds, prizes or support to make you pay them.`);
  }
  if (noPayee) {
    add('risk', 'No valid payee', upi
      ? 'The code does not contain a valid UPI ID, so it isn’t clear who would be paid.'
      : 'The code does not say who would be paid.');
  }
  if (damaged) add('risk', 'Checksum does not match', 'The code’s built-in error check failed. It may be damaged, misread or altered.');
  if (repeats) add('care', 'Repeating payment', 'This code sets up an automatic payment that can be taken more than once.');
  if (brand) add('care', 'Well-known name', `The code mentions "${brand}". Anyone can put any name in a code, so confirm it with the company first.`);
  if (priced) add('care', 'Amount already set', `The code asks for ${currency} ${amount}. Make sure this is what you agreed to pay.`);
  else if (amount !== '') add('care', 'Unclear amount', 'The amount in the code is not a normal number. Check it in your payment app.');
  else add('ok', 'Amount', 'No amount is set, so you would enter it yourself.');
  if (named) {
    add('care', 'Name is not verified', 'The name in a code can be anything. Before you pay, compare it with the name your payment app shows.');
  } else {
    const reason = generic ? `The code only says "${name}", which is a general label.` : 'The code contains no name for the payee.';
    add('care', 'No name in this code', `${reason} To see the registered name, open the code in your payment app. It shows the name before you enter your PIN.`);
  }

  const high = checks.some(({ state }) => state === 'risk');
  const details = [
    ['Name', named ? name : 'Not included in this code'],
    ['UPI ID', id || 'Not given'],
    ['Amount', priced ? `${currency} ${amount}` : amount || 'You choose']
  ];
  if (note) details.push(['Note', note]);
  let title = named ? `Payment code for ${name.slice(0, 80)}` : 'Payment code with no name';
  if (high) title = 'High risk payment code';
  return {
    kind: 'payment', verdict: high ? 'high' : 'care', checks: mostSeriousFirst(checks), details, title,
    summary: high
      ? 'Do not pay until you have confirmed it with the person or business another way.'
      : 'It sends money and does not receive it. Check the payee before you pay.'
  };
}

function readUpi(text) {
  const at = text.indexOf('?'), fields = at > 0 ? readFields(text.slice(at + 1)) : {};
  if (!/^upi:/i.test(text) && !fields.pa) return null; // Opens a payment app, but asks for no payment.
  const id = fields.pa || '';
  return describePayment({
    upi: true, id, name: fields.pn || '', amount: fields.am || fields.mam || '', currency: fields.cu || 'INR',
    note: fields.tn || '', repeats: /^[a-z]+:\/*mandate/i.test(text), noPayee: !UPI_ID.test(id)
  });
}

function readEmv(text) {
  const tags = readTags(text);
  if (!tags || !tags['59']) return null; // Tag 59 is the shop's name.
  // Tags 26 to 51 hold account details, and each one is a list of tags itself.
  let id = '';
  for (let tag = 26; tag <= 51 && !id; tag++) {
    id = Object.values(readTags(tags[tag] || '') || {}).find((value) => UPI_ID.test(value)) || '';
  }
  // The checksum covers bytes, so it can only be tested here when the text is plain ASCII.
  const plain = /^[\x20-\x7e]*$/.test(text), sum = tags['63'];
  return describePayment({
    upi: !!id, id: id || 'No UPI ID in this code', name: [tags['59'], tags['60']].filter(Boolean).join(', '),
    amount: tags['54'] || '', currency: CURRENCIES[tags['53']] || `Currency ${tags['53'] || 'not given'}`, note: '',
    damaged: plain && !!sum && checksum(text.slice(0, -4)) !== sum.toUpperCase()
  });
}

function readPayment(input) {
  let text = input;
  if (/^[a-z]+%3a(%2f|\/)/i.test(text)) {
    try {
      text = decodeURIComponent(text);
    } catch {
      // Not really encoded, so read it as it is.
    }
  }
  if (UPI_ID.test(text)) return describePayment({ upi: true, id: text, name: '', amount: '', currency: 'INR', note: '' });
  if (UPI_APPS.test(text) || UPI_INTENT.test(text)) return readUpi(text);
  return /^0002\d\d/.test(text) ? readEmv(text) : null;
}

// ---------------------------------------------------------------- other codes

function readWifi(text) {
  if (!/^WIFI:/i.test(text)) return null;
  const field = (key) => {
    const found = text.match(new RegExp(`(?:^WIFI:|;)${key}:((?:\\\\.|[^;\\\\])*)`, 'i'));
    return found ? found[1].replace(/\\(.)/g, '$1') : '';
  };
  const type = field('T').toUpperCase(), open = !type || type === 'NOPASS', weak = type === 'WEP';
  let advice = 'Only join if you trust the place that displays the code. A network name can be copied.';
  if (open) advice = 'It has no password, so anyone nearby can join. Avoid signing in to important accounts on it.';
  else if (weak) advice = 'It uses WEP, which is outdated and easy to break.';
  return {
    kind: 'wifi', verdict: open || weak ? 'care' : 'info', title: 'This code joins a Wi-Fi network',
    summary: `Network name: ${field('S') || 'not given'}. ${advice}`, checks: []
  };
}

// Returns what comes before the colon, such as "https". In "example.com:8080" the colon marks a port.
function schemeOf(text) {
  if (/^[^\s/:]+\.[^\s/:]+:\d+/.test(text) || /^localhost:\d+/i.test(text)) return '';
  return (text.match(/^([a-z][a-z0-9+.-]*):/i) || [])[1] || '';
}

function readOtherScheme(text) {
  const scheme = schemeOf(text);
  if (!scheme || /^https?$/i.test(scheme)) return null;
  if (/^(javascript|data|vbscript)$/i.test(scheme)) {
    return {
      kind: 'script', verdict: 'high', title: 'High risk', checks: [],
      summary: 'This is not a web address. It contains code or content that a browser could run directly.'
    };
  }
  return {
    kind: 'other', verdict: 'info', title: 'This is not a web link', checks: [],
    summary: `It opens another app through "${scheme.toLowerCase()}:". Check that you expected this before continuing.`
  };
}

// ---------------------------------------------------------------- web links

function checkConnection(url, assumed, add) {
  if (assumed) add('ok', 0, 'Connection', 'No http or https was given, so HTTPS was assumed.');
  else if (url.protocol === 'http:') add('care', 15, 'Connection', 'The link uses HTTP, so information sent to the site is not encrypted.');
  else add('ok', 0, 'Connection', 'The link uses HTTPS. This protects the connection, but it does not prove the site is honest.');
}

function checkName(host, domain, add) {
  const labels = host.split('.'), ending = labels[labels.length - 1];
  const encoded = labels.some((label) => label.startsWith('xn--'));
  const fake = imitates(host, domain);
  if (encoded) add('risk', 35, 'Look-alike characters', 'The name uses characters from outside the basic Latin alphabet. Some look identical to normal letters.');
  if (fake) {
    add('risk', 50, 'Possible imitation', {
      name: `The address mentions "${fake.brand}", but its main domain is ${domain}, which is not one of that brand's domains on this checker's list.`,
      swap: `Some characters appear to be swapped to look like "${fake.brand}". The main domain is ${domain}.`,
      typo: `The name is one letter away from "${fake.brand}". The main domain is ${domain}.`
    }[fake.how]);
  }
  if (!encoded && !fake) add('ok', 0, 'Imitation', 'The name does not match the imitation patterns this checker knows.');
  if (SHORTENERS.includes(domain)) add('care', 25, 'Shortened link', 'A link shortener hides the final destination.');
  if (ABUSED_ENDINGS.includes(ending)) {
    add('care', 15, 'Domain ending', `Addresses ending in .${ending} need extra care. Many are legitimate, but the ending is often abused.`);
  }
  if (labels.length - domain.split('.').length > 2) {
    add('care', 10, 'Long subdomain', `Several names are stacked in front of the main domain, ${domain}. This can push the real domain out of view on a phone.`);
  }
}

function checkPath(url, host, add) {
  let path = url.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // A stray % is allowed in a path, so check it undecoded.
  }
  const words = (host + path + url.search).toLowerCase().split(/[^a-z]+/);
  const found = ACCOUNT_WORDS.filter((word) => words.includes(word));
  if (found.length) {
    add('care', found.length > 1 ? 15 : 8, 'Account wording', `The link contains ${quoted(found)}. Real sites use these words too, so check the main domain.`);
  }
  if ([...url.searchParams.values()].some((value) => /^(https?:)?\/\//i.test(value))) {
    add('care', 15, 'Redirect', 'The link contains another web address, so it may send you somewhere else.');
  }
  const file = path.match(RISKY_FILES);
  if (file) add('risk', 30, 'File download', `The link points to a ${file[0].toLowerCase()} file, which can carry harmful content.`);
}

function readLink(text) {
  const assumed = !schemeOf(text);
  let url;
  try {
    url = new URL(assumed ? `https://${text}` : text);
  } catch {
    return { error: NOT_A_LINK };
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const numeric = /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[');
  if (!numeric && !host.includes('.')) return { error: NOT_A_LINK };

  const domain = numeric ? host : mainDomain(host);
  const checks = [];
  let score = 0;
  const add = (state, points, name, why) => {
    checks.push({ state, name, why });
    score += points;
  };
  checkConnection(url, assumed, add);
  if (url.username || url.password) add('risk', 40, 'Hidden destination', `Everything before the @ sign is ignored. The link really goes to ${host}.`);
  if (numeric) add('risk', 35, 'Numeric address', 'The link uses an IP address in place of a name. Public sign-in pages rarely do this.');
  else checkName(host, domain, add);
  if (url.port) add('care', 10, 'Unusual port', `The link uses port ${url.port}. Most public websites do not show a port number.`);
  checkPath(url, host, add);

  let verdict = 'low';
  if (score >= 50) verdict = 'high';
  else if (score >= 15) verdict = 'care';
  const [title, summary] = {
    high: ['High risk', 'Do not open this link or enter any information.'],
    care: ['Be careful', 'Confirm the source another way before opening this link.'],
    low: ['No obvious warning signs', 'This does not guarantee the link is safe. Only open it if you expected it.']
  }[verdict];
  return { kind: 'url', verdict, score, host, domain, url: url.href, safe: defang(url.href), checks: mostSeriousFirst(checks), title, summary };
}

// Reads a link, a UPI ID or the text of a QR code. Returns a verdict, or { error } if it can't be read.
export function check(raw) {
  const text = String(raw || '').trim().replace(/^hxxp/i, 'http').replace(/\[\.\]/g, '.');
  if (!text) return { error: 'Enter a link or UPI ID to check.' };
  return readWifi(text) || readPayment(text) || readOtherScheme(text) || readLink(text);
}
