# Emma's Encore: notes for working on the code

These notes are for any AI coding assistant (or person) changing this project. The file is called `AGENTS.md` because most AI tools look for it; `CLAUDE.md` just points here. Keep the notes tool-neutral.

A pink, mobile-first PWA where Emma logs and rates the shows she sees in London. One user, no server: the diary lives in the browser and syncs with a Google Sheet through an Apps Script web app. See [README.md](README.md) for features and [docs/google-sheet-setup.md](docs/google-sheet-setup.md) for the sheet.

## Who you're working for

**The person asking for changes is usually Emma, who owns the app and isn't a programmer.** She can't review code, so:

- **Talk to her in plain English.** Say what will change in the app, not how the code changes. No jargon, or explain it in a few words.
- **Ask before guessing** when a request could mean two different things to her (for example, which screen or which number).
- **Run the checks before saying it's done:** `npm run lint`, `npm run format`, `npm test` and `npm run typecheck`, plus `npm run e2e` when screens change. Add or update tests for what you changed. Only say it works if the checks passed; if something failed or you skipped it, say so.
- **Save the work to GitHub** the way your tool does it: a branch and pull request she merges, or a commit to `main` if she asks for that. Either way, the site only updates once the automatic checks pass, so a broken change never goes live. Tell her what to do next in one or two steps (for example, "Open the pull request link and press **Merge**, then wait about 5 minutes and reload the app").
- **Say so plainly when she must do something by hand,** with step-by-step instructions. In particular: any change to `apps-script/Code.gs` (see below), and anything in GitHub or Google settings.
- **Keep it simple.** No new services, servers, accounts, paid plans or big new libraries unless she asks and understands the trade-off. Free and boring wins.
- **Protect her data.** Never delete or rewrite shows in bulk, and never change how data is stored or synced without a migration (below) and a test. Her diary is in her Google Sheet; it has version history, so mention that if something goes wrong.
- **Keep the docs current:** [docs/looking-after-the-app.md](docs/looking-after-the-app.md) is her guide; update it when the way she does something changes.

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

CI (`.github/workflows/deploy.yml`) runs lint, the format check, the unit tests, the browser tests and the build on every PR and push, and deploys `main` to GitHub Pages only if they all pass. The live address is shown in the repository under **Settings → Pages**.

## How it fits together

- **State:** `src/lib/store.tsx` is the one React context. Visits and settings are kept in localStorage under the keys in `src/lib/storage.ts` (prefix `encore:`). Changing what is stored means bumping `SETTINGS_VERSION` and adding a step to `migrate()` in `src/lib/saved.ts`, because real data already exists on her devices.
- **Sync:** `src/lib/sync.ts` posts `{ password, visits, settings }` to the sync link and gets the merged diary and shared settings back (`src/lib/sheetSync.tsx` decides when). Shared settings merge one at a time: whatever this device changed since its last sync wins, otherwise the sheet's value does. Merging shows is last-write-wins on `updatedAt`, and deletes are tombstones (`deleted: true`) that are never dropped. The sync link comes from `VITE_SHEET_URL` at build time (a GitHub repository variable) or from Settings on one device.
- **The Google Sheet is the record.** Every field of a show has a column in the **Shows** tab, and her name, categories and yearly goals are in the **Settings** tab (`SHARED_KEYS` in `src/lib/types.ts`). Other settings (theme, posters, sync password) belong to one device. The hidden `_sync` tab is the script's snapshot; nobody edits it.
- **Apps Script:** `apps-script/Code.gs` is plain ES5-style Apps Script with no imports. Its pure part (`syncCore`, the `TYPES` table, the Settings helpers) is tested by `src/lib/appsScript.test.ts`, which loads the file in a Node `vm`. Editing the file in the repo changes nothing live: Emma has to paste it into the sheet's Apps Script editor and publish a **new version of the existing deployment** (not a new deployment, which changes the sync link). Whenever `Code.gs` changes, tell her, and give her the steps from "Updating the sync script" in [docs/looking-after-the-app.md](docs/looking-after-the-app.md). Keep the `@OnlyCurrentDoc` line so Google asks for access to that one sheet only. Prefer changes that don't need `Code.gs` touched.
- **Sheet columns** are matched by heading text and described once in `COLUMNS` in `Code.gs` (key, heading, type, optional). **Adding a field** to shows means: the field in `Visit` (`src/lib/types.ts`), the form, the importer's `EXTRA_FIELDS` if optional, and one line in `COLUMNS`. The sync adds the new column to existing sheets and fills it from the app the first time (it records the columns it has synced in `_sync`), so nothing is lost. **Renaming** a heading in `COLUMNS` breaks existing sheets, whose column keeps the old heading.
- **Names:** `src/lib/canonical.ts` gives one spelling per show and venue: first from the aliases, `LONDON_VENUES` and `data/show-catalogue.json`, then from the names already in her diary (`diaryNames`), so there's no list of her names to maintain. Settings → Tidy up renames or merges names across the diary. `src/lib/catalogue.ts` fills in details for known London shows. Her diary itself is never bundled into the app.
- **Stats** are pure functions in `src/lib/stats.ts`, `insights.ts`, `milestones.ts` and `recap.ts`, each with tests.
- **Venues** (Stats → Venues, `src/pages/stats/Venues.tsx`) holds every venue stat: the map, the venues table, West End vs fringe, the league table and bingo. Keep new venue stats there. The old `?tab=map` link still opens it.
- **Venue map** (`src/pages/stats/VenueMap.tsx`, top of Stats → Venues): venue coordinates live in `src/lib/places.ts` (approximate, from memory: fix any that are off). A venue added to `LONDON_VENUES` needs coordinates there too; a test checks it. Two styles: `IllustratedMap` (SVG, offline) and `StreetMap` (Leaflet with OpenStreetMap tiles, lazy-loaded, needs a connection; please keep OSM's attribution).
- **Posters:** `src/lib/poster.ts` draws a deterministic SVG per show from a hash of its normalised title, so nothing is stored or synced. `components/Poster.tsx` renders it; `posterBanner()` and `components/PosterHeader.tsx` make the wide version behind the title on the log, edit and rate pages, drawn from the title as it is typed (its gradient runs sideways so the text sits on the colour it contrasts with; a test checks AA contrast); Settings can turn them off on tickets. Well-known shows get their own small drawing from `src/lib/showArt.ts` (keyed by `normKey` of the title, with `ALIASES` for other spellings) in place of the category motif; each is flat shapes in a 100×100 box using only the poster's `fill`, `accent` and `bg`, so it takes the same palettes. Evoke the show (Phantom's half-mask, Wicked's hat), never copy its logo. A test checks every show in `data/show-catalogue.json` has one.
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
