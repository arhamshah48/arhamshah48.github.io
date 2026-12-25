# Maintenance guide

[README.md](README.md) explains how to run and test the site. This page covers the tasks that come up less often.

## Common changes

| To change | Edit |
|---|---|
| Resume | Replace `assets/Arham-Shah-Resume.pdf` and keep the file name |
| Homepage text | `index.html` |
| Homepage styles | `assets/home.css`, and `assets/scenes.css` for the drawings |
| Case study styles | `writeups/case-study.css` and `writeups/replay.css` |
| Homepage menu | The buttons in `#options` and the `.topic` with the same name in `index.html`: a picture, two short sentences and a link. Write for a reader who doesn't work in IT |
| Music | `assets/song.js` for the notes, `assets/music.js` for the instruments |
| Rounds of Spot the scam | `assets/scam-rounds.js` |
| Detection rules | `python/`, `demos/link-rules.js` or `tools/header-rules.js`, with a test for each new rule |

After adding a page, list it in `sitemap.xml`. Give it a Content Security Policy like the other pages.

## Publishing

1. In the repository's **Settings → Pages**, the source must be **GitHub Actions**.
2. Push to `main`. The **Actions** tab shows the tests and then the deployment.
3. If a style or script looks out of date, reload the page without the cache (Ctrl or Cmd + Shift + R).

File names are case-sensitive on GitHub Pages, even if they aren't on your computer.

## Using another domain

1. In **Settings → Pages**, enter the domain under **Custom domain**.
2. At the domain registrar, add these records:

   | Type | Name | Value |
   |---|---|---|
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `arhamshah48.github.io` |

3. When GitHub has checked the domain, turn on **Enforce HTTPS**.
4. Update the address in the resume and in every file this command lists:

   ```bash
   git grep -l "arhamshah48.github.io" -- ":!CHANGELOG.md"
   ```

   Links to the repository itself on github.com stay the same.

## Reminders

- `.well-known/security.txt` expires on 31 December 2027. Set a new date before then.
- When you update a library in `demos/vendor`, update its version in `demos/vendor/README.md` and try every demo that uses it.
