// How HeaderHound judges a website's response headers. Each rule returns a state, its points and a tip.

const pass = (points, tip) => ({ state: 'pass', points, tip });
const warn = (points, tip) => ({ state: 'warn', points, tip });
const fail = (tip) => ({ state: 'fail', points: 0, tip });

const SIX_MONTHS = 15768000; // Seconds.

export const RULES = [
  {
    name: 'Strict-Transport-Security', most: 20,
    why: 'Tells browsers to use only HTTPS for this site. Without it, an attacker on the network can hold a visitor on plain HTTP.',
    check(value) {
      if (!value) return fail('Add Strict-Transport-Security: max-age=31536000; includeSubDomains');
      const age = Number((value.match(/max-age="?(\d+)/i) || [])[1] || 0);
      if (age < SIX_MONTHS) return warn(10, `The max-age is short. Use at least ${SIX_MONTHS} seconds, which is six months.`);
      if (!/includeSubDomains/i.test(value)) return warn(15, 'Add includeSubDomains to protect every subdomain.');
      return pass(20, 'It lasts at least six months and covers subdomains.');
    }
  },
  {
    name: 'Content-Security-Policy', most: 25,
    why: 'Lists where scripts, styles and other content may come from. It limits the damage of injected scripts.',
    check(value) {
      if (!value) return fail('Start with Content-Security-Policy-Report-Only to see what a policy would block, then enforce it.');
      const inline = /unsafe-inline/i.test(value), evaluated = /unsafe-eval/i.test(value);
      if (inline && evaluated) return warn(10, 'It allows unsafe-inline and unsafe-eval, which removes most of the protection.');
      if (inline) return warn(15, 'It allows unsafe-inline. Use nonces or hashes for inline code.');
      return pass(25, 'A policy is set. Check that it only lists sources the site needs.');
    }
  },
  {
    name: 'X-Frame-Options', most: 10,
    why: 'Stops other sites from placing this page in a frame, where they could trick visitors into clicking it.',
    check(value, headers) {
      if (/frame-ancestors/i.test(headers['content-security-policy'] || '')) return pass(10, 'The Content-Security-Policy covers this with frame-ancestors.');
      if (!value) return fail('Set it to DENY or SAMEORIGIN, or use frame-ancestors in the Content-Security-Policy.');
      return /^\s*(deny|sameorigin)\s*$/i.test(value) ? pass(10, 'Other sites can’t frame this page.') : warn(5, 'Browsers only understand DENY and SAMEORIGIN.');
    }
  },
  {
    name: 'X-Content-Type-Options', most: 10,
    why: 'Stops browsers from guessing a file’s type, so an upload can’t be run as a script.',
    check(value) {
      if (!value) return fail('Add X-Content-Type-Options: nosniff');
      return /nosniff/i.test(value) ? pass(10, 'Browsers keep to the declared file type.') : warn(5, 'The only valid value is nosniff.');
    }
  },
  {
    name: 'Referrer-Policy', most: 10,
    why: 'Controls how much of the page address other sites receive when a visitor follows a link.',
    check(value) {
      if (!value) return fail('Add Referrer-Policy: strict-origin-when-cross-origin');
      if (/unsafe-url/i.test(value)) return warn(3, 'unsafe-url sends the full address to every site.');
      if (/no-referrer(?!-when)|same-origin|strict-origin/i.test(value)) return pass(10, 'Other sites receive little or nothing.');
      return warn(6, 'A stricter value, such as strict-origin-when-cross-origin, shares less.');
    }
  },
  {
    name: 'Permissions-Policy', most: 10,
    why: 'Limits which browser features the page can use, such as the camera, microphone and location.',
    check: (value) => (value ? pass(10, 'Browser features are limited.') : fail('Turn off what the site doesn’t use, for example camera=(), microphone=(), geolocation=()'))
  },
  {
    name: 'X-XSS-Protection', most: 5,
    why: 'Controlled a filter in older browsers. The filter caused problems of its own and is no longer used.',
    check: (value) => (!value || value.trim().startsWith('0') ? pass(5, 'Off or not set, which is the current advice.') : warn(2, 'Set it to 0 or remove it.'))
  },
  {
    name: 'Cross-Origin-Opener-Policy', most: 5,
    why: 'Separates this page from windows that other sites open.',
    check(value) {
      if (!value) return fail('Add Cross-Origin-Opener-Policy: same-origin');
      return /same-origin/i.test(value) ? pass(5, 'Windows from other sites are kept apart.') : warn(2, 'same-origin is stricter.');
    }
  },
  {
    name: 'Server', most: 5,
    why: 'Names the software behind the site. A version number helps an attacker look up known problems.',
    check(value) {
      if (!value) return pass(5, 'The software is not named.');
      return /\d/.test(value) ? warn(1, 'It appears to show a version number. Remove it.') : warn(3, 'It names the software without a version, which is common and gives little away.');
    }
  }
];

// Reads headers copied from a terminal or from a browser's developer tools. After a redirect, curl prints one block for
// each reply, and only the last one counts. Returns the status code, if there is one, and the headers by lower-case name.
export function parseHeaders(text) {
  let status = null, headers = {}, waiting = null;
  const add = (name, value) => { headers[name] = headers[name] ? `${headers[name]}, ${value}` : value; };
  for (const line of text.split(/\r?\n/).map((part) => part.trim())) {
    const reply = /^HTTP\/[\d.]+ (\d{3})/i.exec(line);
    const header = /^([a-z0-9][a-z0-9-]*):(?!\/\/)\s*(.*)$/i.exec(line);
    if (reply) {
      status = Number(reply[1]);
      headers = {};
      waiting = null;
    } else if (header && header[2]) {
      add(header[1].toLowerCase(), header[2]);
      waiting = null;
    } else if (header) {
      waiting = header[1].toLowerCase(); // Some browsers copy the value onto the next line.
    } else if (line && waiting) {
      add(waiting, line);
      waiting = null;
    }
  }
  return { status, headers };
}

function letter(score) {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  return score >= 40 ? 'D' : 'F';
}

// Takes headers with lower-case names. Returns the grade, the score out of 100 and one result per rule.
export function grade(headers) {
  const results = RULES.map((rule) => {
    const value = headers[rule.name.toLowerCase()] || '';
    return { name: rule.name, why: rule.why, most: rule.most, value, ...rule.check(value, headers) };
  });
  const total = (key) => results.reduce((sum, result) => sum + result[key], 0);
  const score = Math.round(total('points') / total('most') * 100);
  return { score, letter: letter(score), results };
}
