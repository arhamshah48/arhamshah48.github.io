# Arham Shah: Cybersecurity Portfolio

The source of [arhamshah48.github.io](https://arhamshah48.github.io), my portfolio site. It covers my experience and education, two academic security assessments and six demos that run in the browser. The homepage is a desk with a monitor and a keyboard, which has a red key for each section: Work experience, Education, Projects, Demos, Skills and Contact. The first screen lists all six sections beside the desk. A key types its title on the monitor, like a terminal, and leads to a screen with more. When the page opens, the red keys drop onto the keyboard and bring their sections with them.

This is the classic view, in white, blue-black and deep red. A switch on the homepage turns the whole site into a colourful view with drawings and music. Its homepage opens with my ID card, a computer whose menu explains everyday security problems in plain words, and a piano keyboard that moves with the music. [`?view=colourful`](https://arhamshah48.github.io/?view=colourful) at the end of an address opens the site that way, and `?view=classic` leads back.

The site is static: plain HTML, CSS and JavaScript, with no framework and no build step. The Python and PostgreSQL demos run on the visitor's device through WebAssembly, so there is no server to maintain or attack.

## Contents

| Project | What it does | Main files |
|---|---|---|
| Homepage computer | Six everyday security problems in plain words, and Spot the scam, a short game of real and fake messages. | [`assets/computer.js`](assets/computer.js) |
| Threat Hunter | Finds attacks in sign-in logs with five detection rules, joins the alerts into incidents and maps them to MITRE ATT&CK. Visitors can tune the rules or write one. | [`python/threat_hunter.py`](python/threat_hunter.py) |
| Email Forensics | Reads a raw email and explains its route, sender checks, links and attachments. | [`python/email_forensics.py`](python/email_forensics.py) |
| Access Control Lab | Tests Row Level Security policies on a PostgreSQL database with 13 access checks. | [`demos/access-worker.js`](demos/access-worker.js) |
| Link and QR Code Checker | Looks for phishing signs in links, QR codes and UPI payment codes. It never opens the link. | [`demos/link-rules.js`](demos/link-rules.js) |
| Mobile Alert Triage | Six simulated alerts to classify and respond to, with a shift report at the end. | [`demos/alert-triage.js`](demos/alert-triage.js) |
| HeaderHound | Scores the HTTP security headers of a website, pasted from a terminal or browser. | [`tools/header-rules.js`](tools/header-rules.js) |
| Web application assessment | Case study of a pre-production Next.js and Supabase application, with 12 documented findings. | [`writeups/edtech-assessment.html`](writeups/edtech-assessment.html) |
| External network assessment | Case study of 22 public IP addresses. No externally reachable service was found within the scope. | [`writeups/restaurant-chain-pentest.html`](writeups/restaurant-chain-pentest.html) |

Both assessments were authorized team projects at York University, carried out under NDA. They were not paid consulting. The case studies leave out anything that could identify the clients.

## How it works

```
index.html, experience.html, education.html, skills.html, insights.html, 404.html
assets/      Homepage styles, drawings, menu and the resume
  computer.js        The homepage computer: its menu, the music and the game, Spot the scam
  scam-rounds.js     The messages in the game
  film.js, desk/     Me at my desk at the end of the homepage, a film that plays when you get there
  song.js, music.js  The tune, and the code that plays it without audio files
  view.js            Switches between the colourful and the classic view
  classic.css        The classic homepage, a desk, in place of home.css and scenes.css
  intro.js           The arrival of the classic homepage: the keys drop onto the keyboard
  keypad.js, keypad/ The keys and the monitor, and their pictures, which are rendered in Blender
  glass.js           The sheets of liquid glass on the classic homepage, drawn with WebGL
  icon.js, icon/     The tab icon, a small monitor with an A and a blinking cursor
  classic-pages.css  The classic view of all other pages, on top of their own styles
demos/       One HTML page and one script for each demo
  ui.js              Helpers the demos share: building elements, tables, starting a worker
  python-worker.js   Runs the Python tools with Pyodide
  access-worker.js   Runs PostgreSQL with PGlite
  vendor/            Unmodified third-party code, with versions and licences
python/      The Python tools and their unit tests
tools/       HeaderHound
writeups/    Case studies and their step-by-step replays
```

- **One copy of the Python code.** The browser loads the same files that run in a terminal and in the tests.
- **Workers for heavy tasks.** Python and PostgreSQL run in Web Workers, so the page stays responsive. A task that runs too long is stopped and the worker is restarted.
- **Rules kept apart from pages.** The game's rounds, tune, link checker and HeaderHound rules are plain modules that don't touch the page, so they can be tested with Node.

## Security

- **Nothing is uploaded.** The demos and HeaderHound process logs, emails, links, images and headers on the visitor's device.
- **Content Security Policy.** Every page has one. The demo pages and HeaderHound allow only this site's own scripts and can't send requests. A page's policy doesn't cover its workers, so the Python worker also switches off its network functions once it has loaded. GitHub Pages can't send custom headers, so each policy is a `<meta>` tag, which can't include `frame-ancestors`.
- **No code from other websites.** Pyodide, PGlite and jsQR are stored in [`demos/vendor`](demos/vendor). Only the font comes from another host, Google Fonts.
- **Input is treated as text.** Values from logs, emails and headers are added to the page as text, never as HTML.
- **Visitor-written rules.** Threat Hunter runs a visitor's own Python rule with `exec`. This is acceptable only because it happens in that visitor's browser, in a worker with its network functions switched off. It must never be moved to a server.
- **No analytics or cookies.** The site stores one thing in the browser: which of the two views the visitor chose. It never leaves the device.

Please report problems as described in [SECURITY.md](SECURITY.md).

## Limits

- HeaderHound can't fetch a website's headers itself, because browsers don't let one site read another's. Its grade covers headers only.
- The link checker uses fixed rules and a short list of brands. A clean result does not prove that a link is safe.
- The sign-in logs, emails, alerts and people in the demos are fictional.

## Run it locally

The demos use modules and workers, which need a web server. Opening the files directly won't work.

```bash
git clone https://github.com/arhamshah48/arhamshah48.github.io.git
cd arhamshah48.github.io
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

The Python tools need Python 3.10 or later and no packages:

```bash
python3 python/threat_hunter.py /var/log/auth.log
python3 python/email_forensics.py message.eml
python3 python/scan_consolidator.py scan.xml
```

## Tests

```bash
python3 -m unittest discover -s python/tests
node --test
```

The first command tests the Python tools. The second tests the game's rounds, the film, tune, link checker and HeaderHound rules, and needs Node 22 or later. Neither needs any packages.

## Deployment

Every push to `main` runs the tests and then publishes the site to GitHub Pages. If a test fails, nothing is published. See [`deploy.yml`](.github/workflows/deploy.yml). [SETUP.md](SETUP.md) covers maintenance, such as moving to another domain.

## License

The code is available under the [MIT License](LICENSE). The written content is © Arham Shah. Third-party code keeps its own licence, listed in [`demos/vendor`](demos/vendor/README.md).

## Contact

[Email](mailto:shah.arhamm@gmail.com) or [LinkedIn](https://linkedin.com/in/arham-m-shah).
