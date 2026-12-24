# Arham Shah — Cybersecurity Portfolio

> Personal portfolio website covering my cybersecurity projects, experience and qualifications.

🌐 **Live site:** [arhamshah48.github.io](https://arhamshah48.github.io)

---

## About

This is the source for my cybersecurity portfolio — a homepage that covers my experience, qualifications and skills in short illustrated sections, plus two academic security assessments and a few small security tools. Built with vanilla HTML, CSS, and JavaScript — no framework, no build step, hosted free on GitHub Pages.

The site itself is a skill demonstration:
- Illustrated, animated sections and a piano you can play (sound is made in the browser)
- Fully responsive, accessible markup
- Zero external JS dependencies on the homepage
- A real working tool (HeaderHound) that scans HTTP security headers
- No tracking and no analytics, with a Content Security Policy on the demo pages

## Repository Structure

```
.
├── index.html                          # Homepage
├── experience.html                     # Full experience and education
├── skills.html                         # All skills
├── 404.html                            # Custom not-found page
├── tools/
│   └── header-scanner.html             # HeaderHound — interactive HTTP header auditor
├── demos/
│   ├── link-checker.html               # Link and QR code checker
│   ├── link-rules.js                   # The checker's detection rules
│   ├── alert-triage.html               # Mobile alert triage simulation
│   └── vendor/                         # jsQR library (Apache 2.0)
├── writeups/
│   ├── edtech-assessment.html          # Web application security assessment (NDA)
│   ├── restaurant-chain-pentest.html   # External network security assessment (NDA)
│   └── htb-walkthrough.html            # Sample HTB-style walkthrough writeup
├── assets/
│   ├── song.js                         # The tune. Change the music here
│   ├── story.js                        # Plays the music and draws the cable
│   ├── game.js                         # Crack the Code, the homepage game
│   ├── flight.js                       # The plane on the experience page
│   ├── scenes.css                      # The drawings and their movement
│   └── arham-shah.jpg                  # Portrait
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
- Google Fonts: Rethink Sans
- Web Audio for the music
- Hosted on GitHub Pages

## License

[MIT](LICENSE) — feel free to fork the structure as a template for your own portfolio. Content (writeups, case files, copy) is © Arham Shah.

## Contact

- 📧 [shah.arhamm@gmail.com](mailto:shah.arhamm@gmail.com)
- 💼 [linkedin.com/in/arham-m-shah](https://linkedin.com/in/arham-m-shah)
- 📍 Toronto, Canada
