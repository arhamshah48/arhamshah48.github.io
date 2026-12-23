# Contributing

This is a personal portfolio repository, so contributions in the traditional sense aren't expected — but a few notes for anyone landing here:

## If You've Found a Bug

Open an issue or email me directly. See [SECURITY.md](SECURITY.md) for security-specific reports.

## If You Want to Use This as a Template

Feel free. The code is MIT licensed (see [LICENSE](LICENSE)). Just please:
- Replace all of my personal content (name, bio, case files, contact info) before publishing
- Don't claim my writeups or case files as your own work — those are © Arham Shah
- I'd love to see what you build — drop me a line if you fork it

## If You're a Recruiter or Hiring Manager

You're probably not contributing — you're evaluating. Welcome 👋

The code is intentionally readable and well-commented. The site is intentionally distinctive. Both reflect how I approach professional work: with clarity, attention to detail, and a bit of personality.

If you'd like to discuss the technical decisions in the case files (or anything else on this site), reach out via [email](mailto:shah.arhamm@gmail.com) or [LinkedIn](https://linkedin.com/in/arham-m-shah).

## Style Conventions

For my own future reference and anyone forking:

- **HTML:** Semantic tags first, then accessibility attributes, then styling hooks. No inline JS handlers.
- **CSS:** Custom properties at `:root`. BEM-ish class names. Mobile breakpoint at 800px.
- **Naming:** kebab-case for files, hyphen-separated CSS classes, descriptive over clever.
- **Commits:** Imperative present tense ("Add X" not "Added X" or "Adding X").

## Local Development

```bash
git clone https://github.com/arhamshah48/arhamshah48.github.io.git
cd arhamshah48.github.io
python3 -m http.server 8000
```

Visit `http://localhost:8000`.
