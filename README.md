# Emma’s Encore 🎭

*See it. Save it. Score it.*

A pink, mobile-first diary for Emma's theatre life in London. She can log every play, musical, gig, comedy set, ballet and opera, rate it from 1 to 10 in half points (or **10+** for standing-ovation nights), and dig into her stats.

## Features

- **Diary:** her shows as ticket-stub cards grouped by month, with search (titles, venues, friends, notes, tags, cast) and filters.
- **Quick logging, one-handed:** big buttons throughout. The date defaults to **Tonight** (after midnight still counts as the night before), with *Last night*, *Pick date* and *Just the year* one tap away. Typing a known title **fills in the details automatically** (venue, category, format, running time, origin) from her own diary first, then a built-in list of London long-runners. A 10+ gets confetti.
- **Different kinds of show:** each show has a category and an optional **format** (Musical, Play, Panto, Stand-up, Gig, Ballet…, or her own), **origin** (new writing, revival, transfer, Broadway import, fringe, preview, press night) and her own **tags**. The form shows the fields that suit the category: cast and *understudy on* for theatre, comedian, tour and *work in progress* for comedy, artist, support and setlist for music, and a *screening* switch (NT Live, cinema, stream) so recordings can be counted apart.
- **Optional details:** price paid, face value, **how she got the ticket** (rush, lottery, TodayTix, day seat, comp…), seat, who she went with, running time, notes, and optional **part-scores** (story, music, performances, staging) under the overall rating.
- **Plans:** a **Coming up** list for booked tickets (with upcoming spend) and a **Wishlist** with closing dates and a nudge two weeks before a show closes. *Booked it* moves a wishlist show into Coming up.
- **Tonight mode:** on the day the diary shows tonight's show; after curtain down, opening the app goes straight to a big "How was it?" screen, and rating it moves it into the diary.
- **Stats**, in five tabs (all filter by year, category, and live vs screenings):
  - *Overview:* headline numbers, rating spread, shows per year and month, calendar heatmap, categories, venues, show buddies, money, Hall of Fame, top rated and most re-watched.
  - *Patterns:* how tough a critic she is (average, spread, year by year, harshest month), musicals vs plays, West End vs fringe, a venue league table with best-value venue, West End bingo (and the National's three stages), how rewatches changed, what she rates the show after a bad one, origins, tags, part-scores.
  - *Money:* running totals, price vs rating (scatter, correlation and price bands), cost per hour and per 10+, ticket routes compared, the Hamilton-tickets comparison, money committed to booked shows.
  - *Over time:* a yearly goal with a progress ring and projection, this year vs last year's pace, records (most in a week, longest streak, best month, longest gap, double bills) and every year's review.
  - *Milestones:* 100th show, first opera, 10/25/50 venues, West End bingo, a 10+ for a tenner, superfans and more, each saying which show unlocked it. New ones get a toast and confetti.
- **On this day:** the diary shows what she saw on today's date in earlier years.
- **Year in review:** a scrolling, Wrapped-style recap for **every year**, including the current one (formats, goal and milestones included), listed at `#/review`. Each can be shared as a link or a 1080×1350 image.
- **Share a single show:** an "Emma's verdict" card (rating, part-scores, optional note) saved as an image from any show.
- **Importing past shows:** paste cells from a spreadsheet, or pick a CSV, TSV or JSON file, with a preview.
- **Settings:** appearance (light, dark or auto); her data (CSV export, JSON backup, import, *Fill in missing details*); and *Tidy up* to rename or merge venues, people, shows, categories, formats and tags.
- **One spelling per show and venue:** "old vic", "Olivier" or "two strangers" are saved as *The Old Vic*, *National Theatre – Olivier* and *Two Strangers (Carry a Cake Across New York)*, so the same show or venue is always grouped together. Unknown names are kept as typed.
- **Google Sheet sync:** her diary lives in a Google Sheet she owns. She can edit shows in the app *or* in the sheet, and every device catches up. A password keeps it private.
- **Installable app (PWA)** that works offline.

Ratings run from 1 to 10 in half points (7.5), plus **10+**. A 10+ counts as 11 when sorting and averaging, so it always beats a 10, but it's always *shown* as "10+".

Categories are Theatre (which includes musicals), Comedy, Music, Dance, Opera and Other, and she can add her own. On import, words like "musical", "play", "stand-up", "gig" and "ballet" are matched to the right category.

## Importing a spreadsheet

Settings → **Import past shows**. The first row must be headings. The importer understands:

| Column | Accepted headings | Examples |
|---|---|---|
| Show (required) | show, title, name, production | |
| Year (required unless there's a date) | year, yr, season | `2024` |
| Date | date, when | `14/03/2026`, `14.3.26`, `2026-03-14`, `14 Mar 2026`, `Sat 14th March 2026`, or just `2024` |
| Venue | venue, theatre, location | |
| Rating | rating, score, mark | `8`, `7.5`, `7½`, `7,5`, `8/10`, `10+`, `11` |
| Category | category, type, genre | `Musical` → Theatre, `Stand-up` → Comedy, `Gig` → Music |
| Prices | paid / price / cost, retail / face value | `£45.50` |
| Others | seat, with / people, notes, time (matinee/evening), favourite (yes) | |

Only the show and a year are required. Undated shows keep their list order and sit at the end of their year; month, calendar, streak and weekday stats use dated shows only.

Her history file also carries backfilled details: a format for 157 of 158 shows, an origin for 125, approximate running times for 108, tags, the cast she named, part-scores where her notes scored part of a show ("9 for some songs" is music 9), and ticket routes only where the price makes them near-certain (£0 is comp, £10 at the National is Friday Rush, a £10 Hamilton is the lottery). These are best guesses she can change; devices that already loaded the history pick them up without overwriting anything she has edited.

On a device's first visit, the app loads Emma's history from `data/emma-history.json` automatically (once only, so clearing the diary doesn't bring it back). The importer also takes JSON (a backup, or a `shows` list like [`data/emma-history.json`](data/emma-history.json), which holds Emma's 2023–2026 ratings and ticket prices).

Re-importing is safe: anything with the same date (or year and position), show and venue is skipped.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + component tests (Vitest)
npm run build      # production build in dist/
```

Without a Google Sheet the diary is stored in the browser (localStorage) on that device. Use **Settings → Backup (JSON)** to keep a copy, or connect a Google Sheet.

## Google Sheet sync (about 10 minutes)

The diary lives in a Google Sheet, one row per show. A small Apps Script attached to the sheet ([`apps-script/Code.gs`](apps-script/Code.gs)) is the "backend": the app sends it the password and its shows, and gets back the merged diary. There's no server or database to run, and it's free.

### Setting up the Google Sheet

**Full step-by-step guide, with everyday use and troubleshooting: [docs/google-sheet-setup.md](docs/google-sheet-setup.md).** The short version:

Do this signed in to **Emma's** Google account, so she owns her data. (Or make it in yours and share it with her as an editor.)

1. Create a new, empty Google Sheet and name it, e.g. *Emma's Encore*.
2. Choose **Extensions → Apps Script**. Delete what's in `Code.gs`, paste in the whole of [`apps-script/Code.gs`](apps-script/Code.gs), and press **Save**.
3. In the toolbar's function menu choose **setup**, then press **Run**. Google will ask for permission. Choose the account, then **Advanced → Go to … (unsafe) → Allow** (it says "unsafe" only because the script is your own and isn't published). This creates the **Shows** tab with headings, dropdowns and checkboxes, plus a hidden **_sync** tab.
4. Go back to the sheet and reload it. Choose **Encore → Set sync password…** and pick a password (at least 8 characters; a short phrase works well).
5. Back in Apps Script, choose **Deploy → New deployment**. Click the gear and pick **Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then **Deploy**. Copy the **Web app URL** (it ends in `/exec`). This is the *sync link*.
6. Give the app the sync link in one of two ways:
   - **Built in (recommended):** in GitHub, open **Settings → Secrets and variables → Actions → Variables** and add a repository variable `VITE_SHEET_URL` with the sync link, then re-run the deploy. The app then opens on a password screen, so nobody without the password sees anything.
   - **Per device:** in the app, open **Settings → Google Sheet sync**, paste the link and the password.
7. Open the app and enter the password. Anything already on that device (including her history, which the app loads on first visit) is merged into the sheet.

"Anyone" access means anyone *with the link* can call the script, but it does nothing without the password. The sheet itself stays private to Emma's Google account.

**Updating the script later:** paste the new code, save, then **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The sync link stays the same.

**Changing the password:** **Encore → Set sync password…** in the sheet. Each device then asks for the new one.

### Editing in the sheet

The app and the sheet are both editors:

- **Edit any cell** in the Shows tab. Status, rating, category, format, ticket and time have dropdowns, and favourite is a checkbox. *Status* is Seen, Coming up or Wishlist, so plans are in the sheet too. *With* and *Tags* are comma-separated. Ratings can be typed as `7.5`, `7½` or `10+`. Dates can be typed as `14/03/2026`.
- **Add a show** by filling in a new row (only *Show* is needed; give it a *Date* or *Year*; a blank status means Seen). To log a second visit, copying an existing row is fine: it gets its own ID.
- **Delete a show** by deleting its row.
- **Encore → Sort by date** tidies the order. Syncs never re-sort the sheet, so new shows from the app are added at the bottom.
- Changes appear in the app the next time it syncs: when it's opened or brought back to the front, every 5 minutes while it's open, or with **Sync now**.

How it works: the hidden **_sync** tab is a snapshot of every show as of the last sync. On each sync the script compares the Shows tab with that snapshot. A row that differs was edited in the sheet, a row with no ID is new, and a show that's gone was deleted. Editing a row stamps its **Last changed** cell, so if the same show was changed in both places, the newer change wins. Deletes are remembered, so a device that was offline won't bring a deleted show back.

Things to know:

- Details without a column (part-scores, cast, origin, running time, setlist…) are edited in the app; editing a row in the sheet keeps them.
- Don't rename the column headings or delete the hidden **ID** column. You can reorder columns, and add your own columns (the script leaves them alone). If a heading goes missing, **Encore → Set up / repair sheet** puts it back.
- Clearing the whole Shows tab deletes everything from every device on their next sync. If that happens by mistake, use **File → Version history** in the sheet to go back.
- Don't edit the hidden **_sync** tab.

### Privacy

- The password protects the data: without it the script returns nothing. The app stores it on each device after the first unlock.
- With the sync link built in, the app shows only the password screen until it's unlocked. The app's code is still public on GitHub Pages, as is this repository unless it's made private. That includes `data/emma-history.json`, which is built into the app so a new device starts with her history.
- Shared Year in Review links still work without the password, because they carry only the summary she chose to share.

## Deploying

`.github/workflows/deploy.yml` tests, builds and publishes to **GitHub Pages** on every push to `main`. To turn it on, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The build needs one optional repository variable, `VITE_SHEET_URL` (see above). Any static host also works: Netlify, Vercel or Cloudflare Pages, with build command `npm run build` and output folder `dist`. The app uses hash routes (`/#/stats`), so no rewrite rules are needed. Set `BASE_PATH` if serving from a sub-folder.

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, lucide icons, Playfair Display and Inter fonts (bundled, so they work offline), vite-plugin-pwa, and a Google Apps Script for sync. Tested with Vitest and Testing Library.

```
src/
  lib/          types, rating rules, stats and insights (pure functions), canonical names, CSV, store + Google Sheet sync
  components/   TicketCard, RatingPicker, Combobox, ChipInput, charts, Heatmap, Layout…
  pages/        Diary, VisitForm, GroupDetail (show/venue/person), Stats, Settings
apps-script/    Code.gs: the Google Sheet sync script (paste into the sheet's Apps Script editor)
```

The original build plan is in [PLAN.md](PLAN.md).
