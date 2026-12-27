# Turbine Tomorrow

Source for the Turbine Tomorrow website — a static, no-build-step site (plain HTML/CSS/JS) meant to be published as a **GitHub Pages organization site**.

## Publishing this at turbinetomorrow.github.io

GitHub Pages publishes a repo at the bare `https://<org>.github.io` domain only when the repo itself is named **exactly** `<org>.github.io`. For the "Turbine Tomorrow" organization, that means:

1. In the **Turbine Tomorrow** GitHub organization, create a new repository named exactly:
   ```
   turbinetomorrow.github.io
   ```
   (If the org's actual slug isn't `turbinetomorrow`, use whatever the org's handle is instead — the repo name must match the org handle exactly, lowercase.)
2. Push the contents of this folder to that repo's default branch (`main`):
   ```bash
   cd turbinetomorrow-site
   git init
   git add .
   git commit -m "Initial site"
   git branch -M main
   git remote add origin https://github.com/turbinetomorrow/turbinetomorrow.github.io.git
   git push -u origin main
   ```
3. In the repo's **Settings → Pages**, confirm the source is set to "Deploy from a branch" → `main` → `/ (root)`. For a `<org>.github.io` repo this is usually enabled automatically.
4. Within a few minutes, the site is live at `https://turbinetomorrow.github.io`.

No build step, bundler, or `gh-pages` branch is needed — GitHub Pages serves the HTML/CSS/JS files directly.

## File structure

```
index.html          Home — hero, mission blurb, services teaser, team preview, contact CTA
services.html        Services & Solutions — forecasting approach, model families, dashboards
team.html            Team — full bios
contact.html         Contact — verified links, no form wired up yet (see below)
css/style.css        All styling (single stylesheet, no framework)
js/main.js           Mobile nav toggle only — no other scripts, no build step
assets/              Favicons, nav/footer logo lockups, social preview image
```

## Content you should review before making this public

- **Rupanjan Banerjee's bio** (`team.html`, and the preview on `index.html`) is a generic placeholder ("Developer & Researcher" / "builds the forecasting tools and dashboards"). Replace it with real wording whenever you're ready.
- **Prof. Somnath Baidya Roy's title and research themes** were pulled from his public IIT Delhi faculty page and cross-checked by search — double-check the wording still matches how he'd want to be described before this goes live, since he hasn't reviewed it directly.
- **No email address is shown anywhere on the site.** None was provided, and rather than invent one, the Contact page only links to verified channels (GitHub org, Rupanjan's site, Prof. Baidya Roy's faculty page + listed office phone). If you want an email on the page, add it directly in `contact.html`.
- **The GitHub org link** assumes the org's handle is `turbinetomorrow` (`github.com/turbinetomorrow`). If the actual org slug differs, update the `href` values in the footer and Contact page (search the HTML files for `github.com/turbinetomorrow`).

## Enabling the contact form later

`contact.html` has a working contact-form markup commented out near the bottom of the page (search for "Contact form"). It isn't shown because no backend is wired up yet. To turn it on:

1. Sign up for a form backend such as [Formspree](https://formspree.io) (free tier is enough for low volume).
2. Replace `YOUR_FORM_ID` in the commented form's `action` attribute with your real Formspree endpoint.
3. Remove the `<!--` / `-->` wrapper around the form.

## Design notes

Colors, type, and the turbine-skyline motif are all derived directly from the Turbine Tomorrow logo (the exact navy/teal hex values are in `:root` at the top of `css/style.css`). Fonts are Poppins (headings) and Inter (body), loaded from Google Fonts — if you'd rather self-host fonts, swap the `<link>` tags in each page's `<head>` for local font files.
