import { useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Crown, Grid3x3, MapPin, Trophy } from 'lucide-react'
import type { Visit } from '../../lib/types'
import { byVenue } from '../../lib/stats'
import { byVenueGroup, theatreBingo, venueLeague } from '../../lib/insights'
import { formatAverage } from '../../lib/rating'
import { whenLabel } from '../../lib/when'
import { money, plural } from '../../lib/format'
import { Card, CardTitle } from '../../components/ui'
import { Empty, GroupTable, RatingAvg, versus } from './shared'
import { VenueMap } from './VenueMap'

const enc = encodeURIComponent

/** Stats → Venues: the map, then every venue table and chart. */
export function Venues({ vs }: { vs: Visit[] }) {
  const venues = useMemo(() => byVenue(vs), [vs])
  const groups = useMemo(() => byVenueGroup(vs), [vs])
  const league = useMemo(() => venueLeague(vs), [vs])
  const bingo = useMemo(() => theatreBingo(vs), [vs])

  return (
    <div className="space-y-5">
      <VenueMap vs={vs} />

      <Card>
        <CardTitle icon={MapPin} right={<span className="text-sm text-muted">{plural(venues.length, 'venue')}</span>}>
          Venues
        </CardTitle>
        <SortableTable
          rows={venues.map((v) => ({ key: v.key, name: v.name, href: `/venue/${enc(v.key)}`, count: v.count, avg: v.avg, spent: v.spent }))}
        />
      </Card>

      <Card>
        <CardTitle icon={Building2}>West End vs fringe</CardTitle>
        {groups.length > 1 ? (
          <>
            {versus(
              groups.filter((g) => g.name !== 'Other' && g.name !== 'Arenas & music venues'),
              (s) => (s === 'West End' ? 'the West End' : s === 'National Theatre' ? 'the National' : 'off-West End and fringe'),
            ) && (
              <p className="mb-3 font-semibold">
                {versus(
                  groups.filter((g) => g.name !== 'Other' && g.name !== 'Arenas & music venues'),
                  (s) => (s === 'West End' ? 'the West End' : s === 'National Theatre' ? 'the National' : 'off-West End and fringe'),
                )}
              </p>
            )}
            <GroupTable rows={groups} label="Where" />
          </>
        ) : (
          <Empty>Add venues to compare the West End with the fringe.</Empty>
        )}
      </Card>

      {/* Venue league */}
      <Card>
        <CardTitle icon={Trophy} right={<span className="text-sm text-muted">2+ visits</span>}>
          Venue league table
        </CardTitle>
        {league.bestValue && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl bg-emerald-50 p-3 ring-1 ring-emerald-200 dark:bg-emerald-900/20 dark:ring-emerald-800">
            <Trophy className="h-7 w-7 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
            <p className="text-sm">
              <span className="font-semibold">Best value venue:</span>{' '}
              <Link to={`/venue/${enc(league.bestValue.key)}`} className="font-semibold underline-offset-2 hover:underline">
                {league.bestValue.name}
              </Link>
              <span className="block text-muted">
                averages {formatAverage(league.bestValue.avg)} for {money(league.bestValue.avgPrice)} a ticket
              </span>
            </p>
          </div>
        )}
        {league.rows.length === 0 ? (
          <Empty>Once you’ve been somewhere twice it joins the league.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 text-left font-semibold">#</th>
                <th className="py-2 text-left font-semibold">Venue</th>
                <th className="py-2 text-right font-semibold">Avg</th>
                <th className="py-2 text-right font-semibold">Visits</th>
                <th className="hidden py-2 text-right font-semibold sm:table-cell">Avg price</th>
                <th className="py-2 text-right font-semibold" title="Rating points per £10 spent">
                  Pts/£10
                </th>
              </tr>
            </thead>
            <tbody>
              {league.rows.map((r, i) => (
                <tr key={r.key} className="border-t border-line">
                  <td className="py-2.5 pr-1 text-muted tabular-nums">{i + 1}</td>
                  <td className="py-2.5 pr-2">
                    <Link to={`/venue/${enc(r.key)}`} className="font-semibold hover:text-pink-600">
                      {r.name}
                    </Link>
                  </td>
                  <td className="py-2.5 text-right">
                    <RatingAvg avg={r.avg} />
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{r.count}</td>
                  <td className="hidden py-2.5 text-right tabular-nums text-muted sm:table-cell">{r.avgPrice != null ? money(r.avgPrice) : '–'}</td>
                  <td className="py-2.5 text-right tabular-nums">{r.value != null ? (r.value * 10).toFixed(1) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Theatre bingo */}
      <Card>
        <CardTitle
          icon={Grid3x3}
          right={
            <span className="font-display text-lg font-bold text-pink-700 dark:text-pink-300">
              {bingo.westEndDone}/{bingo.westEnd.length}
            </span>
          }
        >
          West End bingo
        </CardTitle>
        <div className="mb-3 h-2.5 rounded-full bg-[var(--grid)]">
          <div
            className="h-full rounded-full bg-pink-500 transition-[width] duration-700"
            style={{ width: `${(bingo.westEndDone / bingo.westEnd.length) * 100}%` }}
          />
        </div>
        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
          {bingo.westEnd.map((t) => (
            <li
              key={t.name}
              className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs ${t.count ? 'bg-pink-500 font-semibold text-white' : 'bg-surface-2 text-muted ring-1 ring-line'}`}
              title={t.first ? `First: ${t.first.title} (${whenLabel(t.first)})` : 'Not yet'}
            >
              <span className="truncate">{t.name.replace(/ Theatre$/, '')}</span>
              {t.count > 0 && <span className="tabular-nums opacity-90">×{t.count}</span>}
            </li>
          ))}
        </ul>
        <p className="mt-4 mb-1.5 text-sm font-semibold">
          National Theatre stages <span className="font-normal text-muted">{bingo.ntDone}/3</span>
        </p>
        <ul className="grid grid-cols-3 gap-1.5">
          {bingo.nt.map((t) => (
            <li
              key={t.name}
              className={`rounded-xl px-2.5 py-2 text-center text-xs ${t.count ? 'bg-pink-500 font-semibold text-white' : 'bg-surface-2 text-muted ring-1 ring-line'}`}
            >
              {t.name.replace('National Theatre – ', '')} {t.count > 0 && <span className="opacity-90">×{t.count}</span>}
            </li>
          ))}
        </ul>
        {bingo.westEndDone < bingo.westEnd.length && (
          <p className="mt-3 text-xs text-muted">
            Still to tick off:{' '}
            {bingo.westEnd
              .filter((t) => !t.count)
              .slice(0, 6)
              .map((t) => t.name)
              .join(', ')}
            {bingo.westEnd.length - bingo.westEndDone > 6 ? '…' : ''}
          </p>
        )}
      </Card>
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
