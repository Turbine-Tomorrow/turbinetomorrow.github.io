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
index.html          Home: hero, forecast explorer, why forecasts matter, what we work on
about.html          About: forecasting approach, model families, dashboards, the science
team.html           Team: photos and bios
contact.html        Contact: verified links, no form wired up yet (see below)
css/style.css       All styling (single stylesheet, no framework)
js/main.js          Mobile navigation
js/forecast.js      Forecast explorer: reads the workbook, draws the chart and tables
js/vendor/          Chart.js (charts) and SheetJS (reads Excel), bundled so no CDN is needed
data/               TurbineTomorrow_SampleData.xlsx, the numbers behind the forecast explorer
assets/             Favicons, logos, social preview image, team photos
```

## Updating the forecast data

The home page reads `data/TurbineTomorrow_SampleData.xlsx` each time it loads. **The numbers in it now are synthetic.**

1. Open the workbook and replace the values. Keep the sheet names and column headers as they are.
   - `States`: state names and installed capacity
   - `Models`: model names, type (NWP-S2S or AI-S2S), range (Both, Medium or Subseasonal) and line colour
   - `MediumRange_Forecast`: day 0 to 10, one row per state, model and day
   - `Subseasonal_Forecast`: week 1 to 5, one row per state, model, week and day
2. Save it under the same file name, commit and push. No code changes are needed.
3. Once the numbers are real, remove the "Sample data" line in `index.html` (search for `fx-sample`).

## Page view counter

The footer shows one total for the whole site, counted by the free [Abacus](https://abacus.jasoncameron.dev) service (no account needed). The code is at the end of `js/main.js`. Every page load on the published site adds one, including your own visits and refreshes; local previews don't count. The service deletes a counter that nobody has loaded for 6 months. If the site moves to another address, update `LIVE_HOST`.

## Previewing on your computer

Browsers block a double-clicked page from reading the workbook, so run a small server in this folder:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Content to check

- **Bios and titles** in `team.html` come from Rupanjan's site and Prof. Baidya Roy's IIT Delhi faculty page, as do the photos.
- **No email address** is shown on the site. Add one in `contact.html` if you want it.

## Enabling the contact form later

`contact.html` has a working contact-form markup commented out near the bottom of the page (search for "Contact form"). It isn't shown because no backend is wired up yet. To turn it on:

1. Sign up for a form backend such as [Formspree](https://formspree.io) (free tier is enough for low volume).
2. Replace `YOUR_FORM_ID` in the commented form's `action` attribute with your real Formspree endpoint.
3. Remove the `<!--` / `-->` wrapper around the form.

## Design notes

Colors, type, and the turbine-skyline motif are all derived directly from the Turbine Tomorrow logo (the exact navy/teal hex values are in `:root` at the top of `css/style.css`). Fonts are Poppins (headings) and Inter (body), loaded from Google Fonts — if you'd rather self-host fonts, swap the `<link>` tags in each page's `<head>` for local font files.
