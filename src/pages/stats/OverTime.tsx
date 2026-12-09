import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Target, TrendingUp, Medal, CalendarRange, Flame, CalendarDays, CalendarHeart, Hourglass, Clapperboard, Sparkles } from 'lucide-react'
import type { Visit } from '../../lib/types'
import { useStore } from '../../lib/store'
import { goalProgress, pace, records, yearsOverview } from '../../lib/insights'
import { busiestWeek, favouriteWeekday, longestWeekStreak } from '../../lib/stats'
import { formatAverage, ratingLabel } from '../../lib/rating'
import { formatDate, money, plural } from '../../lib/format'
import { Card, CardTitle } from '../../components/ui'
import { PaceChart, ProgressRing } from '../../components/charts'
import { Empty, Fact } from './shared'

export function OverTime({ vs }: { vs: Visit[] }) {
  const { settings, updateSettings } = useStore()
  const year = new Date().getFullYear()
  const goal = settings.goals?.[year]
  const g = useMemo(() => goalProgress(vs, goal), [vs, goal])
  const p = useMemo(() => pace(vs), [vs])
  const rec = useMemo(() => records(vs), [vs])
  const years = useMemo(() => yearsOverview(vs), [vs])
  const week = useMemo(() => busiestWeek(vs), [vs])
  const streak = useMemo(() => longestWeekStreak(vs), [vs])
  const weekday = useMemo(() => favouriteWeekday(vs), [vs])
  const [editing, setEditing] = useState(!goal)
  const [draft, setDraft] = useState(String(goal ?? Math.max(10, p.lastTotal || 50)))
  const short = (d: string) => formatDate(d, { day: 'numeric', month: 'short', year: 'numeric' })

  const saveGoal = () => {
    const n = Number(draft)
    if (n > 0) updateSettings({ goals: { ...settings.goals, [year]: Math.round(n) } })
    setEditing(false)
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Target}>{year} goal</CardTitle>
          <div className="flex items-center gap-5">
            <ProgressRing pct={g.pct}>
              <span className="font-display text-3xl leading-none font-bold">{g.n}</span>
              <span className="text-xs text-muted">{g.goal ? `of ${g.goal}` : 'shows'}</span>
            </ProgressRing>
            <div className="min-w-0 flex-1 text-sm">
              {g.goal && !editing ? (
                <>
                  <p className="font-display text-xl font-bold">{g.n >= g.goal ? 'Goal smashed! 🎉' : g.onTrack ? 'On track' : 'A little behind'}</p>
                  <p className="mt-1 text-muted">
                    At this rate you’ll reach <b className="text-ink">{g.projected}</b> by 31 December.
                    {g.n < g.goal && g.needPerWeek != null && (
                      <>
                        {' '}
                        That’s {g.needPerWeek.toFixed(1)} a week to hit {g.goal}.
                      </>
                    )}
                  </p>
                  <button className="mt-2 text-sm font-semibold text-pink-600 dark:text-pink-300" onClick={() => setEditing(true)}>
                    Change goal
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    saveGoal()
                  }}
                >
                  <label htmlFor="goal" className="mb-1 block font-semibold">
                    How many shows this year?
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="goal"
                      inputMode="numeric"
                      className="input w-24!"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
                    />
                    <button className="btn-primary shrink-0">Set goal</button>
                  </div>
                  <p className="mt-1 text-xs text-muted">On pace for {g.projected} this year.</p>
                </form>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle icon={TrendingUp}>
            {year} vs {year - 1}, so far
          </CardTitle>
          <p className="font-display text-2xl font-bold">
            {p.ahead > 0 ? `${plural(p.ahead, 'show')} ahead` : p.ahead < 0 ? `${plural(-p.ahead, 'show')} behind` : 'Exactly level'}
            <span className="font-sans text-base font-normal text-muted"> of {year - 1}’s pace</span>
          </p>
          <p className="text-sm text-muted">
            {p.soFar} this year by today vs {p.lastSoFar} by this date last year ({p.lastTotal} in all of {year - 1}).
          </p>
          <PaceChart data={p.points} year={year} ariaLabel={`Cumulative shows in ${year} against ${year - 1}`} />
          {p.lastEstimated && (
            <p className="mt-1 text-xs text-muted">{year - 1} shows without exact dates are spread evenly through the year, in your list order.</p>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle icon={Medal}>Records</CardTitle>
        {rec.dated === 0 ? (
          <Empty>Records need exact dates. New shows get one automatically when you tap “Tonight”.</Empty>
        ) : (
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
            <Fact inGrid icon={Flame} label="Most in a week">
              {week ? (
                <>
                  {plural(week.count, 'show')}{' '}
                  <span className="text-muted">w/c {formatDate(week.start, { day: 'numeric', month: 'short', year: '2-digit' })}</span>
                </>
              ) : (
                '–'
              )}
            </Fact>
            <Fact inGrid icon={CalendarDays} label="Longest streak">
              {plural(streak, 'week')} <span className="text-muted">in a row</span>
            </Fact>
            <Fact inGrid icon={CalendarRange} label="Best month">
              {rec.bestMonth ? (
                <>
                  {rec.bestMonth.n} <span className="text-muted">in {rec.bestMonth.label}</span>
                </>
              ) : (
                '–'
              )}
            </Fact>
            <Fact inGrid icon={Hourglass} label="Longest gap">
              {rec.longestGap ? (
                <>
                  {plural(rec.longestGap.days, 'day')} <span className="text-muted">before {rec.longestGap.to.title}</span>
                </>
              ) : (
                '–'
              )}
            </Fact>
            <Fact inGrid icon={Clapperboard} label="Double bills">
              {rec.doubles.length ? (
                <>
                  {plural(rec.doubles.length, 'day')} <span className="text-muted">last {short(rec.doubles.at(-1)!.date)}</span>
                </>
              ) : (
                'None yet'
              )}
            </Fact>
            <Fact inGrid icon={CalendarHeart} label="Favourite night">
              {weekday ? (
                <>
                  {weekday.day}s <span className="text-muted">({weekday.count})</span>
                </>
              ) : (
                '–'
              )}
            </Fact>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle icon={Sparkles}>Every year in review</CardTitle>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {years.map((y) => (
            <li key={y.year}>
              <Link
                to={`/review/${y.year}`}
                className="group block rounded-2xl bg-gradient-to-br from-plum-800 via-[#5a1a3f] to-pink-600 p-4 text-white transition-transform active:scale-[0.99]"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-3xl font-bold">{y.year}</span>
                  <span className="text-sm text-pink-100">
                    {y.year === year ? 'so far' : y.change != null ? `${y.change >= 0 ? '+' : ''}${y.change} vs ${y.year - 1}` : ''}
                  </span>
                </div>
                <p className="mt-1 text-sm text-pink-50">
                  {plural(y.count, 'show')} · avg {formatAverage(y.avg)} · {y.tenPlus} × 10+{y.spent ? ` · ${money(y.spent, true)}` : ''}
                </p>
                {y.top && (
                  <p className="mt-1 truncate text-sm text-pink-100">
                    Top: <b className="text-white">{y.top.title}</b> ({ratingLabel(y.top)})
                  </p>
                )}
                <p className="mt-2 text-xs font-semibold text-pink-100 group-hover:underline">Open the {y.year} review →</p>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
