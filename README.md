# Arham Shah — Cybersecurity Portfolio

> Personal portfolio website showcasing my cybersecurity work, case files, and tooling.

🌐 **Live site:** [arhamshah.github.io](https://arhamshah.github.io) *(replace with your actual URL once deployed)*

---

## About

This is the source for my cybersecurity portfolio — a homepage that tells my story as a song, plus two client projects and a small security tool. Built with vanilla HTML, CSS, and JavaScript — no framework, no build step, hosted free on GitHub Pages.

The site itself is a skill demonstration:
- An illustrated story with a piano you can play (sound is made in the browser)
- Fully responsive, accessible markup
- Zero external JS dependencies on the homepage
- A real working tool (HeaderHound) that scans HTTP security headers
- Security-conscious by default — proper headers, no tracking, no analytics

## Repository Structure

```
.
├── index.html                          # Homepage
├── 404.html                            # Custom not-found page
├── tools/
│   └── header-scanner.html             # HeaderHound — interactive HTTP header auditor
├── writeups/
│   ├── edtech-assessment.html          # Case File 0001 — EdTech security assessment (NDA)
│   ├── restaurant-chain-pentest.html   # Case File 0002 — Restaurant chain pentest (NDA)
│   └── htb-walkthrough.html            # Sample HTB-style walkthrough writeup
├── assets/
│   ├── song.js                         # The tune. Change the music here
│   ├── story.js                        # Plays the music and draws the cable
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
| **EdTech Platform Assessment** | 4-week security assessment of a Next.js + Supabase web platform. 12 vulnerabilities documented (1 critical, 5 high). |
| **Restaurant Chain External Pentest** | External perimeter pentest across 22 IPs. Pivoted to OSINT and identity-based threat modeling when the network perimeter held. |
| **HeaderHound** | Interactive HTTP security header scanner with letter-grade scoring. |

> Both client engagements were conducted under NDA. Client identities are protected; methodology and lessons learned are shared at a level that preserves confidentiality.

## Local Development

No build step. Clone and open `index.html` in your browser, or serve locally:

```bash
git clone https://github.com/arhamshah/arhamshah.github.io.git
cd arhamshah.github.io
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
