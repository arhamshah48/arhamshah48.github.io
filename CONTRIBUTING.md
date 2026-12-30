# Contributing

This is a personal portfolio, so I don't expect contributions. Bug reports are welcome as GitHub issues. Please report security problems by email, as described in [SECURITY.md](SECURITY.md).

## Using this as a template

The code is under the [MIT License](LICENSE). Before you publish your own version, replace my name, photo, resume, contact details and written content, which are not covered by that license.

## Conventions

- **HTML:** Semantic elements first. No inline event handlers. Every page works with a keyboard and at a width of 360 pixels. A link to another page opens a new tab (`target="_blank" rel="noopener" aria-describedby="new-tab"`), apart from the links back to the homepage.
- **CSS:** One rule per line, with custom properties for the colours of a page. Animations stop when the visitor asks for reduced motion.
- **JavaScript:** Plain JavaScript without a framework. Demos are ES modules and build the page with `el()` from `demos/ui.js`, never with `innerHTML`.
- **Python:** Standard library only, Python 3.10 or later, lines up to 120 characters.
- **Names:** `kebab-case` for web files and `snake_case` for Python files.
- **Comments:** They explain why something is done, not what the next line does.
- **Commits:** A short summary in the imperative, such as "Add IPv6 support to the scan consolidator".

Run both test commands in the [README](README.md#tests) before pushing. The same tests run before each deployment.
