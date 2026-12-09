# Emma's Encore: notes for working on the code

A pink, mobile-first PWA where Emma logs and rates the shows she sees in London. One user, no server: the diary lives in the browser and syncs with a Google Sheet through an Apps Script web app. See [README.md](README.md) for features and [docs/google-sheet-setup.md](docs/google-sheet-setup.md) for the sheet.

## Commands

```bash
npm install
npm run dev         # http://localhost:5173
npm test            # Vitest, jsdom
npm run e2e         # Playwright: e2e/, Android (Pixel, Chromium), iPhone (WebKit) and desktop; starts its own dev servers
npm run typecheck   # tsc -b
npm run lint        # ESLint (including the React hooks rules)
npm run format      # Prettier; CI runs format:check
npm run build       # tsc -b && vite build → dist/
```

CI (`.github/workflows/deploy.yml`) runs lint, the format check, the unit tests, the browser tests and the build on every PR and push, and deploys `main` to GitHub Pages: https://chadheise.github.io/emmas-encore/

## How it fits together

- **State:** `src/lib/store.tsx` is the one React context. Visits and settings are kept in localStorage under the keys in `src/lib/storage.ts` (prefix `encore:`). Changing what is stored means bumping `SETTINGS_VERSION` and adding a step to `migrate()` in `store.tsx`, because real data already exists on her devices.
- **Sync:** `src/lib/sync.ts` posts `{ password, visits }` to the sync link and gets the merged diary back. Merging is last-write-wins on `updatedAt`, and deletes are tombstones (`deleted: true`) that are never dropped. The sync link comes from `VITE_SHEET_URL` at build time (a GitHub repository variable) or from Settings on one device.
- **Apps Script:** `apps-script/Code.gs` is plain ES5-style Apps Script with no imports. Its pure part (`syncCore` and helpers) is tested by `src/lib/appsScript.test.ts`, which loads the file in a Node `vm`. Editing the file in the repo changes nothing live: someone has to paste it into the sheet's Apps Script editor and publish a **new version of the existing deployment** (not a new deployment, which changes the sync link). Say so whenever `Code.gs` changes. Keep the `@OnlyCurrentDoc` line so Google asks for access to that one sheet only.
- **Sheet columns** are matched by heading text (`COLUMNS` in `Code.gs`). Renaming a heading there breaks existing sheets unless `setup` / repair handles it.
- **Her history:** `data/emma-history.json` loads into a device's diary on its first visit (`src/lib/seed.ts`). After editing that file, bump `SEED_VERSION` so devices pick up the changes; shows she has edited are left alone.
- **Names:** `src/lib/canonical.ts` gives one spelling per show and venue. `data/show-catalogue.json` and `src/lib/catalogue.ts` fill in details for known London shows.
- **Stats** are pure functions in `src/lib/stats.ts`, `insights.ts`, `milestones.ts` and `recap.ts`, each with tests.
- **Venue map** (Stats → Map, `src/pages/stats/VenueMap.tsx`): venue coordinates live in `src/lib/places.ts` (approximate, from memory: fix any that are off). A venue added to `LONDON_VENUES` needs coordinates there too; a test checks it. Two styles: `IllustratedMap` (SVG, offline) and `StreetMap` (Leaflet with OpenStreetMap tiles, lazy-loaded, needs a connection; please keep OSM's attribution).
- **Posters:** `src/lib/poster.ts` draws a deterministic SVG per show from a hash of its normalised title, so nothing is stored or synced. `components/Poster.tsx` renders it; Settings can turn them off on tickets.
- **Calendar reminders:** `src/lib/calendar.ts` makes Google Calendar links (`action=TEMPLATE`, `ctz=Europe/London`) for Android, whose Google Calendar can't import files, and `.ics` files (with alarms) for Apple, Samsung and Outlook. `components/CalendarSheet.tsx` offers both. A Google link can't carry an alert, so the closing reminder is an event on the nudge day instead. There are no push notifications, because there's no server.

## Rules that are easy to get wrong

- **Ratings:** 1–10 in half points, plus `tenPlus`. A 10+ counts as **11** when sorting and averaging (`score()` in `src/lib/rating.ts`) but is always _shown_ as "10+", never 11.
- **Dates:** only the title and `year` are required. `date`, venue and rating are optional. Undated shows sort to the end of their year, and stats that need a day (months, calendar, streaks, weekdays) use dated shows only. Averages use rated shows only.
- **Categories:** Theatre, Comedy, Music, Dance, Opera, Other, and she can add her own. Musicals are Theatre with format "Musical"; there's no Musical category.
- **Routes** are hash-based (`/#/stats`), so any static host works.

## Style

- British English, written for Emma: plain words, warm, no jargon. "Show", "diary", "sync link".
- The name is **Emma’s Encore**, with a typographic apostrophe in the interface. Use `APP_NAME` and `TAGLINE` from `src/components/Logo.tsx` rather than typing them. Tagline: "See it. Save it. Score it."
- Design: proudly pink (hot pink `#E8457A`, raspberry `#B8235A`, plum `#2D1B2E`, gilt gold `#D4A73C` for 10+), Playfair Display for headings, Inter for text, Pacifico for the wordmark. Keep WCAG AA contrast (white text on raspberry, not on the lighter pink), 44px tap targets, and respect `prefers-reduced-motion`.
- Icons and artwork are generated from `src/lib/art.ts`. After changing them, run `node scripts/make-icons.mts`.
- Keep `README.md` and `docs/google-sheet-setup.md` up to date when features or the sheet change. Don't repeat the guide in the README.

## Things to check on her phone

Emma uses an **Android phone with Chrome**, so design and test for that first (the `android` Playwright project); iPhone should still work.

- Calendar: _Google Calendar_ should open the Calendar app (or calendar.google.com) with the show filled in, ready to save.
- Install: Settings shows _Install the app_ once Chrome offers it (`src/lib/install.ts` keeps Chrome's `beforeinstallprompt`).
- The street map's dark mode uses a CSS filter on the tiles; headless WebKit screenshots don't show it.
