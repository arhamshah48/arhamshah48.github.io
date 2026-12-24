(function () {
  'use strict';
  // All people, addresses and events below are fictional. IP addresses come from ranges reserved for documentation.
  const ALERTS = [
    { id: 'MOB-101', time: '09:04', title: 'Parcel fee text message', source: 'Link opened on a managed phone', real: true,
      story: 'An employee opened a link in a text message that asked for a small parcel delivery fee.',
      facts: [['Message', 'Your parcel is on hold. Pay $1.95 to release it: parcel-fee.example/pay'], ['Domain age', '2 days'], ['Page content', 'Copy of a company sign-in page'], ['Web activity', 'Form submitted at 09:03'], ['Employee', 'Says they typed their work password']],
      tool: 'Splunk', query: 'index=web_proxy dest_domain="parcel-fee.example"\n| table _time user src_ip http_method uri_path',
      actions: ['Reset the password and end active sessions', 'Delete the text message and close the alert', 'Send a phishing reminder to all staff', 'Wait to see whether the account is misused'], best: 0,
      why: 'The page was new, copied a company sign-in page and received a password. The account should be treated as compromised, so securing it comes first. Blocking the domain and checking for other recipients come next.', attack: 'T1660 Phishing (Mobile)' },
    { id: 'MOB-102', time: '09:21', title: 'Repeated sign-in prompts', source: 'Identity provider', real: true,
      story: 'An employee received 14 sign-in approval prompts in six minutes. The last one was approved.',
      facts: [['Approved from', '203.0.113.44, a country the employee has never signed in from'], ['Employee location', 'Toronto office, by badge record'], ['Employee', 'Approved one to stop the prompts'], ['Password', 'Entered correctly each time'], ['After sign-in', 'New mailbox forwarding rule created']],
      tool: 'Microsoft Sentinel', query: 'SigninLogs\n| where UserPrincipalName == "j.lee@company.example"\n| project TimeGenerated, IPAddress, Location, ResultType, AuthenticationRequirement',
      actions: ['Ask the employee to ignore future prompts', 'End active sessions, reset the password and remove the forwarding rule', 'Block the country and close the alert', 'Turn off multi-factor authentication for the account'], best: 1,
      why: 'The attacker already had the password and wore the employee down until they approved a prompt. The new forwarding rule shows the account is being used, so access must be cut off and the rule removed.', attack: 'T1621 Multi-Factor Authentication Request Generation' },
    { id: 'MOB-103', time: '09:40', title: 'Sign-in from a new country', source: 'Identity provider', real: false,
      story: 'A sales manager signed in from Portugal for the first time.',
      facts: [['Device', 'The manager’s usual managed phone, compliant'], ['Sign-in method', 'Passkey stored on that phone'], ['Travel record', 'Approved trip to Lisbon, started yesterday'], ['Previous sign-in', 'Toronto, 19 hours earlier'], ['After sign-in', 'Normal email and calendar use']],
      tool: 'Microsoft Sentinel', query: 'SigninLogs\n| where UserPrincipalName == "m.costa@company.example"\n| extend Device = tostring(DeviceDetail.displayName)\n| project TimeGenerated, Location, Device, ResultType',
      actions: ['Lock the account until the manager returns', 'Wipe the phone remotely', 'Record the travel evidence and close the alert', 'Reset the password for the whole sales team'], best: 2,
      why: 'The device, passkey, travel record and timing all support a normal sign-in. Recording why it was closed helps the next analyst and avoids locking out someone who is working.' },
    { id: 'MOB-104', time: '10:12', title: 'Office Wi-Fi seen at an airport', source: 'Phone security agent', real: true,
      story: 'A phone joined a network with the same name as the office Wi-Fi while the employee was at an airport.',
      facts: [['Network name', 'Company-Office'], ['Security', 'Open. The real office network uses WPA3-Enterprise'], ['Access point', 'Not on the company’s list'], ['Certificate', 'Warning shown for the email server'], ['Phone status', 'Still connected']],
      tool: 'Splunk', query: 'index=mobile_agent event="wifi_connected" ssid="Company-Office"\n| search NOT [| inputlookup approved_access_points.csv | fields bssid]\n| table _time user bssid security',
      actions: ['Increase the office Wi-Fi signal', 'Close it, because the network name is correct', 'Ask the employee to accept the certificate warning', 'Disconnect the phone, then review its sessions'], best: 3,
      why: 'Anyone can copy a network name. The missing encryption, unknown access point and certificate warning suggest someone is trying to intercept traffic. Get the phone off the network, then check what was sent.', attack: 'T1557.004 Adversary-in-the-Middle: Evil Twin' },
    { id: 'MOB-105', time: '10:35', title: 'QR code opened by 38 people', source: 'Web filter', real: false,
      story: 'Many employees scanned the same QR code within an hour, which triggered a volume alert.',
      facts: [['Destination', 'menu.cafe-supplier.example'], ['Domain age', '6 years'], ['Owner', 'The company’s approved cafeteria supplier'], ['Page content', 'Lunch menu, with no sign-in form'], ['Physical check', 'Poster is genuine, with no sticker over the code']],
      tool: 'Splunk', query: 'index=web_proxy dest_domain="menu.cafe-supplier.example"\n| stats dc(user) AS people count BY uri_path http_method',
      actions: ['Record the checks and close the alert', 'Reset passwords for all 38 people', 'Block every QR code on company phones', 'Isolate all 38 phones'], best: 0,
      why: 'High volume alone is not a threat. The supplier is approved, the page asks for nothing and the poster was checked in person. A sensible follow-up is to tune the alert rule.' },
    { id: 'MOB-106', time: '10:58', title: 'App installed outside the store', source: 'Device management', real: true,
      story: 'A phone reported a new app called Delivery Tracker that did not come from the official app store.',
      facts: [['Installed from', 'A file downloaded through a link in a chat message'], ['Permissions', 'Read text messages, draw over other apps, accessibility control'], ['Developer', 'Unknown signing certificate'], ['Network', 'Contacts 198.51.100.23 every 60 seconds'], ['Data at risk', 'One-time codes sent by text']],
      tool: 'Splunk', query: 'index=mdm event="app_installed" install_source!="official_store"\n| table _time device app_name permissions signer',
      actions: ['Ask the employee to rate the app', 'Isolate the phone from company data and keep it for investigation', 'Restart the phone and close the alert', 'Remove the alert rule, because staff may install apps'], best: 1,
      why: 'A delivery app has no need to read texts or control the screen. With regular contact to an unknown server, this fits malware that steals one-time codes. Isolating the phone limits harm and keeps the evidence.', attack: 'T1655 Masquerading (Mobile)' }
  ];
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let answers = {}, current = 0;
  const verdictName = real => real ? 'Real threat' : 'False alarm';
  const correct = a => { const r = answers[a.id]; return { v: r.real === a.real, a: r.action === a.best }; };

  function queue() {
    $('queue').textContent = '';
    ALERTS.forEach((a, i) => {
      const li = el('li'), b = el('button'); b.type = 'button';
      if (i === current) b.setAttribute('aria-current', 'true');
      b.append(el('strong', '', a.title), `${a.id}, ${a.time}. ${answers[a.id] ? 'Reviewed' : 'New'}`);
      b.onclick = () => open(i); li.append(b); $('queue').append(li);
    });
    $('progress').firstChild.textContent = `${Object.keys(answers).length} of ${ALERTS.length} reviewed`;
  }
  function choices(title, name, options, picked, locked) {
    const f = el('fieldset'); f.append(el('legend', '', title));
    options.forEach((o, i) => { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = name; r.value = i; r.required = true; r.checked = picked === i; r.disabled = locked; l.append(r, el('span', '', o)); f.append(l); });
    return f;
  }
  function go(box) { box.focus({ preventScroll: true }); const t = box.getBoundingClientRect().top; if (t < 0 || t > innerHeight * .6) box.scrollIntoView({ block: 'start' }); }
  function open(i, quiet) {
    current = i; queue();
    const a = ALERTS[i], done = answers[a.id], box = $('alert'); box.textContent = '';
    box.append(el('h2', '', a.title), el('p', 'small', `${a.id}, ${a.time}. Source: ${a.source}`), el('p', '', a.story));
    const t = el('table', 'table'), b = el('tbody');
    a.facts.forEach(([k, v]) => { const r = el('tr'), h = el('th', '', k); h.scope = 'row'; r.append(h, el('td', '', v)); b.append(r); });
    t.append(b); box.append(t);
    const d = el('details'); d.append(el('summary', '', `Example ${a.tool} search`), el('pre', '', a.query)); box.append(d);
    const form = el('form');
    form.append(choices('What is this?', 'real', ['Real threat', 'False alarm'], done ? (done.real ? 0 : 1) : -1, !!done), choices('What should happen first?', 'action', a.actions, done ? done.action : -1, !!done));
    if (!done) { form.append(el('button', 'main', 'Submit decision')); form.onsubmit = e => { e.preventDefault(); const f = new FormData(form); answers[a.id] = { real: f.get('real') === '0', action: +f.get('action') }; open(i, true); const fb = box.querySelector('.feedback'); fb.focus({ preventScroll: true }); fb.scrollIntoView({ block: 'nearest' }); if (Object.keys(answers).length === ALERTS.length) summary(); }; }
    box.append(form);
    if (done) {
      const c = correct(a), fb = el('div', 'feedback'); fb.tabIndex = -1;
      fb.append(el('h3', '', c.v && c.a ? 'Good decision' : c.v ? 'Right call, but a different first step is better' : `This is a ${verdictName(a.real).toLowerCase()}`));
      if (!c.a) fb.append(el('p', '', `Best first step: ${a.actions[a.best]}.`));
      fb.append(el('p', '', a.why)); if (a.attack) fb.append(el('p', '', `MITRE ATT&CK: ${a.attack}`));
      const all = Object.keys(answers).length === ALERTS.length, next = ALERTS.findIndex(x => !answers[x.id]);
      const n = el('button', 'main', all ? 'View shift report' : 'Next alert'); n.type = 'button'; n.onclick = () => all ? go($('summary')) : open(next); fb.append(n); box.append(fb);
    }
    if (!quiet) go(box);
  }
  function summary() {
    const s = $('summary'), res = ALERTS.map(correct), v = res.filter(r => r.v).length, act = res.filter(r => r.a).length;
    const missed = ALERTS.filter(a => a.real && !answers[a.id].real).length, extra = ALERTS.filter(a => !a.real && answers[a.id].real).length;
    s.textContent = ''; s.append(el('h2', '', 'Shift report'), el('p', '', `You classified ${v} of 6 alerts correctly and chose the best first step for ${act} of 6.`),
      el('p', '', missed ? `${missed} real ${missed > 1 ? 'threats were' : 'threat was'} closed as a false alarm.` : 'No real threats were missed.'), el('p', '', extra ? `${extra} false ${extra > 1 ? 'alarms were' : 'alarm was'} treated as a threat.` : 'No false alarms were escalated.'));
    const report = ['Simulated shift report', ...ALERTS.map(a => `${a.id} ${a.title}: ${verdictName(answers[a.id].real)}. First step: ${a.actions[answers[a.id].action]}.${correct(a).v && correct(a).a ? '' : ' (Review recommended)'}`)].join('\n');
    s.append(el('pre', '', report)); const row = el('div', 'row');
    if (navigator.clipboard) { const c = el('button', '', 'Copy report'); c.type = 'button'; c.onclick = () => navigator.clipboard.writeText(report).then(() => c.textContent = 'Report copied', () => c.textContent = 'Couldn’t copy. Select the text above'); row.append(c); }
    const r = el('button', '', 'Start again'); r.type = 'button'; r.onclick = () => { answers = {}; s.hidden = true; open(0); }; row.append(r); s.append(row); s.hidden = false;
  }
  open(0, true);
})();
