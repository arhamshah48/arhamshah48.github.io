# Setup Guide — Getting the Site Live on GitHub Pages

A step-by-step for taking this repo from your local machine to a live URL. Should take 10–15 minutes if you've used Git before.

---

## Step 1 — Create the GitHub Repository

1. Sign in at [github.com](https://github.com)
2. Click **+** → **New repository**
3. **Repository name:** `arhamshah48.github.io` ← *exact format matters for free user-site hosting*
4. **Visibility:** Public
5. **Do NOT** check "Add a README" — we already have one
6. Click **Create repository**

> Naming the repo `<your-username>.github.io` makes GitHub Pages serve it at the root URL `https://<your-username>.github.io`. Any other name and it serves at `https://<your-username>.github.io/<repo-name>/`, which is uglier.

## Step 2 — Push This Code to the Repo

Open a terminal in the folder containing all these files (where `index.html`, `README.md`, etc. live) and run:

```bash
# Initialize git
git init

# Stage everything
git add .

# First commit
git commit -m "Initial commit: portfolio site v1.0"

# Set the default branch to main
git branch -M main

# Connect to your new GitHub repo (replace YOUR-USERNAME)
git remote add origin https://github.com/YOUR-USERNAME/YOUR-USERNAME.github.io.git

# Push
git push -u origin main
```

You'll be prompted for credentials. If you have 2FA on GitHub (you should), you'll need a **Personal Access Token** instead of your password — generate one at Settings → Developer settings → Personal access tokens → Tokens (classic).

## Step 3 — Enable GitHub Pages

1. In your repo on GitHub, go to **Settings** → **Pages** (left sidebar)
2. Under **Build and deployment**:
   - **Source:** GitHub Actions
3. That's it — no other config. The workflow in `.github/workflows/deploy.yml` will handle the rest.

## Step 4 — Watch the Deploy Run

1. Go to the **Actions** tab in your repo
2. You should see "Deploy to GitHub Pages" running (or already complete)
3. Once it finishes (usually under 60 seconds), your site is live at:
   ```
   https://YOUR-USERNAME.github.io
   ```

## Step 5 — Test the Site

Visit the URL and check:
- [ ] Homepage loads cleanly
- [ ] Navigation links scroll to the right sections
- [ ] Project cards link to the case files
- [ ] HeaderHound tool works (try scanning `mozilla.org`)
- [ ] 404 page shows up (visit a fake URL like `/nonexistent`)
- [ ] Mobile view looks good (browser dev tools → device mode)

## Step 6 — Update the URLs in This Repo

A few files reference `arhamshah48.github.io` as a placeholder. If your URL is different (e.g., a custom domain later), update:

- `README.md` — the "Live site" link at the top
- `robots.txt` — the Sitemap line
- `sitemap.xml` — every `<loc>` URL
- `.well-known/security.txt` — the Canonical and Policy lines

Find-and-replace `arhamshah48.github.io` with your actual URL.

## Step 7 — Update the Year-from-Now Cycle

A few things have built-in expiry:

- `.well-known/security.txt` has `Expires: 2027-12-31` — refresh this before then
- `CHANGELOG.md` should get a new entry for any major change

## Optional — Custom Domain

If you ever want `arhamshah.com` instead of `arhamshah48.github.io`:

1. Buy the domain (Namecheap, Cloudflare, etc. — ~$10–15/year)
2. In your repo: Settings → Pages → Custom domain → enter `arhamshah.com`
3. At your domain registrar, add these DNS records:
   ```
   A     @    185.199.108.153
   A     @    185.199.109.153
   A     @    185.199.110.153
   A     @    185.199.111.153
   CNAME www  arhamshah48.github.io
   ```
4. Wait 10–60 minutes for DNS to propagate
5. Back in GitHub Pages settings, check **Enforce HTTPS**

---

## Workflow for Future Updates

Every time you want to update the site:

```bash
# Make your changes locally
# Then:
git add .
git commit -m "Add new writeup: XYZ"
git push
```

The Actions workflow will redeploy automatically. Updates appear live within a minute.

## Troubleshooting

**Deploy failed?**
- Check the Actions tab for the error log
- Most common cause: case sensitivity in filenames (Linux is strict, macOS isn't)

**Site loads but styles broken?**
- Hard-refresh (Cmd/Ctrl + Shift + R) to clear cache
- Check that you pushed all files, not just `index.html`

**Site URL returns 404?**
- Make sure the repo is named *exactly* `<username>.github.io`
- Check Settings → Pages — Source must be "GitHub Actions"
- Wait a few minutes after first deploy; DNS sometimes lags

**Need help?** Email me — happy to dogfood my own contact info.
