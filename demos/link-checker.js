(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  // Untrusted text is only ever added as text, never as HTML.
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const SAMPLES = [
    ['Fake sign-in page', 'https://paypal.com.account-check.example/verify/login'],
    ['Swapped letters', 'https://rnicrosoft.example/password'],
    ['Hidden destination', 'http://www.google.com@192.0.2.10/refund'],
    ['Unexpected app file', 'https://parcel-update.example/tracker.apk'],
    ['Fake refund payment', 'upi://pay?pa=refund-desk@examplebank&pn=Refund%20Support&am=4999&cu=INR'],
    ['Ordinary page', 'https://www.example.com/about']
  ];
  function message(t) { $('message').textContent = t || ''; $('message').hidden = !t; }
  function list(checks) {
    const ul = el('ul', 'checks');
    checks.forEach(c => { const li = el('li'), d = el('div'); d.append(el('h3', '', c.name), el('p', '', c.why)); li.append(el('span', 'state ' + c.state, { risk: 'Risk', care: 'Caution', ok: 'No issue' }[c.state]), d); ul.append(li); });
    return ul;
  }
  function show(raw, fromQR) {
    const r = LinkRules.check(raw), box = $('result');
    box.textContent = '';
    if (r.error) {
      box.hidden = true;
      message(fromQR ? 'The QR code contains plain text and no link: ' + raw.slice(0, 200) : r.error);
      return;
    }
    message('');
    const v = el('div', 'verdict ' + r.verdict); v.append(el('h2', '', r.title), el('p', '', r.summary)); box.append(v);
    if (r.kind === 'url') {
      const p = el('p', 'address'), i = r.url.indexOf(r.host, r.url.lastIndexOf('@', r.url.indexOf('/', 8)) + 1), at = i + r.host.length - r.domain.length;
      p.append('Main domain highlighted: ', el('br'), r.url.slice(0, at), el('b', '', r.domain), r.url.slice(at + r.domain.length));
      box.append(p);
      box.append(list(r.checks), el('h3', '', 'Report'));
      const report = [`Result: ${r.title}`, `Link: ${r.safe}`, `Main domain: ${LinkRules.defang(r.domain)}`, ...r.checks.filter(c => c.state !== 'ok').map(c => `${c.state === 'risk' ? 'Risk' : 'Caution'}: ${c.name}`)].join('\n');
      box.append(el('p', 'small', 'The link is written so it can’t be clicked by accident.'), el('pre', '', report));
      if (navigator.clipboard) { const b = el('button', '', 'Copy report'); b.type = 'button'; b.onclick = () => navigator.clipboard.writeText(report).then(() => b.textContent = 'Report copied', () => b.textContent = 'Couldn’t copy. Select the text above'); box.append(b); }
    } else if (r.kind === 'payment') {
      const dl = el('dl', 'details');
      r.details.forEach(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v.slice(0, 200))); dl.append(d); });
      box.append(dl, list(r.checks));
    } else box.append(el('pre', '', String(raw).slice(0, 500)));
    box.hidden = false;
    box.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function readImage(src, done) {
    const img = new Image();
    img.onerror = () => { done(); message('That image couldn’t be opened. Try a PNG or JPG.'); };
    img.onload = () => {
      let found = null;
      for (const max of [1000, 500, 1800, 700, 1400, 300]) {
        const k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        found = jsQR(x.getImageData(0, 0, w, h).data, w, h);
        if (found && found.data) break;
      }
      done();
      if (found && found.data) { $('link').value = found.data; show(found.data, true); }
      else { $('result').hidden = true; message('No QR code was found in that image. Try a clearer, closer picture.'); }
    };
    img.src = src;
  }
  $('form').addEventListener('submit', e => { e.preventDefault(); show($('link').value); });
  $('qr').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const u = URL.createObjectURL(f); readImage(u, () => { URL.revokeObjectURL(u); e.target.value = ''; });
  });
  $('sample-qr').addEventListener('click', () => readImage('sample-qr.png', () => {}));
  SAMPLES.forEach(([name, url]) => { const b = el('button', '', name); b.type = 'button'; b.onclick = () => { $('link').value = url; show(url); }; $('samples').append(b); });
})();
