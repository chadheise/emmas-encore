import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Ticket,
  Star,
  Sparkles,
  Wallet,
  PiggyBank,
  MapPin,
  CalendarDays,
  BarChart3,
  PieChart,
  Users,
  Trophy,
  Repeat,
  Flame,
  CalendarHeart,
  User,
  Crown,
  Gem,
  Receipt,
} from 'lucide-react'
import { useStore } from '../lib/store'
import {
  busiestWeek,
  byCategory,
  byMonth,
  byPerson,
  byShow,
  byVenue,
  byYear,
  dayCounts,
  favouriteWeekday,
  filterVisits,
  hallOfFame,
  longestWeekStreak,
  moneyStats,
  ratingDistribution,
  soloCount,
  summary,
  years,
  type StatsFilter,
} from '../lib/stats'
import { formatAverage, ratingLabel } from '../lib/rating'
import { whenLabel } from '../lib/when'
import { formatDate, money, plural } from '../lib/format'
import { categoryColour } from '../lib/categories'
import { Card, CardTitle, EmptyState, PageHeader, StatTile } from '../components/ui'
import { AvgLine, BarList, SimpleBars } from '../components/charts'
import { Heatmap } from '../components/Heatmap'
import { RatingBadge } from '../components/RatingBadge'
import { CategoryDot } from '../components/CategoryPill'
import { Fact, MoneyFact, RankList, RatingAvg } from './stats/shared'
import { Patterns } from './stats/Patterns'
import { Money } from './stats/Money'
import { OverTime } from './stats/OverTime'
import { Milestones } from './stats/Milestones'
import { VenueMap } from './stats/VenueMap'
import { Segmented } from '../components/ui'

type Tab = 'overview' | 'patterns' | 'money' | 'time' | 'map' | 'milestones'
const TABS: { value: Tab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'patterns', label: 'Patterns' },
  { value: 'money', label: 'Money' },
  { value: 'time', label: 'Over time' },
  { value: 'map', label: 'Map' },
  { value: 'milestones', label: 'Milestones' },
]
type Medium = 'all' | 'live' | 'recorded'

const enc = encodeURIComponent

export function Stats() {
  const { visits, plans } = useStore()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.value === params.get('tab'))?.value ?? 'overview') as Tab
  const allYears = useMemo(() => years(visits), [visits])
  const [filter, setFilter] = useState<StatsFilter>(() => ({ year: 'all', category: 'all' }))
  const [medium, setMedium] = useState<Medium>('all')
  const hasScreenings = visits.some((v) => v.recorded)
  const categories = useMemo(() => byCategory(visits).map((c) => c.name), [visits])
  const vs = useMemo(
    () => filterVisits(visits, filter).filter((v) => medium === 'all' || (medium === 'recorded') === !!v.recorded),
    [visits, filter, medium],
  )
  // "Over time" and milestones look across every year; they still respect the category and live/screening filters.
  const allYearsVs = useMemo(
    () => filterVisits(visits, { ...filter, year: 'all' }).filter((v) => medium === 'all' || (medium === 'recorded') === !!v.recorded),
    [visits, filter, medium],
  )

  const s = useMemo(() => summary(vs), [vs])
  const hasDates = s.datedCount > 0
  const m = useMemo(() => moneyStats(vs), [vs])
  const dist = useMemo(() => ratingDistribution(vs), [vs])
  const perYear = useMemo(() => byYear(vs), [vs])
  const perMonth = useMemo(() => byMonth(vs), [vs])
  const venues = useMemo(() => byVenue(vs), [vs])
  const cats = useMemo(() => byCategory(vs), [vs])
  const people = useMemo(() => byPerson(vs), [vs])
  const shows = useMemo(() => byShow(vs), [vs])
  const fame = useMemo(() => hallOfFame(vs), [vs])
  const heatYear = filter.year === 'all' ? (allYears[0] ?? new Date().getFullYear()) : filter.year
  const days = useMemo(() => dayCounts(vs.filter((v) => v.year === heatYear)), [vs, heatYear])
  const week = useMemo(() => busiestWeek(vs), [vs])
  const streak = useMemo(() => longestWeekStreak(vs), [vs])
  const weekday = useMemo(() => favouriteWeekday(vs), [vs])
  const solo = soloCount(vs)

  if (!visits.length)
    return (
      <EmptyState
        title="No stats yet"
        action={
          <Link to="/add" className="btn-primary">
            Log a show
          </Link>
        }
      >
        Log a few shows and this page fills up with charts, streaks and your Hall of Fame.
      </EmptyState>
    )

  const buddies = people.filter((p) => p.count >= 2).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0))
  const rewatched = shows.filter((x) => x.count > 1).slice(0, 6)
  const topShows = shows
    .filter((x) => x.avg != null)
    .sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0) || b.count - a.count)
    .slice(0, 5)
  const yearLabel = filter.year === 'all' ? 'All time' : String(filter.year)

  return (
    <div className="curtain-in">
      <PageHeader kicker="Statistics" title={filter.year === 'all' ? 'Your life in the stalls' : `Your ${filter.year} in the stalls`} />

      {/* Filters: one row, above everything */}
      <div className="sticky top-14 z-10 -mx-4 mb-5 flex gap-2 bg-bg/85 px-4 py-2 backdrop-blur md:top-0 md:mx-0 md:rounded-2xl md:px-0">
        <select
          aria-label="Year"
          className="input w-auto! min-w-32"
          value={filter.year}
          onChange={(e) => setFilter((f) => ({ ...f, year: e.target.value === 'all' ? 'all' : Number(e.target.value) }))}
        >
          <option value="all">All time</option>
          {allYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          aria-label="Category"
          className="input w-auto! min-w-40"
          value={filter.category}
          onChange={(e) => setFilter((f) => ({ ...f, category: e.target.value }))}
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {hasScreenings && (
          <select
            aria-label="Live or screenings"
            className="input w-auto! min-w-36"
            value={medium}
            onChange={(e) => setMedium(e.target.value as Medium)}
          >
            <option value="all">Live & screenings</option>
            <option value="live">Live only</option>
            <option value="recorded">Screenings only</option>
          </select>
        )}
      </div>

      <div className="no-scrollbar -mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="min-w-[34rem]">
          <Segmented<Tab>
            size="lg"
            label="Stats section"
            value={tab}
            onChange={(t) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true })}
            options={TABS}
          />
        </div>
      </div>

      {allYears.length > 0 && (
        <Link
          to={`/review/${filter.year === 'all' ? allYears[0] : filter.year}`}
          className="group mb-5 flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-plum-800 via-[#5a1a3f] to-pink-600 p-4 text-white shadow-[0_14px_34px_-16px_rgba(184,35,90,0.9)] sm:p-5"
        >
          <span className="foil flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
            <Sparkles className="h-6 w-6" aria-hidden />
          </span>
          <span className="flex-1">
            <span className="block font-display text-xl font-bold">Your {filter.year === 'all' ? allYears[0] : filter.year} in review</span>
            <span className="block text-sm text-pink-100">Your year on stage, ready to share</span>
          </span>
          <span className="text-2xl transition-transform group-hover:translate-x-1" aria-hidden>
            →
          </span>
        </Link>
      )}

      {tab === 'time' ? (
        <OverTime vs={allYearsVs} />
      ) : tab === 'map' ? (
        <VenueMap vs={vs} />
      ) : tab === 'milestones' ? (
        <Milestones vs={visits} />
      ) : vs.length === 0 ? (
        <p className="py-16 text-center text-muted">Nothing logged for that combination.</p>
      ) : tab === 'patterns' ? (
        <Patterns vs={vs} category={filter.category} />
      ) : tab === 'money' ? (
        <Money vs={vs} plans={plans} label={yearLabel} />
      ) : (
        <div className="space-y-5">
          {/* 1. Headlines */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <StatTile label="Shows" value={s.count} sub={`${plural(s.showCount, 'production')}`} icon={Ticket} />
            <StatTile
              label="Avg rating"
              value={formatAverage(s.avgScore)}
              sub={s.ratedCount < s.count ? `from ${s.ratedCount} rated · 10+ = 11` : '10+ counts as 11'}
              icon={Star}
            />
            <StatTile
              label="10+ nights"
              value={s.tenPlusCount}
              sub={s.count ? `${Math.round((s.tenPlusCount / s.count) * 100)}% of shows` : undefined}
              icon={Sparkles}
              gold
            />
            <StatTile
              label="Spent"
              value={money(m.totalPaid, true)}
              sub={m.avgPaid != null ? `avg ${money(m.avgPaid)} a ticket` : 'add prices to track'}
              icon={Wallet}
            />
            <StatTile label="Saved" value={money(m.saved, true)} sub="vs retail price" icon={PiggyBank} />
            <StatTile label="Venues" value={s.venueCount} sub={venues[0] ? `most: ${venues[0].name}` : undefined} icon={MapPin} />
          </div>

          {/* Fun facts */}
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
            {hasDates ? (
              <>
                <Fact icon={Flame} label="Busiest week">
                  {week ? (
                    <>
                      {plural(week.count, 'show')}{' '}
                      <span className="text-muted">w/c {formatDate(week.start, { day: 'numeric', month: 'short', year: '2-digit' })}</span>
                    </>
                  ) : (
                    '–'
                  )}
                </Fact>
                <Fact icon={CalendarDays} label="Longest streak">
                  {plural(streak, 'week')} <span className="text-muted">in a row</span>
                </Fact>
                <Fact icon={CalendarHeart} label="Favourite night">
                  {weekday ? (
                    <>
                      {weekday.day}s <span className="text-muted">({weekday.count})</span>
                    </>
                  ) : (
                    '–'
                  )}
                </Fact>
              </>
            ) : (
              <Fact icon={CalendarDays} label="Streaks & busiest weeks">
                <span className="text-base text-muted">Add exact dates to unlock</span>
              </Fact>
            )}
            {solo < s.count && (
              <Fact icon={User} label="Solo outings">
                {solo} <span className="text-muted">of {s.count}</span>
              </Fact>
            )}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* 2. Rating distribution */}
            <Card>
              <CardTitle icon={BarChart3}>Ratings</CardTitle>
              <SimpleBars
                ariaLabel="Number of shows at each rating"
                unit="shows"
                data={dist.map((d) => ({
                  label: d.label,
                  value: d.count,
                  color: d.score === 11 ? 'var(--color-gold-500)' : undefined,
                  detail: d.halves ? `incl. ${d.halves} at ${d.label}.5` : undefined,
                }))}
              />
              {dist.some((d) => d.halves) && (
                <p className="mt-1 text-xs text-muted">Half points sit with the number below: 7.5 is counted under 7.</p>
              )}
              {s.ratedCount < s.count && <p className="mt-1 text-xs text-muted">{plural(s.count - s.ratedCount, 'show')} not rated yet.</p>}
            </Card>

            {/* 6. Categories */}
            <Card>
              <CardTitle icon={PieChart}>By category</CardTitle>
              <BarList
                valueLabel={(n) => plural(n, 'show')}
                rows={cats.map((c) => ({
                  key: c.key,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      <CategoryDot category={c.name} /> {c.name}
                    </span>
                  ),
                  value: c.count,
                  color: categoryColour(c.name),
                  right: <RatingAvg avg={c.avg} />,
                }))}
              />
              <p className="mt-3 text-xs text-muted">Right-hand number is the average rating.</p>
            </Card>
          </div>

          {/* 3/4. Time */}
          <div className="grid gap-5 lg:grid-cols-2">
            {filter.year === 'all' && perYear.length > 1 ? (
              <Card>
                <CardTitle icon={CalendarDays}>Shows per year</CardTitle>
                <SimpleBars
                  ariaLabel="Shows per year"
                  unit="shows"
                  data={perYear.map((y) => ({ label: y.year, value: y.count, detail: `avg ${formatAverage(y.avg)}` }))}
                />
                <h3 className="mt-4 mb-1 text-sm font-semibold text-muted">Average rating per year</h3>
                <AvgLine ariaLabel="Average rating per year" data={perYear.map((y) => ({ label: y.year, value: y.avg }))} />
              </Card>
            ) : null}
            {hasDates && (
              <Card>
                <CardTitle icon={CalendarDays}>{filter.year === 'all' ? 'Shows by month (all years)' : `Shows by month, ${filter.year}`}</CardTitle>
                {s.datedCount < s.count && (
                  <p className="-mt-2 mb-2 text-xs text-muted">
                    {s.datedCount ? `From the ${s.datedCount} shows with an exact date.` : 'Add exact dates to see which months are busiest.'}
                  </p>
                )}
                <SimpleBars
                  ariaLabel="Shows per month"
                  unit="shows"
                  data={perMonth.map((x) => ({
                    label: x.label.slice(0, 1) + (innerWidth > 640 ? x.label.slice(1) : ''),
                    value: x.count,
                    detail: x.avg != null ? `avg ${formatAverage(x.avg)}` : undefined,
                  }))}
                />
              </Card>
            )}
            {days.size > 0 && (
              <Card className={filter.year === 'all' && perYear.length > 1 ? 'lg:col-span-2' : ''}>
                <CardTitle icon={Flame}>{heatYear} calendar</CardTitle>
                <Heatmap year={heatYear} days={days} />
              </Card>
            )}
          </div>

          {/* 5. Venues */}
          <Card>
            <CardTitle icon={MapPin} right={<span className="text-sm text-muted">{plural(venues.length, 'venue')}</span>}>
              Venues
            </CardTitle>
            <SortableTable
              rows={venues.map((v) => ({ key: v.key, name: v.name, href: `/venue/${enc(v.key)}`, count: v.count, avg: v.avg, spent: v.spent }))}
            />
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* 7. People */}
            <Card>
              <CardTitle icon={Users}>Show buddies</CardTitle>
              {people.length === 0 ? (
                <p className="text-sm text-muted">Add who you went with to see your favourite theatre companions.</p>
              ) : (
                <>
                  {buddies[0] && (
                    <div className="mb-4 flex items-center gap-3 rounded-2xl bg-pink-50 p-3 dark:bg-pink-900/30">
                      <Crown className="h-8 w-8 shrink-0 text-gold-500" aria-hidden />
                      <p className="text-sm">
                        <span className="font-semibold">Best show buddy:</span>{' '}
                        <Link to={`/person/${enc(buddies[0].key)}`} className="font-display text-lg font-bold text-pink-700 dark:text-pink-300">
                          {buddies[0].name}
                        </Link>{' '}
                        <span className="text-muted">
                          avg {formatAverage(buddies[0].avg)} across {plural(buddies[0].count, 'show')}
                        </span>
                      </p>
                    </div>
                  )}
                  <BarList
                    valueLabel={(n) => plural(n, 'show')}
                    rows={people.slice(0, 8).map((p) => ({
                      key: p.key,
                      label: (
                        <Link to={`/person/${enc(p.key)}`} className="hover:text-pink-600">
                          {p.name}
                        </Link>
                      ),
                      value: p.count,
                      right: <RatingAvg avg={p.avg} />,
                    }))}
                  />
                </>
              )}
            </Card>

            {/* 8. Money */}
            <Card>
              <CardTitle icon={Receipt}>Money</CardTitle>
              {m.pricedCount === 0 ? (
                <p className="text-sm text-muted">Add ticket prices to see spending, savings and bargains.</p>
              ) : (
                <>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <MoneyFact label="Average ticket" value={money(m.avgPaid)} />
                    <MoneyFact label="Per rating point" value={money(m.costPerPoint)} />
                    <MoneyFact label="Total retail value" value={money(m.totalRetail, true)} />
                    <MoneyFact label="Free tickets" value={String(m.freebies)} />
                  </dl>
                  {m.bargain && (
                    <Link
                      to={`/visit/${m.bargain.id}`}
                      className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald-50 p-3 ring-1 ring-emerald-200 dark:bg-emerald-900/20 dark:ring-emerald-800"
                    >
                      <Gem className="h-7 w-7 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                      <p className="text-sm">
                        <span className="font-semibold">Biggest bargain:</span> {m.bargain.title}
                        <span className="block text-muted">
                          {money(m.bargain.pricePaid)} for a {money(m.bargain.priceRetail)} seat, saving{' '}
                          {money(m.bargain.priceRetail! - m.bargain.pricePaid!)}
                        </span>
                      </p>
                    </Link>
                  )}
                  {m.priciest && (
                    <p className="mt-3 text-sm text-muted">
                      Priciest ticket: <span className="font-semibold text-ink">{m.priciest.title}</span> at {money(m.priciest.pricePaid)}{' '}
                      {(m.priciest.tenPlus || m.priciest.rating != null) && <>(rated {ratingLabel(m.priciest)})</>}
                    </p>
                  )}
                  {hasDates && (
                    <>
                      <h3 className="mt-4 text-sm font-semibold text-muted">Spend by month{filter.year === 'all' ? ' (all years)' : ''}</h3>
                      <SimpleBars
                        ariaLabel="Spend per month"
                        height={170}
                        unit="spent"
                        format={(n) => money(n, true)}
                        data={perMonth.map((x) => ({ label: x.label.slice(0, 1), value: Math.round(x.spent), detail: x.label }))}
                      />
                    </>
                  )}
                </>
              )}
            </Card>
          </div>

          {/* 9. Hall of Fame */}
          <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-plum-800 via-plum-900 to-[#3b1530] p-5 text-white shadow-xl sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <Trophy className="h-7 w-7 text-gold-400" aria-hidden />
              <div>
                <h2 className="font-display text-2xl font-bold">
                  <span className="text-foil">Hall of Fame</span>
                </h2>
                <p className="text-sm text-pink-100/80">
                  {yearLabel}: {plural(fame.length, 'standing ovation')}
                </p>
              </div>
            </div>
            {fame.length === 0 ? (
              <p className="text-sm text-pink-100/80">No 10+ nights yet. Something special is out there.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {fame.map((v) => (
                  <li key={v.id}>
                    <Link
                      to={`/visit/${v.id}`}
                      className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-gold-500/30 transition-colors hover:bg-white/10"
                    >
                      <RatingBadge rating={10} tenPlus size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display font-bold">{v.title}</span>
                        <span className="block truncate text-xs text-pink-100/70">{[v.venue, whenLabel(v)].filter(Boolean).join(' · ')}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardTitle icon={Star}>Top rated</CardTitle>
              <RankList
                items={topShows.map((x) => ({
                  key: x.key,
                  name: x.name,
                  href: `/show/${enc(x.key)}`,
                  meta: x.count > 1 ? `seen ${x.count}×` : x.visits[0].venue,
                  right: <RatingAvg avg={x.avg} big />,
                }))}
              />
            </Card>
            <Card>
              <CardTitle icon={Repeat}>Most re-watched</CardTitle>
              {rewatched.length === 0 ? (
                <p className="text-sm text-muted">Nothing seen twice yet. Once you go back for more, it’ll show up here.</p>
              ) : (
                <RankList
                  items={rewatched.map((x) => ({
                    key: x.key,
                    name: x.name,
                    href: `/show/${enc(x.key)}`,
                    meta: `avg ${formatAverage(x.avg)}`,
                    right: <span className="font-display text-xl font-bold text-pink-600 dark:text-pink-300">×{x.count}</span>,
                  }))}
                />
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

type SortKey = 'name' | 'count' | 'avg' | 'spent'
type Sort = { k: SortKey; dir: 1 | -1 }

function SortHeader({
  k,
  children,
  right,
  cls = '',
  sort,
  setSort,
}: {
  k: SortKey
  children: ReactNode
  right?: boolean
  cls?: string
  sort: Sort
  setSort: Dispatch<SetStateAction<Sort>>
}) {
  return (
    <th
      aria-sort={sort.k === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
      className={`py-2 font-semibold ${right ? 'text-right' : 'text-left'} ${cls}`}
    >
      <button
        className={`inline-flex items-center gap-1 ${sort.k === k ? 'text-pink-600 dark:text-pink-300' : ''}`}
        onClick={() => setSort((s) => ({ k, dir: s.k === k ? (-s.dir as 1 | -1) : k === 'name' ? 1 : -1 }))}
      >
        {children}
        {sort.k === k && <span aria-hidden>{sort.dir === 1 ? '↑' : '↓'}</span>}
      </button>
    </th>
  )
}
function SortableTable({ rows }: { rows: { key: string; name: string; href: string; count: number; avg: number | null; spent: number }[] }) {
  const [sort, setSort] = useState<Sort>({ k: 'count', dir: -1 })
  const [all, setAll] = useState(false)
  const sorted = [...rows].sort((a, b) => {
    const av = a[sort.k] ?? -1
    const bv = b[sort.k] ?? -1
    return (typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number)) * sort.dir || b.count - a.count
  })
  const shown = all ? sorted : sorted.slice(0, 8)
  const head = { sort, setSort }
  return (
    <div>
      <table className="w-full text-sm">
        <thead className="text-muted">
          <tr>
            <SortHeader {...head} k="name">
              Venue
            </SortHeader>
            <SortHeader {...head} k="count" right>
              Shows
            </SortHeader>
            <SortHeader {...head} k="avg" right>
              Avg
            </SortHeader>
            <SortHeader {...head} k="spent" right cls="hidden sm:table-cell">
              Spent
            </SortHeader>
          </tr>
        </thead>
        <tbody>
          {shown.map((r, i) => (
            <tr key={r.key} className="border-t border-line">
              <td className="py-2.5 pr-2">
                <Link to={r.href} className="flex items-center gap-2 leading-snug font-semibold hover:text-pink-600">
                  {i === 0 && sort.k === 'count' && sort.dir === -1 && <Crown className="h-4 w-4 shrink-0 text-gold-500" aria-label="Top venue" />}
                  <span>{r.name}</span>
                </Link>
              </td>
              <td className="py-2.5 text-right tabular-nums">{r.count}</td>
              <td className="py-2.5 text-right">
                <RatingAvg avg={r.avg} />
              </td>
              <td className="hidden py-2.5 text-right tabular-nums text-muted sm:table-cell">{r.spent ? money(r.spent, true) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > 8 && (
        <button className="mt-2 text-sm font-semibold text-pink-600 dark:text-pink-300" onClick={() => setAll((a) => !a)}>
          {all ? 'Show fewer' : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  )
}
