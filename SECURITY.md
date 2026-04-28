# Security Policy

As a cybersecurity professional, I take the security of my own properties seriously. If you've found a vulnerability in this site or any of the tools hosted on it, I'd genuinely appreciate a responsible disclosure.

## Scope

In scope:
- The portfolio site itself (the live GitHub Pages deployment)
- The HeaderHound tool (`/tools/header-scanner.html`) and any client-side logic
- Configuration of HTTP headers, CSP, and other security controls

Out of scope:
- Third-party services (Google Fonts, public CORS proxies referenced in tools)
- Issues that require physical access, social engineering, or compromise of my accounts
- Theoretical issues without demonstrable impact
- Findings already disclosed publicly

## How to Report

Email: **shah.arhamm@gmail.com**

Please include:
- A clear description of the vulnerability
- Steps to reproduce, or a proof-of-concept
- The potential impact as you see it
- Your name or handle if you'd like credit (optional)

I'll aim to acknowledge any report within **72 hours** and provide a meaningful response within **7 days**.

## Disclosure Preferences

- Please give me a reasonable window to triage and fix before public disclosure (90 days is the standard I'd request).
- I'm happy to credit you in a `CHANGELOG.md` entry or in a future writeup if you'd like.
- Please don't run automated scanners that produce significant traffic — this is a static GitHub Pages site, but excessive load still affects shared infrastructure.

## Out of Bounds

Please do not:
- Access, modify, or destroy data that doesn't belong to you
- Perform testing that degrades service for other users
- Use findings for any purpose other than this disclosure
- Pivot from any vulnerability to attack other systems

## Recognition

I appreciate every responsible report. Researchers who follow this policy are welcome to mention their finding publicly *after* it's been resolved, and I'm happy to verify the fix and acknowledge their work.

---

*This policy is modeled on RFC 9116 and standard responsible-disclosure norms. Machine-readable contact information is available at [/.well-known/security.txt](.well-known/security.txt).*
