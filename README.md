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
- **Optional cloud sync:** Supabase with an email magic-link sign-in. Changes merge between devices, and a show deleted on one device is deleted on the others.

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

On a device's first visit, the app loads Emma's history from `data/emma-history.json` automatically (once only, so clearing the diary doesn't bring it back). The importer also takes JSON (a backup, or a `shows` list like [`data/emma-history.json`](data/emma-history.json), which holds Emma's 2023–2026 ratings and ticket prices).

Re-importing is safe: anything with the same date (or year and position), show and venue is skipped.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + component tests (Vitest)
npm run build      # production build in dist/
```

Without any configuration the diary is stored in the browser (localStorage) on that device. Use **Settings → Backup** to keep a copy, or turn on cloud sync.

## Cloud sync (recommended, about 5 minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/migrations/0001_visits.sql`](supabase/migrations/0001_visits.sql).
3. In **Authentication → URL Configuration**, set the *Site URL* (and add it to *Redirect URLs*) to wherever the app is hosted, e.g. `https://<user>.github.io/scores-on-the-doors/`.
4. Give the app the project URL and **anon public** key (from **Project Settings → API**) in one of two ways:
   - **Build-time:** copy `.env.example` to `.env.local` and fill it in. For the GitHub Pages deploy, add them as repository **variables** named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - **Run-time:** open **Settings → Cloud sync → Set up cloud sync** in the app and paste them in.
5. In the app, enter your email, tap the magic link, and you're syncing. Anything already on the device is merged into the account.

The anon key is designed to be public; row-level security means each person can only ever read and write their own rows.

## Deploying

`.github/workflows/deploy.yml` tests, builds and publishes to **GitHub Pages** on every push to `main`. To turn it on, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Any static host also works: Netlify, Vercel or Cloudflare Pages, with build command `npm run build` and output folder `dist`. The app uses hash routes (`/#/stats`), so no rewrite rules are needed. Set `BASE_PATH` if serving from a sub-folder.

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, lucide icons, Playfair Display and Inter fonts (bundled, so they work offline), vite-plugin-pwa, and Supabase (loaded only when sync is on). Tested with Vitest and Testing Library.

```
src/
  lib/          types, rating rules, stats (pure functions), CSV, store + sync
  components/   TicketCard, RatingPicker, Combobox, ChipInput, charts, Heatmap, Layout…
  pages/        Diary, VisitForm, GroupDetail (show/venue/person), Stats, Settings
supabase/       SQL migration
```

The original build plan is in [PLAN.md](PLAN.md).
