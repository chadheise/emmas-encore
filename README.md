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
- **Settings:** theme; CSV export and JSON backup; *Fill in missing details* across the whole diary; rename or merge venues, people, shows, categories, formats and tags.
- **Installable app (PWA)** that works offline.
- **Sync between devices** is a single on/off switch. After a one-time setup and sign-in (the email is remembered), she just switches it on or off.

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

Without any configuration the diary is stored in the browser (localStorage) on that device. Use **Settings → Backup** to keep a copy, or turn on cloud sync.

## Cloud sync (recommended, about 5 minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/migrations/0001_visits.sql`](supabase/migrations/0001_visits.sql).
3. In **Authentication → URL Configuration**, set the *Site URL* (and add it to *Redirect URLs*) to wherever the app is hosted, e.g. `https://<user>.github.io/emmas-encore/`.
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
