# Arham Shah — Cybersecurity Portfolio

> Personal portfolio website covering my cybersecurity projects, experience and qualifications.

🌐 **Live site:** [arhamshah48.github.io](https://arhamshah48.github.io)

---

## About

This is the source for my cybersecurity portfolio: a homepage that covers my experience, education and skills in short illustrated sections, two academic security assessments with step-by-step replays, and five live demos. Built with HTML, CSS, JavaScript and Python, with no framework and no build step, and hosted free on GitHub Pages.

The site itself is a skill demonstration:
- Illustrated, animated sections and a piano you can play (sound is made in the browser)
- Fully responsive, accessible markup
- Zero external JS dependencies on the homepage
- Python and PostgreSQL that run inside the visitor’s browser, so nothing they enter leaves their device
- A real working tool (HeaderHound) that scans HTTP security headers
- No tracking and no analytics, with a Content Security Policy on the demo pages

## Repository Structure

```
.
├── index.html                          # Homepage
├── experience.html                     # Full experience
├── education.html                      # Degrees, certificates and labs
├── skills.html                         # All skills
├── 404.html                            # Custom not-found page
├── tools/
│   └── header-scanner.html             # HeaderHound — interactive HTTP header auditor
├── python/
│   ├── threat_hunter.py                # Finds attacks in sign-in logs
│   ├── email_forensics.py              # Explains why an email looks suspicious
│   ├── scan_consolidator.py            # Compares two Nmap scans of the same addresses
│   └── tests/                          # Unit tests
├── demos/
│   ├── threat-hunter.html              # Runs threat_hunter.py in the browser
│   ├── email-forensics.html            # Runs email_forensics.py in the browser
│   ├── access-lab.html                 # Row Level Security on a real PostgreSQL database
│   ├── link-checker.html               # Link and QR code checker
│   ├── link-rules.js                   # The checker's detection rules
│   ├── alert-triage.html               # Mobile alert triage simulation
│   └── vendor/                         # Pyodide, PGlite and jsQR, with their licences
├── writeups/
│   ├── edtech-assessment.html          # Web application security assessment (NDA)
│   ├── restaurant-chain-pentest.html   # External network security assessment (NDA)
│   ├── replay.js                       # Plays each assessment step by step
│   └── htb-walkthrough.html            # Sample HTB-style walkthrough writeup
├── assets/
│   ├── song.js                         # The tune. Change the music here
│   ├── story.js                        # Plays the music and draws the cable
│   ├── game.js                         # Crack the Code, the homepage game
│   ├── nav.js                          # The menu: a control room with sound bars, and the back-to-top arrow on wider screens
│   ├── flight.js                       # The plane on the experience page
│   ├── scenes.css                      # The drawings and their movement
│   ├── badge.jpg                       # Portrait on the security pass in the first screen
│   ├── arham-shah.webp                 # Portrait cut-out used in the homepage drawing
│   └── arham-shah.jpg                  # Finished portrait, also the browser tab icon
├── .well-known/
│   └── security.txt                    # RFC 9116 security researcher contact
├── robots.txt                          # Crawler directives
├── sitemap.xml                         # Search engine sitemap
├── README.md                           # This file
├── LICENSE                             # MIT
├── SECURITY.md                         # Vulnerability disclosure policy
├── CONTRIBUTING.md                     # Contribution guidelines
├── CHANGELOG.md                        # Version history
└── .github/
    └── workflows/
        └── deploy.yml                  # GitHub Actions auto-deploy
```

## Featured Work

| File | Description |
|---|---|
| **Web Application Security Assessment** | Pre-production academic assessment of a Next.js and Supabase web application. 12 security findings documented, including one critical. |
| **External Network Security Assessment** | Authorized academic assessment of 22 public IP addresses. No externally reachable services were identified within the assessed scope. |
| **Threat Hunter** | Live demo in Python. Five detection rules, alert correlation and MITRE ATT&CK mapping, with rules the visitor can tune or write. |
| **Email Forensics** | Live demo in Python. Reads an email's route, sender checks, links and attachments, then explains the risk. |
| **Access Control Lab** | Live demo on PostgreSQL. Thirteen checks show what each access policy allows and refuses. |
| **Link and QR Code Checker** | Live demo. Checks links and QR codes for phishing signs, on the visitor's device. |
| **Mobile Alert Triage Simulation** | Live demo. Six simulated mobile security alerts to review and respond to. |
| **HeaderHound** | Interactive HTTP security header scanner with letter-grade scoring. |

> Both assessments were team-based academic engagements conducted under NDA, not paid consulting. Client identities are protected; methodology and lessons learned are shared at a level that preserves confidentiality.

## Local Development

No build step. Clone and open `index.html` in your browser, or serve locally:

```bash
git clone https://github.com/arhamshah48/arhamshah48.github.io.git
cd arhamshah48.github.io
python3 -m http.server 8000
# Visit http://localhost:8000
```

### Python tools

They need Python 3.10 or later and nothing else.

```bash
cd python
python3 threat_hunter.py /var/log/auth.log
python3 email_forensics.py message.eml
python3 -m unittest discover tests
```

## Deployment

Auto-deploys to GitHub Pages on every push to `main` via the included GitHub Actions workflow (`.github/workflows/deploy.yml`).

To set up GitHub Pages from scratch:

1. Repository Settings → Pages
2. Source: **GitHub Actions**
3. Push to `main`. The workflow handles the rest.

## Tech Stack

- HTML5 (semantic markup)
- CSS3 (custom properties, grid, flexbox, no preprocessor)
- Vanilla JavaScript (no framework, no bundler)
- Python, through Pyodide in the browser
- PostgreSQL, through PGlite in the browser
- Google Fonts: Rethink Sans
- Web Audio for the music
- Hosted on GitHub Pages

## License

[MIT](LICENSE) — feel free to fork the structure as a template for your own portfolio. Content (writeups, case files, copy) is © Arham Shah.

## Contact

- 📧 [shah.arhamm@gmail.com](mailto:shah.arhamm@gmail.com)
- 💼 [linkedin.com/in/arham-m-shah](https://linkedin.com/in/arham-m-shah)
- 📍 Toronto, Canada
