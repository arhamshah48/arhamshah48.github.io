# Changelog

All notable changes to this portfolio are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.15.1] — 2026-12-24

### Removed
- The line under the name on the security pass

## [2.15.0] — 2026-12-24

### Added
- A cup of coffee in the opening scene and a mention in the contact section

### Changed
- The security pass has a new line: "Coffee in. Threats out."

## [2.14.1] — 2026-12-24

### Changed
- The network project says "testing for exposed services", because none were found within scope

## [2.14.0] — 2026-12-24

### Added
- Every demo explains what it demonstrates, briefly on its homepage card and in more detail on its own page

### Changed
- New wording in the professional snapshot, the two corporate security roles and both project descriptions

## [2.13.0] — 2026-12-24

### Changed
- On phones, Menu and music are one joined button, so less of the text is covered
- On phones, the way back to the top is Home in the menu and a link at the end of the page
- The menu has more space on phones, and no button looks selected when it opens

## [2.12.0] — 2026-12-24

### Added
- Both case studies open with short answers on scope, tools, my role, findings, recommendations and lessons
- Every finding lists its evidence, its risk and the recommended fix

### Changed
- More precise project descriptions and a simpler contact message on the homepage

## [2.11.0] — 2026-12-24

### Changed
- The music keeps repeating in each section until the visitor scrolls, then moves on to the next part of the tune
- The security pass has a new line: "Good ear for trouble."

## [2.10.0] — 2026-12-24

### Added
- An arrow leads back to the top from anywhere below the first screen

### Changed
- Sound bars and a yellow frame mark the section you came from in the menu, instead of the red cable
- The menu has a Home button and a Close button that match

## [2.9.0] — 2026-12-24

### Changed
- My name hangs in the first screen on a security pass with my portrait, instead of a small line above the headline

## [2.8.0] — 2026-12-24

### Added
- Each project card links straight to its case study and to its step-by-step replay
- Every role on the homepage has a one-line description of the work

### Changed
- The Professional Snapshot tells the career story once, in three short parts: software engineering, corporate security operations and offensive cybersecurity
- Homepage skills are tags, in the same two groups
- Shorter project and demo descriptions, smaller card pictures and tighter spacing

### Removed
- Career introductions that were repeated in the first screen, Experience and Education

## [2.7.0] — 2026-12-24

### Changed
- The portrait stands behind a keyboard in the site's own artwork, with a purple blazer and a city skyline
- One Menu button replaces the panel of sockets, and the red cable now plugs into the screens in the control room

### Fixed
- The music button keeps the same size and place all the way down the page

## [2.6.1] — 2026-12-24

### Changed
- One clear Menu button opens the control room, and the panel names only the section on the screen

### Fixed
- The music button stays on the screen in every section

## [2.6.0] — 2026-12-24

### Added
- The menu is a patch panel: the red cable plugs into the section on the screen
- A control room opens from the menu, with a picture of every section

### Changed
- The Education drawing shows four books, one for each qualification, stacking up to graduation

## [2.5.2] — 2026-12-24

### Changed
- The menu is a plain bar that appears after the first section, so it no longer sits under the big keyboard

### Fixed
- The opening skyline now fills wide screens

## [2.5.1] — 2026-12-24

### Changed
- The resume lists the York University capstone and the two client assessments as one entry, because they are the same work

## [2.5.0] — 2026-12-24

### Added
- Threat Hunter and Email Forensics, two live demos written in Python
- Access Control Lab, a live demo on a real PostgreSQL database
- Step-by-step replays of both client assessments
- An Education page, separate from Experience
- A piano key menu that shows the current section
- Unit tests for the Python tools
- Live demos on the resume

### Changed
- The homepage has separate sections for Experience, Education, Projects and Demos
- Clearer, livelier wording across the site
- A new resume design with clickable links

### Removed
- Four test images that were added to the repository by mistake

## [2.4.2] — 2026-12-24

### Changed
- The opening screen now shows a security workstation, with the music keyboard smaller
- The first section pairs the keyboard player with a security dashboard

## [2.4.1] — 2026-12-24

### Fixed
- The link and QR checker now reads payment codes: UPI codes, plain UPI IDs and EMV shop codes
- Payee names are read from loosely formatted codes, and the result says when a code has no name

## [2.4.0] — 2026-12-24

### Added
- Experience and Skills pages, so the homepage only needs short, clickable cards
- Crack the Code, a small game about code length
- IT, implementation and development skills

### Fixed
- The music now always plays in its written order

## [2.3.0] — 2026-12-24

### Changed
- Homepage reduced to six sections and about half its length
- Career scenes moved into three experience and education cards
- Music controls are less prominent

## [2.2.1] — 2026-12-24

### Added
- Professional snapshot on the homepage
- My Contribution section on both assessment pages

### Changed
- Two chapter titles and several finding headings

## [2.2.0] — 2026-12-24

### Added
- Live demos: Link and QR Code Checker, and Mobile Alert Triage Simulation
- Animated illustrations on the project cards
- The name at the top of each project page links to the About me section
- Diploma, Spring Boot, Oracle SQL, Git and CIS Controls on the resume

## [2.1.0] — 2026-12-24

### Added
- Projects, education and technical skills sections on the homepage
- Opening screen, scroll-driven music and animated scenes that fit phones

### Changed
- Professional wording across the homepage and both project pages
- Project pages again include scope, methodology and limitations

## [2.0.0] — 2026-12-23

### Changed
- New homepage: my story told as a song, with a piano visitors can play
- First screen that says what job I want and links to my projects
- Resume download, and job titles and dates that match the resume
- Simpler words and a colourful new palette on every page
- The sample walkthrough is now clearly labelled as a sample and hidden from search

### Fixed
- Homepage photo did not load
- Homepage was too wide on phones
- HeaderHound put a website's `Server` header into the page without escaping it

### Removed
- Phone number and unfinished project cards on the homepage

## [1.0.0] — 2026-04-28

### Added
- Initial public release of the portfolio site
- Homepage with hero, about, experience timeline, skills, projects, certifications, and contact sections
- Case File 0001: EdTech Platform Security Assessment (NDA-protected)
- Case File 0002: Restaurant Chain External Pentest (NDA-protected)
- HeaderHound — interactive HTTP security header scanner
- Sample HTB-style writeup template
- Custom 404 page matching the site's aesthetic
- `SECURITY.md` and RFC 9116 `.well-known/security.txt` for responsible disclosure
- `robots.txt` and `sitemap.xml` for SEO
- GitHub Actions workflow for automatic deployment to GitHub Pages

### Design
- "Cyberpunk dossier" aesthetic — dark base with magenta + cyan + lime accents
- Custom typography stack: Syne (display), JetBrains Mono (body), Bebas Neue (numerals)
- Aurora-glow background, noise texture overlay, classification banner
- Fully responsive — mobile breakpoint at 800px

---

<!-- Template for future entries:

## [1.1.0] — YYYY-MM-DD

### Added
- New writeup: <title>

### Changed
- <description>

### Fixed
- <description>

### Security
- <description>

-->
