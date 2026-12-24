# Security policy

If you find a security problem in this site or its demos, please tell me privately before you publish it.

## Reporting

Email **shah.arhamm@gmail.com** with:

- the page or file affected
- steps to reproduce the problem
- what an attacker could do with it

I aim to reply within 72 hours and to give you an assessment within 7 days. Please allow up to 90 days for a fix before you publish. If you would like credit, I will name you in the [changelog](CHANGELOG.md).

## In scope

- The pages at `arhamshah48.github.io` and the code in this repository
- The demos, especially anything that lets text from a log, email, link, QR code or header run as code or leave the visitor's device
- HeaderHound
- The deployment workflow

## Out of scope

- Services run by others: GitHub Pages, Google Fonts and corsproxy.io
- Code that a visitor writes in Threat Hunter or the Access Control Lab and that only affects their own browser
- Missing HTTP response headers, because GitHub Pages doesn't allow custom ones
- Flaws in the third-party code in `demos/vendor`, unless they can be exploited through this site. Please report the rest to those projects.
- Social engineering, physical access and denial of service

Please don't run automated scanners that create a lot of traffic, and don't access data that isn't yours.

Contact details are also in [security.txt](.well-known/security.txt).
