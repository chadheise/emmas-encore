import type { SubScoreKey, Visit } from './types'
import { score, scores } from './rating'
import { isDated, sortKey } from './when'
import { daysUntil, normKey, parseDate, toISO } from './format'
import { NT_STAGES, sameVenue, venueGroup, WEST_END_THEATRES } from './venues'
import { SUB_SCORES } from './kinds'
import { byShow, byVenue, byYear } from './stats'

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const sd = (xs: number[]) => {
  const m = avg(xs)
  return m == null || xs.length < 2 ? null : Math.sqrt(sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1))
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Oldest first (undated shows sit at the start of their year, in her list order). */
export const chronological = <T extends Visit>(vs: T[]): T[] =>
  [...vs].sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || a.createdAt.localeCompare(b.createdAt))

// ---------------------------------------------------------------- Personal patterns

/** How tough a critic she is: average and spread, year by year, and her harshest stretch. */
export function criticProfile(vs: Visit[]) {
  const all = scores(vs)
  const perYear = byYear(vs).map((y) => {
    const s = scores(vs.filter((v) => String(v.year) === y.year))
    return { year: y.year, n: s.length, avg: avg(s), spread: sd(s), generous: s.filter((x) => x >= 9).length, harsh: s.filter((x) => x <= 5).length }
  })
  // Harshest month (needs dates), otherwise harshest year.
  const months = new Map<string, number[]>()
  for (const v of vs) {
    const s = score(v)
    if (s == null || !v.date) continue
    const k = v.date.slice(0, 7)
    months.set(k, [...(months.get(k) ?? []), s])
  }
  const harshestMonth =
    [...months.entries()]
      .filter(([, s]) => s.length >= 2)
      .map(([k, s]) => ({ label: `${MONTHS[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}`, avg: avg(s)!, n: s.length }))
      .sort((a, b) => a.avg - b.avg)[0] ?? null
  const harshestYear = perYear.filter((y) => y.n >= 3 && y.avg != null).sort((a, b) => a.avg! - b.avg!)[0] ?? null
  const overall = avg(all)
  return {
    avg: overall,
    spread: sd(all),
    n: all.length,
    generousShare: all.length ? all.filter((x) => x >= 9).length / all.length : 0,
    harshShare: all.length ? all.filter((x) => x <= 5).length / all.length : 0,
    perYear,
    harshestMonth,
    harshestYear,
    /** One-word read of the spread: does she use the whole scale? */
    style: verdict(overall, sd(all)),
  }
}

function verdict(m: number | null, spread: number | null): string {
  if (m == null) return '–'
  if (m >= 8.5) return 'Easy to please'
  if (m < 6) return 'Tough crowd'
  if (spread != null && spread >= 2) return 'Uses the whole scale'
  return 'Fair but firm'
}

export interface GroupRow {
  name: string
  count: number
  avg: number | null
  spent: number
  priced: number
  avgPrice: number | null
  tenPlus: number
}

/** Generic comparison: shows grouped by any label (format, venue type, origin, ticket source, tag…). */
export function compareBy(vs: Visit[], keyOf: (v: Visit) => string | string[] | null | undefined): GroupRow[] {
  const m = new Map<string, Visit[]>()
  for (const v of vs) {
    const raw = keyOf(v)
    for (const k of (Array.isArray(raw) ? raw : [raw]).filter((x): x is string => !!x)) m.set(k, [...(m.get(k) ?? []), v])
  }
  return [...m.entries()]
    .map(([name, g]) => {
      const priced = g.filter((v) => v.pricePaid != null)
      return {
        name,
        count: g.length,
        avg: avg(scores(g)),
        spent: sum(priced.map((v) => v.pricePaid!)),
        priced: priced.length,
        avgPrice: avg(priced.map((v) => v.pricePaid!)),
        tenPlus: g.filter((v) => v.tenPlus).length,
      }
    })
    .sort((a, b) => b.count - a.count)
}

export const byFormat = (vs: Visit[]) => compareBy(vs, (v) => v.format)
export const byVenueGroup = (vs: Visit[]) => compareBy(vs, (v) => venueGroup(v.venue))
export const byOrigin = (vs: Visit[]) => compareBy(vs, (v) => v.origin)
export const byTicketSource = (vs: Visit[]) => compareBy(vs, (v) => v.ticketSource)
export const byTag = (vs: Visit[]) => compareBy(vs, (v) => v.tags)
/** Live in the room vs NT Live / cinema / streamed. */
export const byMedium = (vs: Visit[]) => compareBy(vs, (v) => (v.recorded ? 'Screenings' : 'Live'))

/** Venue league table: average rating, average price and rating points per pound. */
export function venueLeague(vs: Visit[], minVisits = 2) {
  const rows = byVenue(vs)
    .filter((g) => g.count >= minVisits && g.avg != null)
    .map((g) => {
      const priced = g.visits.filter((v) => v.pricePaid != null && score(v) != null)
      const avgPrice = avg(priced.map((v) => v.pricePaid!))
      return { key: g.key, name: g.name, count: g.count, avg: g.avg!, avgPrice, value: avgPrice ? avg(scores(priced))! / avgPrice : null }
    })
    .sort((a, b) => b.avg - a.avg || b.count - a.count)
  const bestValue = rows.filter((r) => r.value != null).sort((a, b) => b.value! - a.value!)[0] ?? null
  return { rows, bestValue }
}

/** West End "theatre bingo": which of the ~40 houses she's been to, plus the National's three stages. */
export function theatreBingo(vs: Visit[]) {
  const first = (venue: string) => chronological(vs).find((v) => sameVenue(v.venue, venue)) ?? null
  const westEnd = WEST_END_THEATRES.map((name) => ({ name, first: first(name), count: vs.filter((v) => sameVenue(v.venue, name)).length }))
  const nt = NT_STAGES.map((name) => ({ name, first: first(name), count: vs.filter((v) => sameVenue(v.venue, name)).length }))
  return { westEnd, nt, westEndDone: westEnd.filter((t) => t.count).length, ntDone: nt.filter((t) => t.count).length }
}

/** Shows rated more than once: did it get better or worse second time round? */
export function rewatchTracker(vs: Visit[]) {
  return (
    byShow(vs)
      .filter((g) => g.visits.filter((v) => score(v) != null).length >= 2)
      // Same title, different leads (Oedipus with Mark Strong, then Rami Malek) is a new production, not a rewatch.
      .filter((g) => new Set(g.visits.map((v) => v.cast?.trim()).filter(Boolean)).size <= 1)
      .map((g) => {
        const rated = chronological(g.visits).filter((v) => score(v) != null)
        const first = score(rated[0])!
        const last = score(rated.at(-1)!)!
        return { key: g.key, name: g.name, visits: rated, first, last, change: last - first }
      })
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || b.visits.length - a.visits.length)
  )
}

/** What she rated the next show after a low one (5 or under): does a stinker make her kinder next time? */
export function afterBadShows(vs: Visit[], threshold = 5) {
  const rated = chronological(vs).filter((v) => score(v) != null)
  const pairs: { bad: Visit; next: Visit }[] = []
  for (let i = 0; i < rated.length - 1; i++) if (score(rated[i])! <= threshold) pairs.push({ bad: rated[i], next: rated[i + 1] })
  const nextAvg = avg(pairs.map((p) => score(p.next)!))
  return { pairs, nextAvg, overall: avg(scores(rated)), bounceBacks: pairs.filter((p) => score(p.next)! >= 8).length }
}

/** Average of each part-score, and where it differs most from the overall rating. */
export function subScoreAverages(vs: Visit[]) {
  return SUB_SCORES.map(({ key, label }) => {
    const withIt = vs.filter((v) => v.subScores?.[key as SubScoreKey] != null)
    return { key, label, n: withIt.length, avg: avg(withIt.map((v) => v.subScores![key]!)) }
  }).filter((r) => r.n > 0)
}

// ---------------------------------------------------------------- Money

/** A rough "full price" West End seat for comparisons (a top Hamilton ticket is about this). */
export const HAMILTON_FULL_PRICE = 150

function pearson(xs: number[], ys: number[]): number | null {
  if (xs.length < 3) return null
  const mx = avg(xs)!
  const my = avg(ys)!
  const num = sum(xs.map((x, i) => (x - mx) * (ys[i] - my)))
  const den = Math.sqrt(sum(xs.map((x) => (x - mx) ** 2)) * sum(ys.map((y) => (y - my) ** 2)))
  return den ? num / den : null
}

/** Does paying more mean enjoying it more? Points for a scatter chart, the correlation and price bands. */
export function priceVsRating(vs: Visit[]) {
  const pts = vs.filter((v) => v.pricePaid != null && score(v) != null).map((v) => ({ id: v.id, title: v.title, x: v.pricePaid!, y: score(v)! }))
  const r = pearson(
    pts.map((p) => p.x),
    pts.map((p) => p.y),
  )
  const bands = [
    { label: 'Under £12', lo: 0, hi: 12 },
    { label: '£12–£20', lo: 12, hi: 20 },
    { label: '£20–£30', lo: 20, hi: 30 },
    { label: '£30+', lo: 30, hi: Infinity },
  ].map((b) => {
    const s = pts.filter((p) => p.x >= b.lo && p.x < b.hi).map((p) => p.y)
    return { label: b.label, n: s.length, avg: avg(s) }
  })
  const answer =
    r == null
      ? 'Not enough priced and rated shows yet.'
      : r > 0.3
        ? 'Yes: the pricier seats have tended to be the better nights.'
        : r < -0.3
          ? 'The opposite! Cheaper tickets have been the better nights.'
          : 'Not really: price has made little difference to how much you enjoyed it.'
  return { pts, r, bands, answer }
}

/** Running totals and the fun comparisons. */
export function moneyTotals(vs: Visit[]) {
  const priced = vs.filter((v) => v.pricePaid != null)
  const total = sum(priced.map((v) => v.pricePaid!))
  const tenPlus = vs.filter((v) => v.tenPlus)
  const timed = priced.filter((v) => v.runtime)
  const hours = sum(timed.map((v) => v.runtime! / 60))
  // Free tickets would always "win" best value per hour, so they sit out of the cheapest/priciest picks.
  const perHour = timed
    .filter((v) => v.pricePaid! > 0)
    .map((v) => ({ v, perHour: v.pricePaid! / (v.runtime! / 60) }))
    .sort((a, b) => a.perHour - b.perHour)
  return {
    shows: vs.length,
    priced: priced.length,
    total,
    perShow: priced.length ? total / priced.length : null,
    /** Everything spent divided by the number of 10+ nights. */
    perTenPlus: tenPlus.length && priced.length ? total / tenPlus.length : null,
    tenPlus: tenPlus.length,
    hours,
    timed: timed.length,
    perHourOverall: hours ? sum(timed.map((v) => v.pricePaid!)) / hours : null,
    cheapestHour: perHour[0] ?? null,
    priciestHour: perHour.at(-1) ?? null,
    hamiltons: total / HAMILTON_FULL_PRICE,
  }
}

// ---------------------------------------------------------------- Over time

const dayOfYear = (d: Date) => Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 86400000) + 1
const daysIn = (y: number) => (new Date(y, 1, 29).getMonth() === 1 ? 366 : 365)

/**
 * This year vs last year, so far. Dated shows are placed on their day; undated shows (from her
 * year lists) are spread evenly through their year, so older years still give a fair pace line.
 */
export function pace(vs: Visit[], today = new Date()) {
  const year = today.getFullYear()
  const doy = dayOfYear(today)
  const days = (y: number) =>
    vs
      .filter((v) => v.year === y)
      .map((v, _, arr) => (v.date ? dayOfYear(parseDate(v.date)) : Math.round(((v.seq ?? arr.indexOf(v) + 1) / (arr.length + 1)) * daysIn(y))))
      .sort((a, b) => a - b)
  const thisDays = days(year)
  const lastDays = days(year - 1)
  const lastEstimated = vs.some((v) => v.year === year - 1 && !v.date)
  const upTo = (ds: number[], d: number) => ds.filter((x) => x <= d).length
  const points = []
  for (let d = 1; d <= daysIn(year); d += 7) {
    const date = new Date(year, 0, d)
    points.push({
      label: date.toLocaleDateString('en-GB', { month: 'short' }),
      day: d,
      thisYear: d <= doy ? upTo(thisDays, d) : null,
      lastYear: upTo(lastDays, d),
    })
  }
  const soFar = upTo(thisDays, doy)
  const lastSoFar = upTo(lastDays, doy)
  return {
    year,
    points,
    soFar,
    lastSoFar,
    lastTotal: lastDays.length,
    ahead: soFar - lastSoFar,
    lastEstimated,
    projected: Math.round((soFar / doy) * daysIn(year)),
  }
}

/** Records from dated shows: longest gap, double-header days, best month. */
export function records(vs: Visit[]) {
  const dated = chronological(vs.filter(isDated))
  let gap: { days: number; from: Visit; to: Visit } | null = null
  for (let i = 1; i < dated.length; i++) {
    const d = Math.round((parseDate(dated[i].date).getTime() - parseDate(dated[i - 1].date).getTime()) / 86400000)
    if (!gap || d > gap.days) gap = { days: d, from: dated[i - 1], to: dated[i] }
  }
  const byDay = new Map<string, Visit[]>()
  for (const v of dated) byDay.set(v.date, [...(byDay.get(v.date) ?? []), v])
  const doubles = [...byDay.entries()].filter(([, g]) => g.length > 1).map(([date, g]) => ({ date, visits: g }))
  const byMonth = new Map<string, number>()
  for (const v of dated) byMonth.set(v.date.slice(0, 7), (byMonth.get(v.date.slice(0, 7)) ?? 0) + 1)
  const bestMonth = [...byMonth.entries()].sort((a, b) => b[1] - a[1])[0]
  return {
    dated: dated.length,
    longestGap: gap,
    doubles,
    bestMonth: bestMonth ? { label: `${MONTHS[Number(bestMonth[0].slice(5)) - 1]} ${bestMonth[0].slice(0, 4)}`, n: bestMonth[1] } : null,
  }
}

/** Progress towards this year's goal, with a projection to 31 December. */
export function goalProgress(vs: Visit[], goal: number | undefined, today = new Date()) {
  const year = today.getFullYear()
  const n = vs.filter((v) => v.year === year).length
  const doy = dayOfYear(today)
  const projected = Math.round((n / doy) * daysIn(year))
  if (!goal) return { year, n, goal: null, pct: 0, projected, onTrack: null as boolean | null, needPerWeek: null as number | null }
  const weeksLeft = Math.max(1, (daysIn(year) - doy) / 7)
  return { year, n, goal, pct: Math.min(1, n / goal), projected, onTrack: projected >= goal, needPerWeek: Math.max(0, (goal - n) / weeksLeft) }
}

/** One line per year for the year-by-year overview. */
export function yearsOverview(vs: Visit[]) {
  return byYear(vs)
    .map((y, i, arr) => {
      const g = vs.filter((v) => String(v.year) === y.year)
      const top = [...g].filter((v) => score(v) != null).sort((a, b) => score(b)! - score(a)! || sortKey(b).localeCompare(sortKey(a)))[0]
      return {
        year: Number(y.year),
        count: y.count,
        avg: y.avg,
        spent: y.spent,
        tenPlus: g.filter((v) => v.tenPlus).length,
        venues: new Set(g.map((v) => normKey(v.venue)).filter(Boolean)).size,
        top: top ?? null,
        change: i ? y.count - arr[i - 1].count : null,
      }
    })
    .reverse()
}

/** Shows seen on this day in earlier years. */
export function onThisDay(vs: Visit[], today = new Date()) {
  const md = toISO(today).slice(5)
  return chronological(vs.filter((v) => v.date && v.date.slice(5) === md && v.year < today.getFullYear())).reverse()
}

/** Days since the most recent dated show (null if none). */
export function daysSinceLast(vs: Visit[], today = new Date()) {
  const last = vs
    .filter(isDated)
    .map((v) => v.date)
    .sort()
    .at(-1)
  return last ? -daysUntil(last, today) : null
}
