// Three invented emails. Every name, company and address is fictional and uses domains reserved for examples.
const receipt = (from, by, ip, time) => `Received: from ${from} (${from} [${ip}])\n\tby ${by} with ESMTPS; ${time}`;

export const SAMPLES = [
  {
    name: 'Password warning', company: 'maplebridge.example',
    text: `${receipt('mail7.quick-send.example', 'mx.maplebridge.example', '203.0.113.88', 'Tue, 10 Mar 2026 13:22:41 +0000')}
${receipt('desktop-k2', 'mail7.quick-send.example', '198.51.100.23', 'Tue, 10 Mar 2026 13:22:36 +0000')}
Authentication-Results: mx.maplebridge.example;
\tspf=softfail smtp.mailfrom=quick-send.example;
\tdkim=none;
\tdmarc=fail header.from=micros0ft-security.example
Return-Path: <bounce@quick-send.example>
From: "Microsoft Account Team" <no-reply@micros0ft-security.example>
Reply-To: helpdesk@account-review.example
To: jordan@maplebridge.example
Subject: Final notice: your password expires today
Date: Tue, 10 Mar 2026 13:22:35 +0000
MIME-Version: 1.0
Content-Type: multipart/mixed; boundary="edge"

--edge
Content-Type: text/html; charset="utf-8"

<html><body><h2>Your password expires today</h2>
<p>We noticed unusual sign-in activity. Verify your account within 2 hours or it will be suspended.</p>
<p><a href="http://203.0.113.50/office/login?email=jordan%40maplebridge.example">https://login.microsoft.com/verify</a></p>
<p><a href="https://micros0ft-security.example/help">Get help</a></p>
<div style="display:none">Lovely weather for a picnic. Minutes of the garden club are attached.</div>
<p>Microsoft Account Team</p></body></html>

--edge
Content-Type: application/pdf
Content-Disposition: attachment; filename="Sign-in report.pdf.html"
Content-Transfer-Encoding: base64

PGh0bWw+PGJvZHk+PGgxPlNpZ24gaW48L2gxPjxwPlByYWN0aWNlIGZpbGUsIGhhcm1sZXNzLjwvcD48L2JvZHk+PC9odG1sPg==
--edge--
`
  },
  {
    name: 'Urgent request from the CEO', company: 'maplebridge.example',
    text: `${receipt('smtp3.cloudpost.example', 'mx.maplebridge.example', '198.51.100.77', 'Fri, 13 Mar 2026 20:48:12 +0000')}
${receipt('webmail.cloudpost.example', 'smtp3.cloudpost.example', '192.0.2.140', 'Fri, 13 Mar 2026 20:48:09 +0000')}
Authentication-Results: mx.maplebridge.example;
\tspf=pass smtp.mailfrom=maplebridge-office.example;
\tdkim=pass header.d=maplebridge-office.example;
\tdmarc=pass header.from=maplebridge-office.example
Return-Path: <dana.whitfield@maplebridge-office.example>
From: "Dana Whitfield, CEO" <dana.whitfield@maplebridge-office.example>
Reply-To: dana.whitfield.private@cloudpost.example
To: accounts@maplebridge.example
Subject: Quick favour before the weekend
Date: Fri, 13 Mar 2026 20:48:08 +0000
MIME-Version: 1.0
Content-Type: text/plain; charset="utf-8"

Hi,

I am in a board meeting and can't talk. I need a wire transfer sent to a new
supplier by end of day. Please keep this between us until it is announced.

Send me the bank details form and I will fill it in.

Dana
`
  },
  {
    name: 'Library newsletter', company: 'maplebridge.example',
    text: `${receipt('out2.riverside-library.example', 'mx.maplebridge.example', '192.0.2.61', 'Mon, 9 Mar 2026 14:05:20 +0000')}
${receipt('newsletter.riverside-library.example', 'out2.riverside-library.example', '192.0.2.60', 'Mon, 9 Mar 2026 14:05:17 +0000')}
Authentication-Results: mx.maplebridge.example;
\tspf=pass smtp.mailfrom=riverside-library.example;
\tdkim=pass header.d=riverside-library.example;
\tdmarc=pass header.from=riverside-library.example
Return-Path: <news@riverside-library.example>
From: "Riverside Library" <news@riverside-library.example>
To: jordan@maplebridge.example
Subject: March events: piano recital and book club
Date: Mon, 9 Mar 2026 14:05:15 +0000
MIME-Version: 1.0
Content-Type: text/html; charset="utf-8"

<html><body><h2>March at the library</h2>
<p>Join us for a piano recital on Saturday the 21st, and the book club on the 26th.</p>
<p><a href="https://riverside-library.example/events">See all events</a></p>
<p><a href="https://riverside-library.example/unsubscribe">Unsubscribe</a></p></body></html>
`
  }
];
