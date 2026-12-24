// Rules for the link checker. Everything runs on the visitor's device and no link is ever opened.
(function (root) {
  'use strict';
  // Official domains for a few brands that are often imitated. This is a small sample, not a full list.
  const BRANDS = {
    paypal: ['paypal.com'], google: ['google.com', 'google.ca', 'google.co.in'], microsoft: ['microsoft.com'],
    apple: ['apple.com'], amazon: ['amazon.com', 'amazon.ca', 'amazon.in'], netflix: ['netflix.com'],
    facebook: ['facebook.com'], instagram: ['instagram.com'], whatsapp: ['whatsapp.com'],
    linkedin: ['linkedin.com'], canadapost: ['canadapost.ca', 'canadapost-postescanada.ca'], interac: ['interac.ca']
  };
  const EXACT_ONLY = ['interac']; // One letter away from a normal word, so near matches are ignored.
  const TWO_PART = ['co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'co.in', 'gov.in', 'com.au', 'co.nz', 'co.jp', 'com.br', 'gc.ca', 'on.ca', 'qc.ca', 'bc.ca'];
  const SHORT = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'ow.ly', 'cutt.ly', 'rebrand.ly', 'buff.ly', 't.ly', 'rb.gy'];
  const TLDS = ['zip', 'mov', 'top', 'xyz', 'click', 'icu', 'cam', 'cfd', 'sbs', 'rest', 'tk', 'ml', 'ga', 'cf', 'gq'];
  const WORDS = ['login', 'signin', 'verify', 'password', 'otp', 'unlock', 'suspended', 'billing', 'refund', 'wallet', 'secure', 'confirm', 'reactivate'];
  const FILES = /\.(apk|exe|msi|scr|bat|cmd|js|vbs|jar|iso|dmg|zip|rar|7z|docm|xlsm|mobileconfig)$/i;

  const unmask = s => s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/[1|]/g, 'l').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't');
  function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      row = next;
    }
    return row[b.length];
  }
  function mainDomain(host) {
    const p = host.split('.');
    return p.slice(TWO_PART.includes(p.slice(-2).join('.')) ? -3 : -2).join('.');
  }
  function imitates(host, domain) {
    const labels = host.split('.').slice(0, -1);
    const parts = labels.flatMap(l => [...l.split('-'), l.replace(/-/g, '')]);
    for (const [brand, official] of Object.entries(BRANDS)) {
      if (official.includes(domain)) continue;
      for (const p of parts) {
        if (p === brand) return { brand, how: 'name' };
        if (unmask(p) === brand) return { brand, how: 'swap' };
        if (brand.length >= 6 && !EXACT_ONLY.includes(brand) && p.length >= 6 && distance(p, brand) === 1) return { brand, how: 'typo' };
      }
    }
    return null;
  }
  const defang = s => s.replace(/^http/i, 'hxxp').replace(/\./g, '[.]');

  function check(raw) {
    let text = String(raw || '').trim();
    if (!text) return { error: 'Enter a link to check.' };
    text = text.replace(/^hxxp/i, 'http').replace(/\[\.\]/g, '.');
    const wifi = /^WIFI:/i.test(text);
    if (wifi) {
      const get = k => { const m = text.match(new RegExp('(?:^WIFI:|;)' + k + ':((?:\\\\.|[^;\\\\])*)', 'i')); return m ? m[1].replace(/\\(.)/g, '$1') : ''; };
      const type = get('T').toUpperCase(), open = !type || type === 'NOPASS', weak = type === 'WEP';
      return { kind: 'wifi', verdict: open || weak ? 'care' : 'info', title: 'This code joins a Wi-Fi network',
        summary: `Network name: ${get('S') || 'not given'}. ` + (open ? 'It has no password, so anyone nearby can join. Avoid signing in to important accounts on it.' : weak ? 'It uses WEP, which is outdated and easy to break.' : 'Only join if you trust the place that displays the code. A network name can be copied.'), checks: [] };
    }
    const scheme = (text.match(/^([a-z][a-z0-9+.-]*):/i) || [])[1];
    const hostPort = /^[^\s/:]+\.[^\s/:]+:\d+/.test(text) || /^localhost:\d+/i.test(text);
    if (scheme && !hostPort && !/^https?$/i.test(scheme)) {
      if (/^(javascript|data|vbscript)$/i.test(scheme)) return { kind: 'script', verdict: 'high', title: 'High risk', summary: 'This is not a web address. It contains code or content that a browser could run directly.', checks: [] };
      return { kind: 'other', verdict: 'info', title: 'This is not a web link', summary: `It opens another app through "${scheme.toLowerCase()}:". Check that you expected this before continuing.`, checks: [] };
    }
    const assumed = !scheme || hostPort;
    let u;
    try { u = new URL(assumed ? 'https://' + text : text); } catch (e) { return { error: 'That does not look like a web link. Try something like example.com/page.' }; }
    const host = u.hostname.toLowerCase().replace(/\.$/, '');
    const isIP = /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[');
    if (!isIP && !host.includes('.')) return { error: 'That does not look like a web link. Try something like example.com/page.' };
    const domain = isIP ? host : mainDomain(host);
    const checks = []; let score = 0;
    const add = (state, points, name, why) => { checks.push({ state, name, why }); score += points; };

    if (assumed) add('ok', 0, 'Connection', 'No http or https was given, so HTTPS was assumed.');
    else if (u.protocol === 'http:') add('care', 15, 'Connection', 'The link uses HTTP, so information sent to the site is not encrypted.');
    else add('ok', 0, 'Connection', 'The link uses HTTPS. This protects the connection, but it does not prove the site is honest.');

    if (u.username || u.password) add('risk', 40, 'Hidden destination', `Everything before the @ sign is ignored. The link really goes to ${host}.`);
    if (isIP) add('risk', 35, 'Numeric address', 'The link uses an IP address in place of a name. Public sign-in pages rarely do this.');
    else {
      const puny = host.split('.').some(l => l.startsWith('xn--'));
      const fake = imitates(host, domain);
      if (puny) add('risk', 35, 'Look-alike characters', 'The name uses characters from outside the basic Latin alphabet. Some look identical to normal letters.');
      if (fake) add('risk', 50, 'Possible imitation', {
        name: `The address mentions "${fake.brand}", but its main domain is ${domain}, which is not one of that brand's domains on this checker's list.`,
        swap: `Some characters appear to be swapped to look like "${fake.brand}". The main domain is ${domain}.`,
        typo: `The name is one letter away from "${fake.brand}". The main domain is ${domain}.` }[fake.how]);
      if (!puny && !fake) add('ok', 0, 'Imitation', 'The name does not match the imitation patterns this checker knows.');
      if (SHORT.includes(domain)) add('care', 25, 'Shortened link', 'A link shortener hides the final destination.');
      if (TLDS.includes(host.split('.').pop())) add('care', 15, 'Domain ending', `Addresses ending in .${host.split('.').pop()} need extra care. Many are legitimate, but the ending is often abused.`);
      if (host.split('.').length - domain.split('.').length > 2) add('care', 10, 'Long subdomain', `Several names are stacked in front of the main domain, ${domain}. This can push the real domain out of view on a phone.`);
    }
    if (u.port) add('care', 10, 'Unusual port', `The link uses port ${u.port}. Most public websites do not show a port number.`);
    let path = u.pathname; try { path = decodeURIComponent(path); } catch (e) {}
    const tokens = (host + path + u.search).toLowerCase().split(/[^a-z]+/);
    const words = WORDS.filter(w => tokens.includes(w));
    if (words.length) add('care', words.length > 1 ? 15 : 8, 'Account wording', `The link contains ${words.map(w => `"${w}"`).join(', ')}. Real sites use these words too, so check the main domain.`);
    if ([...u.searchParams.values()].some(v => /^(https?:)?\/\//i.test(v))) add('care', 15, 'Redirect', 'The link contains another web address, so it may send you somewhere else.');
    if (FILES.test(path)) add('risk', 30, 'File download', `The link points to a ${path.match(FILES)[0].toLowerCase()} file, which can carry harmful content.`);
    const verdict = score >= 50 ? 'high' : score >= 15 ? 'care' : 'low';
    checks.sort((a, b) => ['risk', 'care', 'ok'].indexOf(a.state) - ['risk', 'care', 'ok'].indexOf(b.state));
    return { kind: 'url', verdict, score, host, domain, url: u.href, safe: defang(u.href), checks,
      title: { high: 'High risk', care: 'Be careful', low: 'No obvious warning signs' }[verdict],
      summary: { high: 'Do not open this link or enter any information.', care: 'Confirm the source another way before opening this link.', low: 'This does not guarantee the link is safe. Only open it if you expected it.' }[verdict] };
  }
  const api = { check, defang };
  if (typeof module !== 'undefined') module.exports = api; else root.LinkRules = api;
})(this);
