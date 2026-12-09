import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X, Heart, Plus, Sparkles } from 'lucide-react'
import { useStore } from '../lib/store'
import { TicketCard } from '../components/TicketCard'
import { Chip, EmptyState } from '../components/ui'
import { StageBanner } from '../components/Stage'
import { monthKey, monthLabel, normKey, plural } from '../lib/format'
import { categoryColour } from '../lib/categories'
import { byPerson, byVenue, summary, years } from '../lib/stats'
import { formatAverage, isRated, ratingLabel, score } from '../lib/rating'
import { closingSoon, dueToRate, tonight } from '../lib/plans'
import { onThisDay } from '../lib/insights'
import { daysUntil } from '../lib/format'
import { Star, CalendarClock, Hourglass, History } from 'lucide-react'

const groupLabel = (key: string) => (key.endsWith('-xx') ? `${key.slice(0, 4)}, no exact date` : monthLabel(key))

export function Diary() {
  const { visits, plans, settings } = useStore()
  const [params, setParams] = useSearchParams()
  const [showMore, setShowMore] = useState(() => ['venue', 'person', 'rating', 'fav'].some((k) => params.has(k)))

  const q = params.get('q') ?? ''
  const cat = params.get('cat')
  const year = params.get('year')
  const venue = params.get('venue')
  const person = params.get('person')
  const unrated = params.get('rating') === 'none'
  const minRating = unrated ? 0 : Number(params.get('rating') ?? 0)
  const fav = params.get('fav') === '1'

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params)
    if (v == null || v === '') next.delete(k)
    else next.set(k, v)
    setParams(next, { replace: true })
  }

  const usedCategories = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of visits) m.set(v.category, (m.get(v.category) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c)
  }, [visits])
  const allYears = useMemo(() => years(visits), [visits])
  const venues = useMemo(() => byVenue(visits), [visits])
  const people = useMemo(() => byPerson(visits), [visits])

  const filtered = useMemo(() => {
    const nq = normKey(q)
    return visits.filter(
      (v) =>
        (!cat || v.category === cat) &&
        (!year || v.year === Number(year)) &&
        (!venue || normKey(v.venue) === venue) &&
        (!person || v.people.some((p) => normKey(p) === person)) &&
        (!minRating || (score(v) ?? 0) >= minRating) &&
        (!unrated || !isRated(v)) &&
        (!fav || v.favourite) &&
        (!nq ||
          normKey(
            [v.title, v.venue, v.notes, v.seat, ...v.people, v.format ?? '', ...(v.tags ?? []), v.cast ?? '', v.performer ?? '', v.tour ?? ''].join(
              ' ',
            ),
          ).includes(nq)),
    )
  }, [visits, q, cat, year, venue, person, minRating, unrated, fav])

  const groups = useMemo(() => {
    const g: { key: string; items: typeof filtered }[] = []
    for (const v of filtered) {
      const k = v.date ? monthKey(v.date) : `${v.year}-xx`
      if (g.at(-1)?.key === k) g.at(-1)!.items.push(v)
      else g.push({ key: k, items: [v] })
    }
    return g
  }, [filtered])

  const thisYear = new Date().getFullYear()
  const ytd = useMemo(() => summary(visits.filter((v) => v.year === thisYear)), [visits, thisYear])
  const anyFilter = !!(q || cat || year || venue || person || minRating || unrated || fav)

  const goal = settings.goals?.[thisYear]

  if (!visits.length && !plans.length)
    return (
      <EmptyState
        title="Curtain up!"
        action={
          <div className="flex flex-col items-center gap-3">
            <Link to="/add" className="btn-primary">
              <Plus className="h-5 w-5" /> Log your first show
            </Link>
            <Link to="/settings#data" className="text-sm font-semibold text-pink-600 underline-offset-4 hover:underline dark:text-pink-300">
              or import a spreadsheet
            </Link>
          </div>
        }
      >
        Every play, gig and stand-up set you see lives here. Rate it, remember who you went with, and watch the stats roll in.
      </EmptyState>
    )

  return (
    <div className="curtain-in">
      <StageBanner />
      <UpNext />

      {/* Year-to-date ribbon */}
      <Link
        to={ytd.count ? `/review/${thisYear}` : '/stats'}
        className="group mb-5 flex items-center justify-between gap-3 overflow-hidden rounded-3xl bg-gradient-to-br from-pink-500 via-pink-600 to-pink-800 p-4 text-white shadow-[0_14px_34px_-16px_rgba(184,35,90,0.9)] sm:p-5"
      >
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-pink-100 uppercase">{thisYear} so far</p>
          <p className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            {plural(ytd.count, 'show')}
            {goal ? <span className="font-sans text-sm font-semibold text-pink-100"> of {goal}</span> : null}
          </p>
          {goal ? (
            <div className="mt-1.5 h-1.5 w-32 rounded-full bg-white/25">
              <div className="h-full rounded-full bg-gold-300" style={{ width: `${Math.min(100, (ytd.count / goal) * 100)}%` }} />
            </div>
          ) : null}
          {ytd.count > 0 && <p className="mt-1 text-xs font-semibold text-pink-100 underline-offset-2 group-hover:underline">Year in review →</p>}
        </div>
        <div className="flex gap-4 text-right sm:gap-6">
          <div>
            <p className="font-display text-2xl font-bold">{formatAverage(ytd.avgScore)}</p>
            <p className="text-xs text-pink-100">avg rating</p>
          </div>
          <div>
            <p className="flex items-center justify-end gap-1 font-display text-2xl font-bold text-gold-300">
              <Sparkles className="h-4 w-4" aria-hidden />
              {ytd.tenPlusCount}
            </p>
            <p className="text-xs text-pink-100">10+ nights</p>
          </div>
          <div className="hidden sm:block">
            <p className="font-display text-2xl font-bold">{ytd.venueCount}</p>
            <p className="text-xs text-pink-100">venues</p>
          </div>
        </div>
      </Link>

      {/* Search & filters */}
      <div className="mb-2 flex gap-2">
        <label className="input flex flex-1 items-center gap-2 py-0!">
          <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">Search</span>
          <input
            type="search"
            value={q}
            onChange={(e) => set('q', e.target.value)}
            placeholder="Search shows, venues, friends, notes…"
            className="h-12 w-full bg-transparent outline-none placeholder:text-muted/70"
          />
        </label>
        <button
          type="button"
          onClick={() => setShowMore((s) => !s)}
          aria-expanded={showMore}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 transition-colors ${showMore ? 'bg-pink-500 text-white ring-pink-500' : 'bg-surface-2 ring-line'}`}
          aria-label="More filters"
        >
          <SlidersHorizontal className="h-5 w-5" />
        </button>
      </div>

      <div className="no-scrollbar -mx-4 mb-1 flex gap-2 overflow-x-auto px-4 py-2 sm:-mx-2 sm:px-2">
        <Chip active={!cat} onClick={() => set('cat', null)}>
          All
        </Chip>
        {usedCategories.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => set('cat', cat === c ? null : c)} color={categoryColour(c)}>
            {c}
          </Chip>
        ))}
        <Chip active={fav} onClick={() => set('fav', fav ? null : '1')}>
          <Heart className={`h-4 w-4 ${fav ? 'fill-white' : 'text-pink-500'}`} aria-hidden /> Favourites
        </Chip>
      </div>

      {showMore && (
        <div className="sheet-in mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <select aria-label="Year" className="input" value={year ?? ''} onChange={(e) => set('year', e.target.value)}>
            <option value="">Any year</option>
            {allYears.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select
            aria-label="Minimum rating"
            className="input"
            value={unrated ? 'none' : minRating || ''}
            onChange={(e) => set('rating', e.target.value)}
          >
            <option value="">Any rating</option>
            {[5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>
                {n} or higher
              </option>
            ))}
            <option value="11">Only 10+</option>
            <option value="none">Not rated yet</option>
          </select>
          <select aria-label="Venue" className="input" value={venue ?? ''} onChange={(e) => set('venue', e.target.value)}>
            <option value="">Any venue</option>
            {venues.map((v) => (
              <option key={v.key} value={v.key}>
                {v.name} ({v.count})
              </option>
            ))}
          </select>
          <select aria-label="Went with" className="input" value={person ?? ''} onChange={(e) => set('person', e.target.value)}>
            <option value="">With anyone</option>
            {people.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name} ({p.count})
              </option>
            ))}
          </select>
        </div>
      )}

      {anyFilter && (
        <div className="mb-4 flex items-center justify-between text-sm text-muted">
          <span>
            {plural(filtered.length, 'show')} found
            {filtered.length > 0 && !unrated && <> · avg {formatAverage(summary(filtered).avgScore)}</>}
          </span>
          <button
            className="inline-flex items-center gap-1 font-semibold text-pink-600 dark:text-pink-300"
            onClick={() => setParams({}, { replace: true })}
          >
            <X className="h-4 w-4" /> Clear
          </button>
        </div>
      )}

      {groups.length === 0 ? (
        <p className="py-16 text-center text-muted">No shows match. Try a different search?</p>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.key} aria-label={groupLabel(g.key)}>
              <h2 className="sticky top-14 z-10 -mx-4 mb-2 flex items-baseline justify-between bg-bg/85 px-4 py-2 backdrop-blur md:top-0 md:mx-0 md:rounded-xl md:px-2">
                <span className="font-display text-xl font-bold">
                  {g.key.endsWith('-xx') ? (
                    <>
                      {g.key.slice(0, 4)} <span className="font-sans text-sm font-normal text-muted">· no exact date</span>
                    </>
                  ) : (
                    monthLabel(g.key)
                  )}
                </span>
                <span className="text-sm text-muted">{plural(g.items.length, 'show')}</span>
              </h2>
              <div className="grid gap-3 lg:grid-cols-2">
                {g.items.map((v) => (
                  <TicketCard key={v.id} visit={v} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

/** Tonight's show, shows waiting for a rating, wishlist shows about to close, and "on this day". */
function UpNext() {
  const { visits, plans } = useStore()
  const due = dueToRate(plans)
  const now = tonight(plans)
  const closing = closingSoon(plans)
  const memories = onThisDay(visits)
  if (!due.length && !now.length && !closing.length && !memories.length) return null
  return (
    <div className="mb-5 space-y-3">
      {due.map((v) => (
        <Link
          key={v.id}
          to={`/rate/${v.id}`}
          className="flex min-h-16 items-center gap-3 rounded-3xl bg-surface p-4 ring-2 ring-pink-400 active:scale-[0.99]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pink-500 text-white">
            <Star className="h-6 w-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold tracking-wider text-pink-600 uppercase dark:text-pink-300">Curtain down</span>
            <span className="block truncate font-display text-lg font-bold">How was {v.title}?</span>
          </span>
          <span className="btn-primary shrink-0">Rate it</span>
        </Link>
      ))}
      {now.map((v) => (
        <Link
          key={v.id}
          to={`/visit/${v.id}`}
          className="flex items-center gap-3 rounded-3xl bg-gradient-to-r from-gold-300/40 to-surface p-4 ring-1 ring-gold-400/60"
        >
          <CalendarClock className="h-7 w-7 shrink-0 text-gold-600" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold tracking-wider text-gold-700 uppercase dark:text-gold-300">
              {v.time === 'matinee' ? 'This afternoon' : 'Tonight'}
            </span>
            <span className="block truncate font-display text-lg font-bold">{v.title}</span>
            <span className="block truncate text-sm text-muted">{[v.venue, v.seat].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="text-2xl" aria-hidden>
            🎭
          </span>
        </Link>
      ))}
      {closing.length > 0 && (
        <Link to="/plans?tab=wishlist" className="flex items-center gap-3 rounded-3xl bg-surface-2 p-4 ring-1 ring-line">
          <Hourglass className="h-6 w-6 shrink-0 text-pink-500" aria-hidden />
          <span className="min-w-0 flex-1 text-sm">
            <b>{closing[0].title}</b> closes in {plural(daysUntil(closing[0].closingDate!), 'day')}
            {closing.length > 1 && <span className="text-muted">, plus {plural(closing.length - 1, 'other wishlist show')}</span>}
          </span>
          <span className="text-sm font-semibold text-pink-600 dark:text-pink-300">Wishlist →</span>
        </Link>
      )}
      {memories.length > 0 && (
        <Link to={`/visit/${memories[0].id}`} className="flex items-center gap-3 rounded-3xl bg-surface-2 p-4 ring-1 ring-line">
          <History className="h-6 w-6 shrink-0 text-pink-500" aria-hidden />
          <span className="min-w-0 flex-1 text-sm">
            <span className="block text-xs font-semibold tracking-wider text-muted uppercase">On this day, {memories[0].year}</span>
            <b>{memories[0].title}</b>{' '}
            <span className="text-muted">
              {[memories[0].venue, ratingLabel(memories[0]) !== '–' ? `rated ${ratingLabel(memories[0])}` : null].filter(Boolean).join(' · ')}
            </span>
            {memories.length > 1 && <span className="text-muted"> · and {memories.length - 1} more</span>}
          </span>
        </Link>
      )}
    </div>
  )
}
