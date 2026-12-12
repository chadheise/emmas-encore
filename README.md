# Emma’s Encore 🎭

_See it. Save it. Score it._

> **Emma:** your guide to looking after the app, and getting it changed with an AI assistant, is [docs/looking-after-the-app.md](docs/looking-after-the-app.md).
>
> **Handing over?** Follow [docs/handoff.md](docs/handoff.md) once, then delete it.

A pink, mobile-first diary for Emma's theatre life in London. She can log every play, musical, gig, comedy set, ballet and opera, rate it from 1 to 10 in half points (or **10+** for standing-ovation nights), and dig into her stats.

## Features

- **Diary:** her shows as ticket-stub cards grouped by month, with search (titles, venues, friends, notes, tags, cast) and filters.
- **Quick logging, one-handed:** big buttons throughout. The date defaults to **Tonight** (after midnight still counts as the night before), with _Last night_, _Pick date_ and _Just the year_ one tap away. Typing a known title **fills in the details automatically** (venue, category, format, running time, origin) from her own diary first, then a built-in list of London long-runners. A 10+ gets confetti.
- **Different kinds of show:** each show has a category and an optional **format** (Musical, Play, Panto, Stand-up, Gig, Ballet…, or her own), **origin** (new writing, revival, transfer, Broadway import, fringe, preview, press night) and her own **tags**. The form shows the fields that suit the category: cast and _understudy on_ for theatre, comedian, tour and _work in progress_ for comedy, artist, support and setlist for music, and a _screening_ switch (NT Live, cinema, stream) so recordings can be counted apart.
- **Optional details:** price paid, face value, **how she got the ticket** (rush, lottery, TodayTix, day seat, comp…), seat, who she went with, running time, notes, and optional **part-scores** (story, music, performances, staging) under the overall rating.
- **Plans:** a **Coming up** list for booked tickets (with upcoming spend) and a **Wishlist** with closing dates and a nudge two weeks before a show closes. _Booked it_ moves a wishlist show into Coming up.
- **Calendar reminders:** _Add to my calendar_ puts a booked show into Google Calendar (curtain-up time, venue and seat), or into any other calendar as a file with an alert three hours before. _Remind me before it closes_ adds a reminder two weeks before a wishlist show closes.
- **Tonight mode:** on the day the diary shows tonight's show; after curtain down, opening the app goes straight to a big "How was it?" screen, and rating it moves it into the diary.
- **Stats**, in six tabs (all filter by year, category, and live vs screenings):
  - _Overview:_ headline numbers, rating spread, shows per year and month, calendar heatmap, categories, show buddies, money, Hall of Fame, top rated and most re-watched.
  - _Patterns:_ how tough a critic she is (average, spread, year by year, harshest month), musicals vs plays, how rewatches changed, what she rates the show after a bad one, origins, tags, part-scores.
  - _Money:_ running totals, price vs rating (scatter, correlation and price bands), cost per hour and per 10+, ticket routes compared, the Hamilton-tickets comparison, money committed to booked shows.
  - _Over time:_ a yearly goal with a progress ring and projection, this year vs last year's pace, records (most in a week, longest streak, best month, longest gap, double bills) and every year's review.
  - _Venues:_ a map of every venue she's been to, sized by visits, with a gold ring for 10+ nights (an illustrated map of London with a Theatreland close-up that works offline, or a real street map from OpenStreetMap that needs a connection); then every venue with shows, average and spend, West End vs fringe, a venue league table with best-value venue, and West End bingo (and the National's three stages).
  - _Milestones:_ 100th show, first opera, 10/25/50 venues, West End bingo, a 10+ for a tenner, superfans and more, each saying which show unlocked it. New ones get a toast and confetti.
- **Posters:** each show gets its own generated playbill-style poster (with a drawing of its best-known symbol for over 100 well-known shows, and a mask, star, mic or similar for the rest), beside it in the diary, large on its show page, and as a wide banner behind the title when logging, editing or rating it (it redraws as you type the name). They can be turned off in Settings → Appearance.
- **On this day:** the diary shows what she saw on today's date in earlier years.
- **Year in review:** a scrolling, Wrapped-style recap for **every year**, including the current one (formats, goal and milestones included), listed at `#/review`. Each can be shared as a link or a 1080×1350 image.
- **Share a single show:** an "Emma's verdict" card (rating, part-scores, optional note) saved as an image from any show.
- **Importing past shows:** paste cells from a spreadsheet, or pick a CSV, TSV or JSON file, with a preview.
- **Settings:** appearance (light, dark or auto); her data (CSV export, JSON backup, import, _Fill in missing details_); and _Tidy up_ to rename or merge venues, people, shows, categories, formats and tags.
- **One spelling per show and venue:** "old vic", "Olivier" or "two strangers" are saved as _The Old Vic_, _National Theatre – Olivier_ and _Two Strangers (Carry a Cake Across New York)_, so the same show or venue is always grouped together. A name already in her diary is matched too, so typing it again loosely gives the same spelling. Other names are kept as typed, and **Settings → Tidy up** fixes any that slip through.
- **Google Sheet sync:** her diary lives in a Google Sheet she owns, with a column for every detail and a Settings tab for her name, categories and goals. She can edit in the app _or_ in the sheet, and every device catches up. A password keeps it private.
- **Installable app (PWA)** that works offline.

Ratings run from 1 to 10 in half points (7.5), plus **10+**. A 10+ counts as 11 when sorting and averaging, so it always beats a 10, but it's always _shown_ as "10+".

Categories are Theatre (which includes musicals), Comedy, Music, Dance, Opera and Other, and she can add her own. On import, words like "musical", "play", "stand-up", "gig" and "ballet" are matched to the right category.

## Importing a spreadsheet

Settings → **Import past shows**. The first row must be headings. The importer understands:

| Column                                | Accepted headings                                                   | Examples                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Show (required)                       | show, title, name, production                                       |                                                                                             |
| Year (required unless there's a date) | year, yr, season                                                    | `2024`                                                                                      |
| Date                                  | date, when                                                          | `14/03/2026`, `14.3.26`, `2026-03-14`, `14 Mar 2026`, `Sat 14th March 2026`, or just `2024` |
| Venue                                 | venue, theatre, location                                            |                                                                                             |
| Rating                                | rating, score, mark                                                 | `8`, `7.5`, `7½`, `7,5`, `8/10`, `10+`, `11`                                                |
| Category                              | category, type, genre                                               | `Musical` → Theatre, `Stand-up` → Comedy, `Gig` → Music                                     |
| Prices                                | paid / price / cost, retail / face value                            | `£45.50`                                                                                    |
| Others                                | seat, with / people, notes, time (matinee/evening), favourite (yes) |                                                                                             |

Only the show and a year are required. Undated shows keep their list order and sit at the end of their year; month, calendar, streak and weekday stats use dated shows only.

The importer also takes JSON: a backup from Settings, or a `{ "shows": [...] }` list using the field names above.

Re-importing is safe: anything with the same date (or year and position), show and venue is skipped.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + component tests (Vitest)
npm run e2e        # browser tests (Playwright), on Android, iPhone and desktop screens
npm run build      # production build in dist/
```

Without a Google Sheet the diary is stored in the browser (localStorage) on that device. Use **Settings → Backup (JSON)** to keep a copy, or connect a Google Sheet.

## Google Sheet sync

The diary lives in a Google Sheet that Emma owns, one row per show and a column for everything about it, plus a **Settings** tab for her name, categories and yearly goals. She can edit in the app or in the sheet. A small Apps Script attached to the sheet ([`apps-script/Code.gs`](apps-script/Code.gs)) merges the two whenever the app syncs, and a password keeps it private. There's no server or database to run, and it's free.

**Setup, everyday use, upkeep and troubleshooting: [docs/google-sheet-setup.md](docs/google-sheet-setup.md).**

The things most often needed later:

- **Change the password:** in the sheet, **Encore → Set sync password…**. Each device then asks for the new one.
- **Undo a mistake in the sheet:** **File → Version history**.
- **Update the script:** paste the new `Code.gs`, save, then **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. Never use _New deployment_ for an update: it makes a new sync link and the app stops syncing.
- **The sync link** is the `VITE_SHEET_URL` repository variable on GitHub.

## Deploying

`.github/workflows/deploy.yml` runs the unit and browser tests, then builds and publishes to **GitHub Pages** on every push to `main`, but only if the tests pass. The address is shown under the repository's **Settings → Pages** (`https://<github-username>.github.io/emmas-encore/`). Pages must be set to **Settings → Pages → Source: GitHub Actions**.

The build reads one repository variable, `VITE_SHEET_URL`, the sync link. Changing it takes effect after the next build (**Actions → Test & deploy → Run workflow**).

Any static host also works, with build command `npm run build` and output folder `dist`. The app uses hash routes (`/#/stats`), so no rewrite rules are needed. Set `BASE_PATH` if serving from a sub-folder.

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, lucide icons, Playfair Display, Inter and Pacifico fonts (bundled, so they work offline), vite-plugin-pwa, and a Google Apps Script for sync. Leaflet for the street map. Tested with Vitest, Testing Library and Playwright.

```
src/
  lib/          types, rating rules, stats and insights (pure functions), canonical names, import, store, Google Sheet sync
  components/   Layout, TicketCard, RatingPicker, Combobox, ChipInput, charts, Heatmap, LockScreen…
  pages/        Diary, VisitForm, RateShow, Plans, GroupDetail (show/venue/person), Stats, YearReview, ShowShare, Settings
apps-script/    Code.gs: the Google Sheet sync script (pasted into the sheet's Apps Script editor)
data/           show-catalogue.json (London long-runners for auto-fill and spelling)
docs/           looking-after-the-app.md (Emma's guide) and google-sheet-setup.md
e2e/            Playwright browser tests
```

Notes for working on the code, read by AI coding assistants too, are in [AGENTS.md](AGENTS.md). **Emma: start with [docs/looking-after-the-app.md](docs/looking-after-the-app.md).**
