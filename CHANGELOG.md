# Changelog

The first number changes with a redesign, the second with new features and the third with fixes or wording. Small releases from the same day are grouped, with the version of each change in brackets.

## 3.52.0 (2027-01-01)

- Classic view: it shows what can be clicked. The email address, LinkedIn and GitHub have a red line below them, as links on
  the other pages do, and the rows of the first screen that open a section have the small arrow of the rows further down.

## 3.51.0 (2026-12-31)

- The colourful view has the same details as the classic view and the resume: the month and year each qualification was
  completed, what HeaderHound does, two positive findings among the seven of the network assessment, and a link to GitHub.
- The computer in the film at the end shows the current resume, without a phone number. Nothing else in the film has changed.
- On small phones held sideways, the cards of the colourful view are no longer cut off. On short phones, all six groups of
  skills fit on the screen.
- The line below the motto no longer breaks before or after a separator. On phones, the lists of skills read as sentences.

## 3.50.0 (2026-12-31)

- The switch between the two views has left the first screen of the classic view, where the resume is now the only button. A
  line in the contact section leads to the colourful view, which opens at its start and keeps its switch back.
- On phones, the resume button on the first screen is as wide as the text above it.

## 3.49.0 (2026-12-31)

- Mobile Alert Triage has a new layout. The six alerts stand in a row above the open alert, the evidence and the decision are
  side by side, and the feedback runs across the card. On most computers all of it fits on one screen. On phones, the alerts
  stand in pairs.
- On all demo pages, the texts about the demo fill their card evenly, without a gap in one of the columns.
- Choices that are locked after an answer stay easy to see.

## 3.48.0 (2026-12-31)

- The demos of the classic view show a picture of each tool again, in place of an icon. The pictures are new, come from the
  demo pages as they look now, and lie in the soft cards without a frame or a background of their own.

## 3.47.0 (2026-12-31)

- The sections of the classic view have no buttons below their cards any more. Each job, certificate and group of skills opens
  its own details, and the resume and the profiles are together on the card of the contact section.
- On phones, the monitor and the keyboard are larger, and the text on the monitor stays inside it. All sizes now follow the
  height of the window while the bars of the browser show.
- The red keys fall onto the keyboard each time the first screen opens, also after a visit to another page. The list on the
  first screen presses the same keys.

## 3.46.0 (2026-12-31)

### Changed
- A cleaner classic view. Each section is one card in the colour of the background, shaped only by soft light and a soft shadow. There are no frames, dividing lines or underlines, and red marks only what you can press and the current section.
- All sections have the same layout: title and key on the left, the card on the right, and what to open next below the key. On phones, the title and key are on top and the button is at the bottom.
- The first screen shows one or two short facts for each section instead of a paragraph.
- The demos have simple icons instead of small screenshots.
- The menu shows the current section pressed in, like a key.
- The pages behind the homepage have the same soft cards and buttons.
- The pictures of the red keys are rendered again, with clean edges and a softer shadow.

### Removed
- The liquid glass (`assets/glass.js`), and the screenshots of the demos on the homepage.

## 3.45.0 (2026-12-31)

### Changed
- Stronger liquid glass in the classic view. The sheets are thicker and reach over the keys, so that you see each key bend and shift inside the glass. Their round edges are dark on one side and gather the light on the other. White haze lies only behind the text.
- More room in the classic view. Text stays away from the edge of the glass, the sheets are as wide as the menu bar, and there are fewer lines on phones.
- The tab icon is a small monitor with an A and a blinking red cursor, like the monitor on the homepage.

### Fixed
- On computers, the keys of Work experience, Projects and Skills lay on top of the glass instead of under it.

### Removed
- The folds of blue and red light in the background of all pages.

## 3.44.0 (2026-12-30)

### Added
- Real liquid glass on the homepage in the classic view. Each sheet is now a thick slab with round edges that bends what lies behind it, the key and the light on the table, and catches the light on its outline. It is drawn once for each size of the window (`assets/glass.js`), so scrolling stays smooth. Without WebGL, or with less transparency or more contrast asked for, the plain sheets stay.

### Changed
- Soft folds of blue and red light lie on the table, on the homepage and on the other pages, and give the glass something to bend.
- The keys lie further under the glass and show through it.
- Phones: the menu button is in the bottom right corner, and its list opens from there. There is more room between the text and the edge of the glass.

## 3.43.0 (2026-12-30)

### Added
- Phones: a new menu for the homepage in the classic view, a drop of glass at the bottom of the screen, near the thumb. It names the section on the screen and opens the list of all sections, the resume and the way back to the top. It takes the place of the row of letters at the top.

### Changed
- The glass in the classic view is a lot clearer. The large keys lie further under the sheets and show through them, and the light behind the glass is stronger.
- Phones: the bar at the top of the other pages is now two separate drops of glass.

### Fixed
- Phones: a long title in Demos no longer takes two lines, which made its picture smaller than the others.

## 3.42.0 (2026-12-30)

### Added
- Layered glass in the classic view. The text of each section lies on a sheet in a tray of clear glass, and the menu bar floats above the page.
- Visitors who prefer less transparency or more contrast get solid sheets.

### Changed
- The six large keys are new pictures: a red key inside clear glass, on a plate of blue glass. On a computer they lie partly under the sheet beside them.
- Buttons, the switch, the letters in the list and the panels of all other pages are of glass too. The bar at the top of these pages stays in view.
- Tab icon: the key with the A is of red glass on a plate of blue glass. The cursor still blinks.

## 3.41.0 (2026-12-30)

### Changed
- Tab icon: a red key with an A and a cursor below it that blinks like the one on the monitor. The key no longer jumps, and the letter stays the same. In a tab in the background the cursor does not blink.

## 3.40.0, 3.40.1 (2026-12-30)

### Changed
- New layout of the classic homepage on phones and tablets. The name and the sentence are as wide as the screen, the desk is larger, each section has one line in the list, and the resume and the switch are at the bottom, near the thumb.
- Every screen has the same margins, and the title of each section stands beside its key at the same height.
- The numbers of both projects stand in the same two columns, and Education has a column with the years.
- LinkedIn and GitHub are buttons on the contact screen.

### Fixed
- On the smallest phones each section fits one screen too.
- When two keys are pressed quickly one after the other, the page always ends at the second one. [3.40.1]

## 3.39.0 (2026-12-30)

### Added
- A monitor behind the keyboard of the classic homepage. It types the title of the key that is pressed, like a terminal, in the colours of the site. While the red keys drop onto the keyboard, it names each of them.

### Changed
- Links to other pages open in a new tab. Links back to the homepage stay in the same one.
- The preview image for shared links shows the monitor too.

## 3.38.1 (2026-12-29)

### Fixed
- The employer of my control room role is GardaWorld, at Aviva Canada. The resume, both views of the homepage and the Experience page now say so.

## 3.38.0 (2026-12-29)

### Added
- A preview image, which LinkedIn and messaging apps show when someone shares a link to the site.

### Changed
- Resume, still one page in the same layout: my location, the month of each qualification, a shorter summary, clearer skill groups, and the technologies I used at Finarya. The texts match the site.

## 3.37.1 (2026-12-29)

### Changed
- Classic view: corrected texts in the introduction, Work experience, Projects, Skills and the NDA line.
- Education shows when each qualification was completed: December 2025, September 2023, June 2021 and May 2018.
- Network case study: the seven findings are split into five security concerns and two positive observations. The number and the ratings are the same.
- Web application case study: the critical finding explains its evidence, its impact, the reason for the rating and what was not tested.
- HeaderHound is described as a JavaScript tool that analyzes the response headers a visitor pastes.

### Fixed
- Classic view: sentences that had one version for computers and one for phones were in the page twice, so programs that read its text saw doubled words. Each sentence is now there once.

## 3.37.0 (2026-12-29)

### Changed
- Classic view, Projects: each project shows its two key numbers in large type (12 findings, 1 critical, and 22 public IPs, 0 reachable services in scope) in place of the rows of coloured squares. The texts below no longer repeat the numbers.

## 3.36.0 (2026-12-29)

### Changed
- Classic view: a calmer menu bar. My name is on the left, the sections are plain words in the middle, and one red key glides to the section on the screen. The resume is a dark key on the right, next to an arrow back to the top. The bar no longer lets the page show through, and the dark plate behind the keys is gone.
- On phones, the bar has a white key for each letter and spreads over the whole width. Tablets show the whole words.

## 3.35.0 (2026-12-29)

### Changed
- Classic view on phones: the gaps between the screens are even. Each screen starts and ends at the same height, and the rows, pictures and text share the space in between. Contact starts with its title like the other screens.
- Tab icon: a red key like the ones on the keyboard. A letter goes down, and the next one comes up in two steps. In a tab in the background, the letters change without the press.
- The security policies of the 404 page and HeaderHound allow `data:` pictures, which the tab icon uses.

## 3.34.0 (2026-12-29)

### Added
- Classic view: when the page opens, the red keys drop out of the air onto the keyboard, and the section of each key appears as it lands. Visitors who prefer less motion, or who come back from another page of the site, see the finished screen at once.

### Changed
- Classic view: on a computer, the first screen has the name and the keyboard on the left and one list with the six sections on the right, with less than half the words. The lines between the keys and the sections are gone, and the shadows on the table are softer.

## 3.33.0 (2026-12-29)

### Added
- Classic view: a whole keyboard in the middle of the first screen, in place of the keypad with six keys. The six section keys are red with large initials, and a line joins each one to its section. Enter is the key for the resume.
- Classic view: the first screen now holds all roles, courses, projects, demos and skills on a computer, and the main point of each section on a phone.

### Changed
- Classic view: Experience is called Work experience there, so that every section has a letter of its own. The sections follow the order of a resume, the title line has straight edges on both sides, and the shadows on the table are lighter.

## 3.32.2 (2026-12-29)

### Changed
- The resume is one page now, in a new layout with justified text and a blue heading for each section. It includes my phone number again.

## 3.32.1 (2026-12-29)

### Changed
- More professional wording in the classic homepage, the pages behind both views, the demos and the two case studies. No facts changed.
- What I Learned is now called Lessons Learned.

### Removed
- The line about being based in Toronto, from the homepage, the page title and the link preview.

## 3.32.0 (2026-12-29)

### Changed
- New visitors get the classic view first, and the colourful view is one switch away. Visitors who have already chosen a view keep it. The classic view also shows without JavaScript now.

## 3.31.0 (2026-12-29)

### Added
- What I Learned, a page with three short lessons from the two assessments and the control room. Each one links to the case study or demo behind it, and the Projects section links to the page.
- Classic view: what I did in each role, what each demo does and what came of the two assessments. The last screen has a button for the resume.

## 3.30.0 (2026-12-29)

### Changed
- The tab icon is a key instead of my photo. It spells ARHAM, one letter every two seconds, and each key is pressed before the next one comes. In Safari and for visitors who prefer less motion it stays on the first key.

## 3.29.0 (2026-12-29)

### Changed
- The keypad of the classic view has a key for each section of the menu, in the same order: Projects, Demos, Experience, Education, Skills and Contact. Each key shows the first letter of its title, and its screen has exactly that title. Before, five keys spelled my name, so some of their titles were used nowhere else on the site.
- Experience and Education have a screen each, and the Skills screen lists the skills by category.
- On a computer the small keypad at the top shows the whole titles. On a phone the key of the current screen does.

## 3.28.1 (2026-12-29)

### Fixed
- The pictures of the six demos in the classic view show whole charts, tables and texts instead of cutting them off at the edge. On phones and tablets the H key no longer slides under them.

## 3.28.0 (2026-12-29)

### Changed
- The classic view of the homepage is a keypad on a light table whose five keys spell my name. The first screen shows the main facts next to the keys: education, current role, tools, assessments and email address. Each key, or its letter on a real keyboard, leads to a screen with more. It takes the place of the cards with tabs.
- On phones the keypad stands upright, and the facts are printed on it.
- The other pages have white panels on the same light table in the classic view, instead of blue-black cards.
- Addresses of sections, such as `#projects`, lead to the matching screen of the classic homepage, and the switch between the views keeps the place.

### Removed
- The line of years, `assets/story.js`

## 3.27.0 (2026-12-28)

### Changed
- The classic view has less white around its cards. On computers the name, the tabs and the switch share one row, and on the other pages the introduction of a case study and the notes below a demo are on cards too.
- On phones the Projects, Experience and Skills cards show one half at a time, with two buttons to turn to the other half, so that each half fits the screen. The addresses `#demos` and `#education` open their half.

### Fixed
- On phones, the resume button on the first card was cut off by the browser's bars, and the large year ran behind the text.
- On phones, the results table of the Access Control Lab was cut off, and each sample button took a row of its own.

## 3.26.0 (2026-12-28)

### Changed
- The cards of the classic view are a blue that is almost black, and the orange-red is now a deep red.

## 3.25.0 (2026-12-28)

### Changed
- The classic view is white with dark blue cards and orange-red details, on the homepage and on every other page.
- Experience, Education and Skills are set on cards too.

## 3.24.0 (2026-12-28)

### Changed
- The classic view is midnight blue, white and magenta. The homepage has white cards on a midnight blue page, and the other pages are white with a midnight blue bar at the top and bottom.

## 3.23.0 (2026-12-28)

### Added
- The classic view of the homepage is a folder of five cards: About, Projects, Experience, Skills and Contact. The first card tells my story along a line of years, with one step for each. On computers and tablets every card fills one screen.
- The address of a section, such as `#projects`, opens its card, and the browser's back button returns to the previous one

### Changed
- The classic view is black, ivory and red, on every page, and in the typeface Sora
- The texts of the classic homepage are in the first person

### Removed
- The security report of the previous classic view

## 3.22.1 (2026-12-28)

### Fixed
- The classic view no longer stays blank when its stylesheets arrive after the rest of the page

## 3.22.0 (2026-12-28)

### Added
- The classic view of the homepage is a security report about me, on two pages. The first page lists findings with their evidence and rating, and shows the severity of all 19 findings from the two client assessments. The second one has a timeline of my roles and education, a skills matrix in which every blue skill opens the work that shows it, and the demos.

### Changed
- The classic view is black, white and blue, and in the typeface Schibsted Grotesk
- The address of a section, such as `#projects`, leads to its part of the report

### Removed
- The navy panel and the two pages of the previous classic view

## 3.21.0 (2026-12-28)

### Changed
- The two pages of the classic view are set like a designed resume. A navy panel holds my name, summary and contact details on the first page, and my skills and contact details on the second one. The project numbers are large, and experience and education are timelines.
- The classic view is navy, white and brass, and in the typefaces Marcellus and Source Sans. The other pages match, with a navy bar at the top and bottom.

## 3.20.0 (2026-12-27)

### Changed
- The classic view of the homepage is a document of two pages, set like a printed resume, in place of seven screens. The first page has the summary, projects and demos, and the second one experience, education, skills and contact. Each page fits one screen on computers and tablets. On phones the text runs in one column.
- The classic view is white, black and blue, and in the typeface Source Serif

### Removed
- The engraved lines, the green screens and the menu of the classic view

### Fixed
- Switching to the colourful view on the first page of the classic view leads back to the top of the page

## 3.19.0 (2026-12-27)

### Added
- Engraved lines in the classic view, like the ones that protect banknotes and certificates from forgery. Each pattern is drawn from a word. The rings on the first and last screen have one ring for every letter of my name, and the ribbon below each section is drawn from its title.

### Changed
- The classic view has pale paper, black print and green lines in place of white, black and grey, and the typeface Libre Caslon
- Projects, experience and education stand in two columns

### Removed
- My portrait from the classic view

### Fixed
- Sections of the classic view left up to 42% of the screen empty at the bottom. Their rows now share the height.
- Pulling the homepage past its end showed a white edge below it. The edge now has the colour of the section above it.

## 3.18.0 (2026-12-27)

### Added
- A classic view of the whole site, for visitors who want just the facts. A switch on the homepage turns it on and off. It has the same text in one typeface and three colours, taken from my portrait: white, black and grey. The drawings, computer, game, keyboard, music, film and replays are left out.
- The browser remembers the choice, and the other pages follow it. An address that ends in `?view=classic` opens the site in the classic view.

## 3.17.0 (2026-12-26)

### Changed
- The film at the end of the homepage: the desk stays beside me until the end, and my resume is open on the computer screen. Phones show more of the desk. The part of the desk outside the video's last pictures comes from its earlier ones.
- Experience and Education are two sections now, each one screen. Education is grouped into cybersecurity and computer engineering, and shows its whole drawing.
- The project cards say what each number counts, and the network assessment says what the team found.
- Technical skills are in six groups instead of two, with the same names on the homepage and on the skills page.

## 3.16.0 (2026-12-26)

### Changed
- A new video at the end of the homepage: I work at my desk, turn round, smile and wave. The white background is cut away, and the light and colours are the video's own. The desk fades out softly while I turn. 129 pictures in 4.3 seconds.

## 3.15.0 (2026-12-25)

### Changed
- My face in the film at the end of the homepage looks the same as in the video: no added light, and the pictures keep the fine detail. Phones and computers use the same pictures, in the size of the video.

## 3.14.0 (2026-12-25)

### Changed
- The film at the end of the homepage uses the video's own pixels and colours, without the extra sharpening, and shows the whole wave: turning round, waving, lowering the hand and smiling. 127 pictures in 4.2 seconds.

## 3.13.0 (2026-12-25)

### Changed
- A new film at the end of the homepage, made from a second video, with a more natural smile and cleaner edges: 67 pictures in 2 seconds.

## 3.12.0 (2026-12-25)

### Changed
- The film at the end of the homepage is smoother and faster: 87 pictures in 2.2 seconds instead of 52 in 3.6. It leaves out the still start, and begins once about half of its pictures are there.

## 3.11.0 (2026-12-25)

### Changed
- Phones scroll from section to section again. Turning pages with a sideways swipe got in the way of the Experience and Education cards, which use the same swipe.

## 3.10.0 (2026-12-25)

### Added
- On phones the sections are pages that turn with a swipe, sideways or up. Bars at the top show which page is open and lead to the others.

### Changed
- The coffee mug next to the computer is gone.

### Fixed
- On phones whose browser bars cover part of the page, the last skills were hidden behind the next section.

## 3.9.0 (2026-12-25)

### Changed
- The film at the end of the homepage plays by itself when the visitor gets there, and again when they come back. The section no longer needs extra scrolling.

## 3.8.0 (2026-12-25)

### Changed
- The film at the end of the homepage runs a little longer, to a more relaxed smile. My face is brighter, and all its pictures are larger and sharper.
- The film follows the scroll at the same speed on slow and fast devices.

## 3.7.1 (2026-12-25)

### Fixed
- The cutout in the film at the end of the homepage is clean: my face, hands and chair are whole, the desk's edge is straight, and the pictures are larger on phones and computers.

## 3.7.0 (2026-12-25)

### Changed
- The film at the end of the homepage has no frame and no background: only me, my chair and the desk, in front of the section's own skyline. Its pictures are sharper, and phones get smaller ones.

## 3.6.0 (2026-12-25)

### Changed
- The homepage ends with a film: I work at my desk, turn round and wave as the visitor scrolls. It replaces the drawn chair.

## 3.5.0 (2026-12-25)

### Changed
- My ID card is back on the first screen, next to a computer. The computer's menu opens the security topics and the game, which were on the piano keys.
- The piano keyboard is part of the design, and its keys move with the music.
- The chair in front of the desk is back, with its full turn. My photo is the face and the upper body, in place of the drawn figure.

## 3.4.0 (2026-12-25)

### Changed
- I sit at the piano with a laptop, and nothing stands behind me any more.
- The piano keys explain everyday security problems in a speech bubble, with a moving picture and plain words. They used to show source code.
- Spot the attack is now Spot the scam: real and fake messages instead of log lines
- The chair at the end of the page shows my photo. It replaces the drawn figure and stands behind the desk.

### Removed
- The six short checks behind the keys and their tests

## 3.3.0 (2026-12-25)

### Added
- The page ends at my desk. I sit on an office chair in front of it, and scrolling turns the chair by 270 degrees until I face the visitor and wave.
- Tests for the turn of the chair

### Removed
- The video call

## 3.2.0 (2026-12-25)

### Added
- Every homepage section is exactly one screen, on phones, tablets and computers. Scrolling settles on one section at a time.

### Changed
- New first screen: I stand at a piano as wide as the page. A pressed key frees the screen behind me for its program, and closing it brings me back.
- My portrait at the end is a video call, with my keyboard and coffee in the room
- On phones the menu button sits at the top right, clear of the piano

### Removed
- The security pass with my name, and its picture

## 3.1.1 (2026-12-25)

### Changed
- The menu fills every screen. Its pictures grow with the space, and the control desk shows on small phones too.
- My portrait has a server rack and two screens behind me, and a laptop beside the coffee on the piano

## 3.1.0 (2026-12-25)

### Added
- The homepage keys are a piano again. Each key plays its note and runs its code.
- A new tune, original and in a major key, with a light swing. It starts with the first key a visitor plays, changes instrument from section to section, and the piano plays along.
- A sound switch on the piano, which follows the page once the music has started
- Short jingles in Spot the attack
- Tests for the tune

### Changed
- The coffee cup moved from the computer to the piano beside my portrait
- The piano is back in my portrait and on the page-not-found page, and some notes are back on the experience page

## 3.0.0 (2026-12-25)

A new homepage after feedback from visitors: more security, less music, less text and less than half the scrolling.

### Added
- A computer on the first screen. Each key runs a short security check, shows its code and answers again as you type.
- Spot the attack, a game that hides one attack among four log lines
- HeaderHound among the demos on the homepage
- Tests for the homepage checks and game rounds

### Changed
- Experience and education share one section, and phones show those cards side by side
- The Access Control Lab protects a help desk instead of a piano school

### Removed
- The opening screen, the tune, the piano and the musical game
- The musical notes on the experience page and the page-not-found page

## 2.16.2 (2026-12-24)

### Removed
- The sample walkthrough of an invented machine, and a picture that no page used

## 2.16.1 (2026-12-24)

### Changed
- HeaderHound grades headers that visitors paste, and no longer sends anything to another service

### Fixed
- HeaderHound could not check any website, because the free service it relied on stopped accepting requests without a paid key

## 2.16.0 (2026-12-24)

An engineering review of the whole repository. The design is unchanged.

### Added
- Tests for the link checker and HeaderHound rules, and more tests for the Python tools
- All tests run before each deployment, and a failed test stops it
- A Content Security Policy on every page

### Changed
- HeaderHound gives no grade when the helper service hides a site's security headers. Before, it graded the site as if they were missing.
- HeaderHound counts `frame-ancestors` as protection against framing and no longer calls a second helper service
- Large functions and shared page styles are split into smaller, named parts
- Shorter documentation that matches the current site

### Fixed
- Scan Consolidator stopped on reports with IPv6 addresses or with ports that have no state
- Threat Hunter assumed the year 2026 for Linux logs, which don't record a year. It now uses the current year.
- Accessibility problems on HeaderHound, the web application case study and the sample walkthrough
- The policy link in `security.txt` opened a plain text file

## 2.12.0 to 2.15.1 (2026-12-24)

### Added
- Both case studies open with short answers on scope, tools, role, findings, recommendations and lessons, and every finding lists its evidence, risk and fix (2.12.0)
- Every demo explains what it demonstrates (2.14.0)
- A cup of coffee in the opening scene (2.15.0)

### Changed
- More precise wording for the projects, the professional snapshot and the security roles (2.12.0, 2.14.0, 2.14.1)
- On phones, Menu and music are one joined button, and Home in the menu leads back to the top (2.13.0)

### Removed
- The line under the name on the security pass (2.15.1)

## 2.6.0 to 2.11.0 (2026-12-24)

### Added
- A control room menu with a picture of every section (2.6.0)
- Links from each project card to its case study and its replay, and a description of every role (2.8.0)
- An arrow that leads back to the top (2.10.0)

### Changed
- The Education drawing shows one book for each qualification (2.6.0)
- One Menu button replaces the earlier navigation (2.6.1, 2.7.0), and sound bars mark the current section (2.10.0)
- The portrait matches the artwork of the site (2.7.0), and the name is on a security pass (2.9.0)
- The professional snapshot tells the career story once, in three parts (2.8.0)
- The music repeats in each section until the visitor scrolls (2.11.0)

### Fixed
- The music button stays on the screen and keeps its size (2.6.1, 2.7.0)

### Removed
- Career introductions that were repeated in several sections (2.8.0)

## 2.5.0 to 2.5.2 (2026-12-24)

### Added
- Threat Hunter and Email Forensics, two demos written in Python, with unit tests (2.5.0)
- Access Control Lab, a demo on PostgreSQL (2.5.0)
- Step-by-step replays of both assessments (2.5.0)
- An Education page, separate from Experience (2.5.0)
- Demos on the resume, and a new resume design (2.5.0)

### Changed
- Separate homepage sections for Experience, Education, Projects and Demos (2.5.0)
- The resume lists the York University capstone and the two client assessments as one entry, because they are the same work (2.5.1)

### Fixed
- The opening skyline fills wide screens (2.5.2)

### Removed
- Four test images that were added by mistake (2.5.0)

## 2.4.0 to 2.4.2 (2026-12-24)

### Added
- Experience and Skills pages, so the homepage only needs short cards (2.4.0)
- Crack the Code, a small game about code length (2.4.0)
- IT, implementation and development skills (2.4.0)

### Changed
- The opening screen and the first section show a security workstation next to the keyboard (2.4.2)

### Fixed
- The music always plays in its written order (2.4.0)
- The link checker reads payment codes: UPI codes, plain UPI IDs and EMV shop codes. It also says when a code has no payee name (2.4.1)

## 2.3.0 (2026-12-24)

### Changed
- The homepage has six sections and is about half as long
- Music controls are less prominent

## 2.2.0 and 2.2.1 (2026-12-24)

### Added
- Link and QR Code Checker, and Mobile Alert Triage Simulation (2.2.0)
- Animated drawings on the project cards (2.2.0)
- Diploma, Spring Boot, Oracle SQL, Git and CIS Controls on the resume (2.2.0)
- A professional snapshot on the homepage and a section about my contribution on both assessment pages (2.2.1)

## 2.1.0 (2026-12-24)

### Added
- Projects, education and technical skills on the homepage
- An opening screen, music that follows the scrolling, and animated scenes that fit phones

### Changed
- Professional wording across the homepage and both project pages
- Project pages again include scope, methodology and limitations

## 2.0.0 (2026-12-23)

### Changed
- A new homepage: my story told as a song, with a piano visitors can play
- Job titles and dates that match the resume, which can now be downloaded
- Simpler words and a new palette on every page
- The sample walkthrough is labelled as a sample and hidden from search engines

### Fixed
- The homepage photo did not load, and the page was too wide on phones
- HeaderHound added a website's `Server` header to the page without escaping it

### Removed
- Phone number and unfinished project cards on the homepage

## 1.0.0 (2026-04-28)

### Added
- First public release: a homepage, two assessment case studies under NDA, a sample walkthrough and a 404 page
- HeaderHound, an HTTP security header checker
- `SECURITY.md` and `.well-known/security.txt`
- `robots.txt`, `sitemap.xml` and automatic deployment to GitHub Pages
