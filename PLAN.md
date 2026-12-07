# Scores on the Doors: Build Plan

> Historical plan. Cloud sync (Supabase) was later removed: the app now keeps the diary on the device, with JSON backup and import.

A mobile-first web app for Emma to log every show she sees in London (theatre, comedy, music and more), rate it, and look back at her stats.

---

## 1. Goals

- **Fast logging on a phone.** Emma goes to several shows a week, so adding one should take about 20 seconds in the foyer or on the Tube home.
- **Her data is safe and on every device.** Nothing gets lost if she changes phone or clears her browser.
- **Fun to look back on.** A good-looking history and a stats page she'll want to show her friends.
- **Pink.** Proudly pink, with colours that go with it, and still easy to read.

---

## 2. What gets tracked

### Required fields
| Field | Type | Notes |
|---|---|---|
| Show title | text | Autocompletes from shows she's logged before |
| Year | number | Required. An exact date is optional (see §14) |
| Category | enum | `Theatre`, `Comedy`, `Music`, `Dance`, `Opera`, `Other` (she can add more) |

*Since v1.2, date, venue and rating are optional (see §14).*

### Optional fields
| Field | Type | Notes |
|---|---|---|
| Date | date | Defaults to today; switch to "Just the year" |
| Venue | text | Autocompletes from a starter list of London venues plus any she's added |
| Rating | 1–10 in halves, or **10+** | Big tap-friendly scale; 10+ gets its own "standing ovation" style |
| Ticket price paid | £ amount | |
| Ticket retail (face) value | £ amount | Lets the app show how much she saved, e.g. on rush or lottery tickets |
| Seat location | text | e.g. "Stalls K14" or "Dress Circle B3" |
| Attended with | list of people | Chip input that autocompletes from people she's been with before |
| Notes | long text | |

### Extras worth adding cheaply
- **Time** (matinee or evening) and **Favourite** (a star toggle).
- **Production / cast notes**, e.g. "understudy on as Elphaba". This can just go in Notes for v1.

### How ratings are stored
`rating` is a number from 1 to 10 plus a boolean `ten_plus`. When sorting and averaging, **10+ counts as 11**, so it always ranks above a plain 10. The interface always shows it as "10+", never as 11.

---

## 3. Tech stack (recommended)

| Layer | Choice | Why |
|---|---|---|
| Frontend | **React + TypeScript + Vite** | Fast and modern, with a big ecosystem |
| Styling | **Tailwind CSS** with a custom pink theme | Makes a consistent design system quick to build |
| UI parts | **Radix UI** primitives (dialogs, sheets, selects) | Accessible and easy to style |
| Charts | **Recharts** | Responsive and themeable |
| Backend / data | **Supabase** (Postgres, Auth, row-level security) | Free tier, real database, syncs across devices |
| Login | Supabase **magic link** (email, no password) | One tap from her inbox, nothing to remember |
| Offline | **PWA** (installable, works offline) + local cache, queued writes | Theatres are often signal black holes |
| Hosting | **Vercel** or **Netlify** (free), auto-deploy from `main` | |
| Tests | Vitest + React Testing Library; Playwright for key flows | |

**Fallback / v0 option:** keep the data in the browser only (IndexedDB) with JSON/CSV export and import. That's zero-backend and still useful, but there's a real risk of losing data. I'd only use it as a stepping stone.

---

## 4. Data model (Supabase / Postgres)

```sql
venues   (id, user_id, name, area, created_at)
people   (id, user_id, name, created_at)
shows    (id, user_id, title, category, created_at)   -- a production; can be seen many times
visits   (id, user_id, show_id, venue_id, date, time_of_day,
          rating smallint check (rating between 1 and 10),
          ten_plus boolean default false,
          price_paid numeric(8,2), price_retail numeric(8,2),
          seat text, notes text, favourite boolean default false,
          created_at, updated_at)
visit_people (visit_id, person_id)
```
- Splitting `shows` from `visits` means repeat viewings get counted properly (for example, "seen *Hamilton* 4 times, avg 9.5").
- Row-level security: every table is filtered by `user_id = auth.uid()`.
- The app ships a seed list of London venues (National Theatre, Old Vic, Donmar Warehouse, Royal Albert Hall, Soho Theatre, The Bridge, Almeida, Young Vic, the West End houses, O2, Hammersmith Apollo, Wigmore Hall, and so on). The seeds are suggestions only and get saved to `venues` the first time she uses one.

---

## 5. Screens

Navigation is a bottom tab bar on mobile and a sidebar on desktop: **Diary · Add · Stats · Settings**

### 5.1 Diary (home)
- A reverse-chronological list of **ticket-stub cards**: show title in the display font, venue, date, category icon, and a rating badge.
- Sticky month headers, e.g. "December 2026 · 11 shows".
- Search, plus filter chips for category, year, venue, rating and person.
- Swipe a card to edit or delete (with an undo toast).
- Empty state: an illustrated curtain with "Curtain up! Log your first show".

### 5.2 Add / Edit visit (bottom sheet on mobile)
- Order is tuned for speed: **Title → Venue → Rating → Category** (pre-filled once the title is known) → Date (defaults to today) → *"More details"* expander with price, retail value, seat, people and notes.
- **Rating picker:** a row of 1–10 pills, with a separate sparkly gold **10+** button. Tapping it gives a little confetti burst.
- Remembers the last venue and category to cut down on typing.
- Validation: the four required fields, and prices must be ≥ 0.

### 5.3 Show detail
- Every visit to that show, its average rating, total spent, and who she went with.

### 5.4 Stats
Filter the whole page by **year** (All / 2026 / 2025 …) and **category**.
1. **Headline tiles:** shows this year, average rating, number of 10+s, total spent, total saved (retail − paid), number of venues.
2. **Rating distribution:** bar chart for 1 to 10+, with the 10+ bar in gold.
3. **By year:** shows per year and average rating per year.
4. **By month:** shows per month in the selected year, plus a calendar heatmap ("theatre streaks").
5. **By venue:** table of visits, average rating and spend, sortable. Top venue gets a badge.
6. **By category:** donut chart of the theatre / comedy / music split, with average rating per category.
7. **People:** who she goes with most, and the average rating when with each person ("best show buddy").
8. **Money:** spend over time, average price per category, biggest bargain (largest retail − paid gap), and cost per rating point.
9. **Hall of Fame:** every 10+, plus the most re-watched shows.

### 5.5 Settings
- Manage categories, venues and people (rename or merge duplicates).
- **Export to CSV/JSON and import**, so her data is portable and she has a backup.
- Toggle between light, dark and system theme.

---

## 6. Visual design

**Feel:** a West End playbill crossed with a modern app. Bold pink, cream paper, a touch of gold.

| Role | Colour | Hex |
|---|---|---|
| Primary | Hot pink | `#E8457A` |
| Primary dark (text on light backgrounds, focus rings) | Raspberry | `#B8235A` |
| Soft background | Blush | `#FFF1F5` |
| Surface / cards | Cream | `#FFFBF7` |
| Ink / dark mode base | Deep plum | `#2D1B2E` |
| Accent (10+, highlights) | Gilt gold | `#D4A73C` |
| Secondary accent | Dusty rose | `#F5B8C9` |
| Supporting | Lavender | `#B9A5E6` |

- **Category colours:** Theatre = pink, Musical = raspberry, Comedy = gold, Music = lavender, Dance = coral `#FF8A7A`, Opera = plum. Every pair gets checked for contrast and colour-blind distinguishability.
- **Type:** *Playfair Display* (playbill-style serif) for headings and show titles, *Inter* for body text and numbers.
- **Signature details:**
  - Cards cut like ticket stubs, with perforated edges and notches.
  - 10+ ratings get a gold foil gradient badge with a subtle shimmer.
  - An "Add" button styled as a spotlight in the centre of the tab bar.
  - Light micro-animations (a curtain-reveal page transition, confetti on 10+) that respect `prefers-reduced-motion`.
- **Dark mode:** plum background with pink and gold accents, made for checking her diary in a dark auditorium.
- **Accessibility:** WCAG AA contrast (white text sits on raspberry, not on the lighter pink), 44px minimum tap targets, full keyboard support, and labelled charts with table fallbacks.

---

## 7. Project structure

```
src/
  app/            routes: Diary, AddEdit, ShowDetail, Stats, Settings
  components/     TicketCard, RatingPicker, ChipInput, StatTile, charts/
  lib/            supabase client, data hooks, stats calculations, csv export
  theme/          tailwind tokens, fonts
  data/           seed London venues
supabase/
  migrations/     schema + RLS policies
```
All stats calculations live in pure functions in `lib/stats.ts`, so they're easy to unit-test, including the 10+ = 11 rule.

---

## 8. Milestones

| # | Milestone | Deliverable |
|---|---|---|
| 1 | **Foundations** | Vite + React + TS + Tailwind theme, fonts, layout shell, bottom nav, PWA manifest and icons |
| 2 | **Data layer** | Supabase project, schema + RLS migrations, magic-link login, typed data hooks, offline cache |
| 3 | **Log a show** | Add/Edit sheet, rating picker incl. 10+, autocomplete for venues, people and shows |
| 4 | **Diary** | Ticket-stub list, month grouping, search and filters, edit/delete with undo, show detail page |
| 5 | **Stats** | All stats sections from §5.4 with year and category filters |
| 6 | **Polish** | Dark mode, animations, empty states, CSV/JSON export and import, accessibility pass |
| 7 | **Ship** | Deploy to Vercel, custom domain (optional), install-to-home-screen guide for Emma, seed with her existing history (CSV import) |

Each milestone ends with a working, deployed build. Emma can start logging after milestone 4.

---

## 9. Testing

- Unit tests for the stats functions: averages, the 10+ ordering, savings, and year bucketing.
- Component tests for the rating picker and the add form's validation.
- Playwright end-to-end test: log in, add a show, see it in the Diary, see the Stats update. Run on mobile (iPhone) and desktop viewports.
- Manual check on Emma's actual phone, including offline add followed by sync.

---

## 10. Open questions for Emma

1. **Past history:** does she have an existing spreadsheet or notes to import? If so, the CSV importer moves up the list.
2. **Sharing:** does she want a read-only public page ("Emma's 2026 in theatre") or a year-end "Wrapped" summary image to share? Both are nice v2 ideas.
3. **Categories:** is the starter list right? Should Musical be its own category or sit under Theatre?
4. **Rating granularity:** whole numbers only, or half points (7.5)?
5. **Just Emma, or friends too?** The data model already supports several users if friends want their own diaries.

---

## 11. Future ideas (v2+)

- A "Wrapped"-style year-in-review story with shareable images.
- Wishlist and upcoming bookings with reminders.
- Show posters and artwork, pulled in or uploaded.
- Map of the venues she's visited.
- Streaks and achievements, e.g. "10 venues", "5 shows in a week", "Seen every NT stage".

---

## 12. Build status (v1 complete)

Every milestone in §8 has been built. Where the build differs from the plan:

- **Data model:** each visit stores its show title, venue and people directly, so there are no separate tables. Shows, venues and people are grouped by a normalised name (case, punctuation and a leading "The" are ignored). This keeps editing, importing and sync simple, and *Settings → Tidy up* can rename or merge them.
- **Storage (update):** Supabase has since been replaced by a Google Sheet with an Apps Script web app and a shared password; see the README's "Google Sheet sync".
- **Storage (original):** the app works on its own device by default (localStorage plus export and import). Supabase cloud sync is optional and turns on when a project URL and key are provided. It stores one JSON row per visit and merges devices by `updated_at`, with tombstones so deletions sync too.
- **Diary interactions:** tapping a ticket opens it for editing, and Delete there has an Undo toast. Swipe gestures were dropped as less discoverable.
- **UI library:** custom accessible components built on Tailwind; Radix wasn't needed.
- **Tests:** Vitest covers the stats, CSV, sync merge, rating picker, and a full add-a-show flow. Screens were also checked in a real browser at iPhone and desktop sizes in light and dark mode. There's no committed Playwright suite yet.

## 13. Answers from Emma → v1.1

| Question | Answer | What changed |
|---|---|---|
| Past history to import? | Yes | Paste straight from a spreadsheet (tab, semicolon or comma separated) or pick a file. A preview shows what will be added, the duplicates skipped and the rows that couldn't be read. Many more date and rating formats are understood. |
| Musical: own category or under Theatre? | Theatre | "Musical" is gone from the defaults. A one-off migration moves any existing Musical entries to Theatre. On import, "musical", "play", "panto" and similar are filed under Theatre. |
| Half-point ratings? | Yes | Ratings go from 1 to 10 in 0.5 steps, using a "+½" button next to 10+. The badges, stats and import all handle halves. The rating chart groups 7.5 with 7 and notes it. |
| Shareable year in review? | Yes | `/#/review/<year>` gives a Wrapped-style recap with Share link and Save image. Links are `/#/recap/<data>`: a compressed summary in the URL, readable without an account. |

## 14. Her history and optional dates → v1.2

- `data/emma-history.json` holds her 2023–2026 lists: 158 shows with rating, ticket price, category and venue where the list gave one. Entries worth a second look carry a `check` note. It imports via Settings → Import past shows.
- Only the show and a **year** are required. Exact date, venue and rating are optional (21 of her listed shows have no rating yet).
- Undated shows keep their list order and sort to the end of their year. The Diary groups them under "2026 · no exact date".
- Month charts, the calendar, streaks, busiest week and favourite night use dated shows only, and they hide when no shows have dates. Averages use rated shows only.

## 15. Rebrand → Emma's Encore

- Name **Emma's Encore**, tagline **"See it. Save it. Score it."**, set in a brush script (Pacifico) for the wordmark.
- New icon: comedy and tragedy masks under a spotlight on plum, with a gold star (`src/lib/art.ts`; regenerate `public/` icons with `node scripts/make-icons.mts`).
- The Diary opens on a stage: velvet curtains, gold valance, spotlights, the masks and a London skyline (Parliament, Big Ben, the Eye, the Shard, Tower Bridge, St Paul's, the Gherkin). The skyline also sits under the year-in-review cover and the share image.
