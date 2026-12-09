import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Wallet, ScatterChart, Clock, Sparkles, Ticket, CalendarClock, Crown } from 'lucide-react'
import type { Visit } from '../../lib/types'
import { byTicketSource, HAMILTON_FULL_PRICE, moneyTotals, priceVsRating } from '../../lib/insights'
import { formatAverage } from '../../lib/rating'
import { money, plural } from '../../lib/format'
import { comingUp, upcomingSpend } from '../../lib/plans'
import { Card, CardTitle, StatTile } from '../../components/ui'
import { PriceScatter } from '../../components/charts'
import { Empty, GroupTable, RatingAvg } from './shared'

export function Money({ vs, plans, label }: { vs: Visit[]; plans: Visit[]; label: string }) {
  const navigate = useNavigate()
  const t = useMemo(() => moneyTotals(vs), [vs])
  const pr = useMemo(() => priceVsRating(vs), [vs])
  const sources = useMemo(() => byTicketSource(vs), [vs])
  const upcoming = comingUp(plans)
  const toCome = upcomingSpend(plans)

  if (!t.priced)
    return (
      <Card>
        <Empty>Add ticket prices to see what your theatre habit costs, and whether the pricey seats are worth it.</Empty>
      </Card>
    )

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-50 to-surface p-5 ring-1 ring-emerald-200 dark:from-emerald-950/40 dark:ring-emerald-900">
        <p className="text-xs font-semibold tracking-[0.18em] text-emerald-800 uppercase dark:text-emerald-300">{label}</p>
        <p className="mt-1 font-display text-2xl leading-snug font-bold sm:text-3xl">
          {plural(t.priced, 'show')} for {money(t.total, true)}. That’s {money(t.perShow)} a show.
        </p>
        <p className="mt-2 text-muted">
          The same money would buy <b className="text-ink">{t.hamiltons < 1 ? 'less than one' : Math.floor(t.hamiltons)}</b> full-price Hamilton{' '}
          {Math.floor(t.hamiltons) === 1 ? 'ticket' : 'tickets'} (about {money(HAMILTON_FULL_PRICE, true)} each).
        </p>
        {t.priced < t.shows && <p className="mt-1 text-xs text-muted">{plural(t.shows - t.priced, 'show')} without a price aren’t counted.</p>}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Per 10+ night"
          value={t.perTenPlus != null ? money(t.perTenPlus, true) : '–'}
          sub={t.tenPlus ? `everything spent, over ${plural(t.tenPlus, 'standing ovation')}` : 'no 10+ yet'}
          icon={Sparkles}
          gold
        />
        <StatTile
          label="Per hour"
          value={t.perHourOverall != null ? money(t.perHourOverall) : '–'}
          sub={t.timed ? `over ${Math.round(t.hours)} hours, ${plural(t.timed, 'show')}` : 'add running times'}
          icon={Clock}
        />
        <StatTile label="Average ticket" value={money(t.perShow)} icon={Ticket} />
        <StatTile label="Booked, to come" value={money(toCome, true)} sub={plural(upcoming.length, 'show')} icon={CalendarClock} />
      </div>

      <Card>
        <CardTitle icon={ScatterChart}>Does paying more mean enjoying it more?</CardTitle>
        <p className="mb-3 font-semibold">{pr.answer}</p>
        {pr.pts.length >= 3 && (
          <>
            <PriceScatter points={pr.pts} ariaLabel="Ticket price against rating" onPick={(id) => navigate(`/visit/${id}`)} />
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {pr.bands.map((b) => (
                <li key={b.label} className="rounded-2xl bg-surface-2 p-3 ring-1 ring-line/70">
                  <p className="text-xs text-muted">{b.label}</p>
                  <p className="mt-0.5">
                    <RatingAvg avg={b.avg} big />
                  </p>
                  <p className="text-xs text-muted">{plural(b.n, 'show')}</p>
                </li>
              ))}
            </ul>
            {pr.r != null && (
              <p className="mt-2 text-xs text-muted">
                Correlation {pr.r.toFixed(2)} (1 = pricier is always better, 0 = no link, −1 = cheaper is always better).
              </p>
            )}
          </>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Clock}>Cost per hour</CardTitle>
          {!t.timed ? (
            <Empty>Add running times (they fill in automatically for many shows) to see the cost per hour.</Empty>
          ) : (
            <ul className="space-y-3 text-sm">
              {t.cheapestHour && (
                <li>
                  <span className="text-muted">Best value hour:</span>{' '}
                  <Link to={`/visit/${t.cheapestHour.v.id}`} className="font-semibold hover:text-pink-600">
                    {t.cheapestHour.v.title}
                  </Link>{' '}
                  <span className="text-muted">at {money(t.cheapestHour.perHour)} an hour</span>
                </li>
              )}
              {t.priciestHour && t.priciestHour !== t.cheapestHour && (
                <li>
                  <span className="text-muted">Priciest hour:</span>{' '}
                  <Link to={`/visit/${t.priciestHour.v.id}`} className="font-semibold hover:text-pink-600">
                    {t.priciestHour.v.title}
                  </Link>{' '}
                  <span className="text-muted">at {money(t.priciestHour.perHour)} an hour</span>
                </li>
              )}
              <li className="text-xs text-muted">
                For comparison, a cinema ticket is roughly £6–8 an hour. Based on {plural(t.timed, 'show')} with a running time; times from the
                built-in list are approximate.
              </li>
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle icon={Wallet}>How you got the ticket</CardTitle>
          <GroupTable rows={sources} label="Ticket" empty="Record how you got each ticket (rush, lottery, day seat…) to see which pays off." />
          {sources.length > 1 &&
            (() => {
              const best = [...sources].filter((s) => s.avgPrice != null && s.count >= 2).sort((a, b) => a.avgPrice! - b.avgPrice!)[0]
              return best ? (
                <p className="mt-3 flex items-center gap-2 text-sm">
                  <Crown className="h-4 w-4 text-gold-500" aria-hidden /> Cheapest route: <b>{best.name}</b>, averaging {money(best.avgPrice)} and
                  rated {formatAverage(best.avg)}.
                </p>
              ) : null
            })()}
        </Card>
      </div>
    </div>
  )
}
