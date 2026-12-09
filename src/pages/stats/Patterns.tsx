import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Gavel, Drama, Building2, Trophy, Grid3x3, Repeat, CloudRain, Tags, Sparkles, Clapperboard, SlidersHorizontal, Crown } from 'lucide-react'
import type { Visit } from '../../lib/types'
import {
  afterBadShows,
  byFormat,
  byMedium,
  byOrigin,
  byTag,
  byVenueGroup,
  compareBy,
  criticProfile,
  rewatchTracker,
  subScoreAverages,
  theatreBingo,
  venueLeague,
} from '../../lib/insights'
import { formatAverage, formatRating, ratingLabel } from '../../lib/rating'
import { whenLabel } from '../../lib/when'
import { money, plural } from '../../lib/format'
import { categoryColour } from '../../lib/categories'
import { Card, CardTitle } from '../../components/ui'
import { BarList } from '../../components/charts'
import { Empty, Fact, GroupTable, RatingAvg, versus } from './shared'

const enc = encodeURIComponent
const pct = (x: number) => `${Math.round(x * 100)}%`
const fmtScore = (n: number) => (n > 10 ? '10+' : formatRating(n))

export function Patterns({ vs, category }: { vs: Visit[]; category: string }) {
  const critic = useMemo(() => criticProfile(vs), [vs])
  const theatre = category === 'all' ? vs.filter((v) => v.category === 'Theatre') : vs
  const formats = useMemo(() => byFormat(theatre), [theatre])
  const allFormats = useMemo(() => compareBy(vs, (v) => (v.format ? `${v.format}` : null)), [vs])
  const groups = useMemo(() => byVenueGroup(vs), [vs])
  const league = useMemo(() => venueLeague(vs), [vs])
  const bingo = useMemo(() => theatreBingo(vs), [vs])
  const rewatch = useMemo(() => rewatchTracker(vs), [vs])
  const after = useMemo(() => afterBadShows(vs), [vs])
  const origins = useMemo(() => byOrigin(vs), [vs])
  const tags = useMemo(() => byTag(vs), [vs])
  const media = useMemo(() => byMedium(vs), [vs])
  const subs = useMemo(() => subScoreAverages(vs), [vs])
  const musicals = formats.filter((r) => r.name === 'Musical' || r.name === 'Play')

  return (
    <div className="space-y-5">
      {/* Critic profile */}
      <Card>
        <CardTitle icon={Gavel}>How tough a critic are you?</CardTitle>
        {critic.n < 3 ? (
          <Empty>Rate a few more shows to see your critic profile.</Empty>
        ) : (
          <>
            <p className="font-display text-3xl font-bold text-pink-700 dark:text-pink-300">{critic.style}</p>
            <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
              <Fact icon={Sparkles} label="Average">
                {formatAverage(critic.avg)}
              </Fact>
              <Fact icon={SlidersHorizontal} label="Spread">
                ± {critic.spread?.toFixed(1) ?? '–'} <span className="text-muted">points</span>
              </Fact>
              <Fact icon={Crown} label="Rated 9+">
                {pct(critic.generousShare)} <span className="text-muted">of shows</span>
              </Fact>
              <Fact icon={CloudRain} label="Rated 5 or under">
                {pct(critic.harshShare)}
              </Fact>
            </div>
            {critic.perYear.length > 1 && (
              <table className="mt-4 w-full text-sm">
                <thead className="text-muted">
                  <tr>
                    <th className="py-2 text-left font-semibold">Year</th>
                    <th className="py-2 text-right font-semibold">Avg</th>
                    <th className="py-2 text-right font-semibold">Spread</th>
                    <th className="py-2 text-right font-semibold">9+</th>
                    <th className="py-2 text-right font-semibold">≤5</th>
                  </tr>
                </thead>
                <tbody>
                  {[...critic.perYear].reverse().map((y) => (
                    <tr key={y.year} className="border-t border-line">
                      <td className="py-2 font-semibold">{y.year}</td>
                      <td className="py-2 text-right">
                        <RatingAvg avg={y.avg} />
                      </td>
                      <td className="py-2 text-right tabular-nums text-muted">{y.spread != null ? `± ${y.spread.toFixed(1)}` : '–'}</td>
                      <td className="py-2 text-right tabular-nums">{y.generous}</td>
                      <td className="py-2 text-right tabular-nums">{y.harsh}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-3 text-sm text-muted">
              {critic.harshestMonth ? (
                <>
                  Harshest month: <b className="text-ink">{critic.harshestMonth.label}</b>, averaging {formatAverage(critic.harshestMonth.avg)} over{' '}
                  {plural(critic.harshestMonth.n, 'show')}.
                </>
              ) : critic.harshestYear ? (
                <>
                  Toughest year: <b className="text-ink">{critic.harshestYear.year}</b>, averaging {formatAverage(critic.harshestYear.avg)}. Add exact
                  dates to find your harshest month.
                </>
              ) : null}
            </p>
          </>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Drama}>Musicals vs plays</CardTitle>
          {musicals.length ? (
            <>
              {versus(musicals) && <p className="mb-3 font-semibold">{versus(musicals)}</p>}
              <GroupTable rows={formats} label="Format" />
            </>
          ) : (
            <Empty>Add a format (Musical, Play…) to your theatre shows to compare them.</Empty>
          )}
          {category === 'all' && allFormats.length > formats.length && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-muted">Every format</summary>
              <div className="mt-2">
                <GroupTable rows={allFormats} label="Format" />
              </div>
            </details>
          )}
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
      </div>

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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Repeat}>Second time round</CardTitle>
          {rewatch.length === 0 ? (
            <Empty>Rate a show twice and you’ll see whether it went up or down.</Empty>
          ) : (
            <ul className="space-y-2">
              {rewatch.slice(0, 8).map((r) => (
                <li key={r.key}>
                  <Link to={`/show/${enc(r.key)}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-pink-50 dark:hover:bg-plum-700">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${r.change > 0 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200' : r.change < 0 ? 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-100' : 'bg-surface-2 text-muted'}`}
                      aria-label={r.change > 0 ? 'Went up' : r.change < 0 ? 'Went down' : 'Same'}
                    >
                      {r.change > 0 ? '▲' : r.change < 0 ? '▼' : '='}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{r.name}</span>
                      <span className="block text-xs text-muted">{r.visits.map((v) => ratingLabel(v)).join(' → ')}</span>
                    </span>
                    <span className="font-display font-bold tabular-nums">
                      {r.change > 0 ? '+' : ''}
                      {r.change ? formatRating(Math.abs(r.change) * Math.sign(r.change)) : '0'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle icon={CloudRain}>After a bad night</CardTitle>
          {after.pairs.length === 0 ? (
            <Empty>No shows rated 5 or under. Lucky you!</Empty>
          ) : (
            <>
              <p className="font-semibold">
                After a show rated 5 or under, your next show averages{' '}
                <span className="font-display text-xl text-pink-700 dark:text-pink-300">{formatAverage(after.nextAvg)}</span>{' '}
                <span className="font-normal text-muted">(vs {formatAverage(after.overall)} overall)</span>.
              </p>
              <p className="mt-1 text-sm text-muted">
                {after.nextAvg != null && after.overall != null && after.nextAvg > after.overall + 0.2
                  ? 'A stinker makes the next one feel even better.'
                  : after.nextAvg != null && after.overall != null && after.nextAvg < after.overall - 0.2
                    ? 'Bad nights seem to come in pairs.'
                    : 'You shake off a bad night and judge the next one fresh.'}{' '}
                {after.bounceBacks > 0 && `${plural(after.bounceBacks, 'bounce-back')} to 8 or more.`}
              </p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {after.pairs
                  .slice(-5)
                  .reverse()
                  .map((p) => (
                    <li key={p.bad.id} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate">
                        {p.bad.title} <b>{ratingLabel(p.bad)}</b>
                      </span>
                      <span className="text-muted">→</span>
                      <span className="min-w-0 flex-1 truncate text-right">
                        {p.next.title} <b>{ratingLabel(p.next)}</b>
                      </span>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Sparkles}>Origin</CardTitle>
          {versus(origins.filter((o) => o.name === 'New writing' || o.name === 'Revival')) && (
            <p className="mb-3 font-semibold">
              {versus(
                origins.filter((o) => o.name === 'New writing' || o.name === 'Revival'),
                (s) => (s === 'Revival' ? 'revivals' : 'new writing'),
              )}
            </p>
          )}
          <GroupTable rows={origins} label="Origin" empty="Mark shows as new writing, revivals, transfers or imports to compare them." />
        </Card>
        <Card>
          <CardTitle icon={Tags}>Your tags</CardTitle>
          {tags.length === 0 ? (
            <Empty>Tag shows (jukebox, Shakespeare, cried…) and they’ll be compared here.</Empty>
          ) : (
            <BarList
              valueLabel={(n) => plural(n, 'show')}
              rows={tags.slice(0, 10).map((t) => ({ key: t.name, label: `#${t.name}`, value: t.count, right: <RatingAvg avg={t.avg} /> }))}
            />
          )}
        </Card>
      </div>

      {(subs.length > 0 || media.length > 1) && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {subs.length > 0 && (
            <Card>
              <CardTitle icon={SlidersHorizontal}>Scoring the details</CardTitle>
              <BarList
                valueLabel={(n) => fmtScore(n / 10)}
                rows={subs.map((s) => ({
                  key: s.key,
                  label: s.label,
                  value: Math.round((s.avg ?? 0) * 10),
                  color: categoryColour('Theatre'),
                  right: <span className="text-xs text-muted">{s.n}</span>,
                }))}
              />
              <p className="mt-3 text-xs text-muted">Average part-score; right-hand number is how many shows were scored.</p>
            </Card>
          )}
          {media.length > 1 && (
            <Card>
              <CardTitle icon={Clapperboard}>Live vs screenings</CardTitle>
              <GroupTable rows={media} label="" />
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
