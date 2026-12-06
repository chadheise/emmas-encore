# Emma’s Encore 🎭

*See it. Save it. Score it.*

A pink, mobile-first diary for Emma's theatre life in London. She can log every play, musical, gig, comedy set, ballet and opera, rate it from 1 to 10 in half points (or **10+** for standing-ovation nights), and dig into her stats.

## Features

- **Diary:** her shows as ticket-stub cards grouped by month, with search and filters (category, year, venue, show buddy, rating, favourites).
- **Quick logging:** show, venue, rating and category come first. Autocomplete covers shows she's seen, 100+ London venues, and the people she goes with. Picking a show she's seen before pre-fills its category and venue. A 10+ gets confetti.
- **Optional details:** price paid, retail/face value (with a "you saved" note), seat, who she went with, notes, matinee or evening, and a favourite heart.
- **Stats:**
  - Headline numbers: shows, average rating, 10+ count, spend, savings and venues.
  - Rating spread, shows per year and month, average rating per year, and a calendar heatmap.
  - Categories, a sortable venue table, best show buddy, and money (bargains, cost per rating point, spend by month).
  - A gold Hall of Fame, top rated shows, and most re-watched shows.
  - Everything filters by year and category. Each chart has a "view as table" option.
- **Detail pages:** one for each show, venue and person, listing every visit.
- **Year in review:** a scrolling, Wrapped-style recap of any year (the count, ratings, Hall of Fame, top of the bill, the category mix, her "second home" venue, partner in crime, the rhythm of the year, the box office, and an encore). It can be shared as a **link** or saved as a **1080×1350 image**. The link carries only the summary, packed into the URL, so no server is needed. She chooses whether to include friends' names and spending.
- **Importing past shows:** paste cells straight from Excel, Numbers or Google Sheets, or pick a CSV, TSV or JSON file. A preview shows what will be added, what's skipped as already in the diary, and which rows couldn't be read.
- **Settings:** light, dark or automatic theme; CSV export; JSON backup; rename or merge venues, people, shows and categories.
- **Installable app (PWA):** add it to the home screen and it works offline.
- **Google Sheet sync:** her diary lives in a Google Sheet she owns. She can edit shows in the app *or* in the sheet, and every device catches up. A password keeps it private.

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

The importer also takes JSON: a backup from Settings, or a list of shows (`{ "shows": [ { "title": …, "year": …, "rating": … } ] }`).

Re-importing is safe: anything with the same date (or year and position), show and venue is skipped.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + component tests (Vitest)
npm run build      # production build in dist/
```

Without any configuration the diary is stored in the browser (localStorage) on that device. Use **Settings → Backup** to keep a copy, or connect a Google Sheet.

## Google Sheet sync (about 10 minutes)

The diary lives in a Google Sheet, one row per show. A small Apps Script attached to the sheet ([`apps-script/Code.gs`](apps-script/Code.gs)) is the "backend": the app sends it the password and its shows, and gets back the merged diary. There's no server or database to run, and it's free.

### Setting up the Google Sheet

Do this signed in to **Emma's** Google account, so she owns her data. (Or make it in yours and share it with her as an editor.)

1. Create a new, empty Google Sheet and name it, e.g. *Emma's Encore*.
2. Choose **Extensions → Apps Script**. Delete what's in `Code.gs`, paste in the whole of [`apps-script/Code.gs`](apps-script/Code.gs), and press **Save**.
3. In the toolbar's function menu choose **setup**, then press **Run**. Google will ask for permission. Choose the account, then **Advanced → Go to … (unsafe) → Allow** (it says "unsafe" only because the script is your own and isn't published). This creates the **Shows** tab with headings, dropdowns and checkboxes, plus a hidden **_sync** tab.
4. Go back to the sheet and reload it. Choose **Encore → Set sync password…** and pick a password (at least 8 characters; a short phrase works well).
5. Back in Apps Script, choose **Deploy → New deployment**. Click the gear and pick **Web app**. Set **Execute as: Me** and **Who has access: Anyone**, then **Deploy**. Copy the **Web app URL** (it ends in `/exec`). This is the *sync link*.
6. Give the app the sync link in one of two ways:
   - **Built in (recommended):** in GitHub, open **Settings → Secrets and variables → Actions → Variables** and add a repository variable `VITE_SHEET_URL` with the sync link, then re-run the deploy. The app then opens on a password screen, so nobody without the password sees anything.
   - **Per device:** in the app, open **Settings → Google Sheet sync**, paste the link and the password.
7. Open the app and enter the password. Anything already on that device is merged into the sheet. Do this first on the device that has her full history.

"Anyone" access means anyone *with the link* can call the script, but it does nothing without the password. The sheet itself stays private to Emma's Google account.

**Updating the script later:** paste the new code, save, then **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The sync link stays the same.

**Changing the password:** **Encore → Set sync password…** in the sheet. Each device then asks for the new one.

### Editing in the sheet

The app and the sheet are both editors:

- **Edit any cell** in the Shows tab. Rating, category and time have dropdowns, and favourite is a checkbox. Ratings can be typed as `7.5`, `7½` or `10+`. Dates can be typed as `14/03/2026`.
- **Add a show** by filling in a new row (only *Show* is needed; give it a *Date* or *Year*). To log a second visit, copying an existing row is fine: it gets its own ID.
- **Delete a show** by deleting its row.
- **Encore → Sort by date** tidies the order. Syncs never re-sort the sheet, so new shows from the app are added at the bottom.
- Changes appear in the app the next time it syncs: when it's opened or brought back to the front, every 5 minutes while it's open, or with **Sync now**.

How it works: the hidden **_sync** tab is a snapshot of every show as of the last sync. On each sync the script compares the Shows tab with that snapshot. A row that differs was edited in the sheet, a row with no ID is new, and a show that's gone was deleted. Editing a row stamps its **Last changed** cell, so if the same show was changed in both places, the newer change wins. Deletes are remembered, so a device that was offline won't bring a deleted show back.

Things to know:

- Don't rename the column headings or delete the hidden **ID** column. You can reorder columns, and add your own columns (the script leaves them alone). If a heading goes missing, **Encore → Set up / repair sheet** puts it back.
- Clearing the whole Shows tab deletes everything from every device on their next sync. If that happens by mistake, use **File → Version history** in the sheet to go back.
- Don't edit the hidden **_sync** tab.

### Privacy

- The password protects the data: without it the script returns nothing. The app stores it on each device after the first unlock.
- With the sync link built in, the app shows only the password screen until it's unlocked. The app's code (not her data) is still public on GitHub Pages, as is this repository unless it's made private.
- Shared Year in Review links still work without the password, because they carry only the summary she chose to share.

## Deploying

`.github/workflows/deploy.yml` tests, builds and publishes to **GitHub Pages** on every push to `main`. To turn it on, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The build needs one optional repository variable, `VITE_SHEET_URL` (see above). Any static host also works: Netlify, Vercel or Cloudflare Pages, with build command `npm run build` and output folder `dist`. The app uses hash routes (`/#/stats`), so no rewrite rules are needed. Set `BASE_PATH` if serving from a sub-folder.

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, lucide icons, Playfair Display and Inter fonts (bundled, so they work offline), vite-plugin-pwa, and a Google Apps Script for sync. Tested with Vitest and Testing Library.

```
src/
  lib/          types, rating rules, stats (pure functions), CSV, store + Google Sheet sync
  components/   TicketCard, RatingPicker, Combobox, ChipInput, charts, Heatmap, Layout…
  pages/        Diary, VisitForm, GroupDetail (show/venue/person), Stats, Settings
apps-script/    Code.gs: the Google Sheet sync script (paste into the sheet's Apps Script editor)
```

The original build plan is in [PLAN.md](PLAN.md).
