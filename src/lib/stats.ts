import type { Visit } from './types'
import { score } from './rating'
import { normKey, parseDate, toISO } from './format'

export interface StatsFilter {
  year: number | 'all'
  category: string | 'all'
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const yearOf = (v: Visit) => Number(v.date.slice(0, 4))

export function live(visits: Visit[]): Visit[] {
  return visits.filter((v) => !v.deleted)
}

export function filterVisits(visits: Visit[], f: StatsFilter): Visit[] {
  return live(visits).filter(
    (v) => (f.year === 'all' || yearOf(v) === f.year) && (f.category === 'all' || v.category === f.category),
  )
}

export function years(visits: Visit[]): number[] {
  return [...new Set(live(visits).map(yearOf))].sort((a, b) => b - a)
}

export function sortByDateDesc(visits: Visit[]): Visit[] {
  return [...visits].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
}

export function summary(visits: Visit[]) {
  const priced = visits.filter((v) => v.pricePaid != null)
  return {
    count: visits.length,
    avgScore: avg(visits.map(score)),
    tenPlusCount: visits.filter((v) => v.tenPlus).length,
    totalPaid: sum(priced.map((v) => v.pricePaid!)),
    totalSaved: savings(visits),
    venueCount: new Set(visits.map((v) => normKey(v.venue))).size,
    showCount: new Set(visits.map((v) => normKey(v.title))).size,
    favouriteCount: visits.filter((v) => v.favourite).length,
  }
}

/** Retail minus paid, over visits that record both prices. */
export function savings(visits: Visit[]): number {
  return sum(visits.filter((v) => v.pricePaid != null && v.priceRetail != null).map((v) => v.priceRetail! - v.pricePaid!))
}

/** 11 buckets: 1–10 and 10+. Half points fall into the bucket below (7.5 → 7) and are counted separately. */
export function ratingDistribution(visits: Visit[]) {
  const rows = Array.from({ length: 11 }, (_, i) => ({ label: i === 10 ? '10+' : String(i + 1), score: i + 1, count: 0, halves: 0 }))
  for (const v of visits) {
    const row = rows[Math.floor(score(v)) - 1]
    row.count++
    if (!v.tenPlus && v.rating % 1 !== 0) row.halves++
  }
  return rows
}

export function byYear(visits: Visit[]) {
  const map = new Map<number, Visit[]>()
  for (const v of visits) map.set(yearOf(v), [...(map.get(yearOf(v)) ?? []), v])
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([year, vs]) => ({ year: String(year), count: vs.length, avg: avg(vs.map(score)), spent: sum(vs.map((v) => v.pricePaid ?? 0)) }))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Shows per calendar month. With year 'all', months are pooled across years. */
export function byMonth(visits: Visit[]) {
  const rows = MONTHS.map((label, month) => ({ month, label, count: 0, scores: [] as number[], spent: 0 }))
  for (const v of visits) {
    const m = Number(v.date.slice(5, 7)) - 1
    rows[m].count++
    rows[m].scores.push(score(v))
    rows[m].spent += v.pricePaid ?? 0
  }
  return rows.map(({ scores, ...r }) => ({ ...r, avg: avg(scores) }))
}

export function dayCounts(visits: Visit[]): Map<string, Visit[]> {
  const m = new Map<string, Visit[]>()
  for (const v of visits) m.set(v.date, [...(m.get(v.date) ?? []), v])
  return m
}

interface Grouped {
  key: string
  name: string
  count: number
  avg: number | null
  spent: number
  lastDate: string
  visits: Visit[]
}

function groupBy(visits: Visit[], keyOf: (v: Visit) => string[]): Grouped[] {
  const map = new Map<string, { names: Map<string, number>; vs: Visit[] }>()
  for (const v of visits) {
    for (const raw of keyOf(v)) {
      const name = raw.trim()
      if (!name) continue
      const k = normKey(name)
      const g = map.get(k) ?? { names: new Map<string, number>(), vs: [] as Visit[] }
      g.names.set(name, (g.names.get(name) ?? 0) + 1)
      g.vs.push(v)
      map.set(k, g)
    }
  }
  return [...map.entries()]
    .map(([key, g]) => ({
      key,
      // Most frequently used spelling wins.
      name: [...g.names.entries()].sort((a, b) => b[1] - a[1])[0][0],
      count: g.vs.length,
      avg: avg(g.vs.map(score)),
      spent: sum(g.vs.map((v) => v.pricePaid ?? 0)),
      lastDate: g.vs.reduce((d, v) => (v.date > d ? v.date : d), ''),
      visits: sortByDateDesc(g.vs),
    }))
    .sort((a, b) => b.count - a.count || (b.avg ?? 0) - (a.avg ?? 0) || a.name.localeCompare(b.name))
}

export const byVenue = (visits: Visit[]) => groupBy(visits, (v) => [v.venue])
export const byPerson = (visits: Visit[]) => groupBy(visits, (v) => v.people)
export const byShow = (visits: Visit[]) => groupBy(visits, (v) => [v.title])

export function byCategory(visits: Visit[]) {
  return groupBy(visits, (v) => [v.category]).map((g) => ({ ...g, name: g.visits[0].category }))
}

export function soloCount(visits: Visit[]): number {
  return visits.filter((v) => v.people.length === 0).length
}

export function moneyStats(visits: Visit[]) {
  const paid = visits.filter((v) => v.pricePaid != null)
  const both = visits.filter((v) => v.pricePaid != null && v.priceRetail != null)
  const totalPaid = sum(paid.map((v) => v.pricePaid!))
  const bargain = both
    .filter((v) => v.priceRetail! - v.pricePaid! > 0)
    .sort((a, b) => b.priceRetail! - b.pricePaid! - (a.priceRetail! - a.pricePaid!))[0] ?? null
  const priciest = [...paid].sort((a, b) => b.pricePaid! - a.pricePaid!)[0] ?? null
  const pointsBought = sum(paid.map(score))
  return {
    totalPaid,
    totalRetail: sum(both.map((v) => v.priceRetail!)),
    saved: savings(visits),
    avgPaid: avg(paid.map((v) => v.pricePaid!)),
    pricedCount: paid.length,
    bargain,
    priciest,
    costPerPoint: pointsBought ? totalPaid / pointsBought : null,
    freebies: paid.filter((v) => v.pricePaid === 0).length,
  }
}

export function hallOfFame(visits: Visit[]): Visit[] {
  return sortByDateDesc(visits.filter((v) => v.tenPlus))
}

/** Monday of the week containing the date. */
function weekStart(iso: string): string {
  const d = parseDate(iso)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return toISO(d)
}

export function busiestWeek(visits: Visit[]): { start: string; count: number } | null {
  const m = new Map<string, number>()
  for (const v of visits) m.set(weekStart(v.date), (m.get(weekStart(v.date)) ?? 0) + 1)
  let best: { start: string; count: number } | null = null
  for (const [start, count] of m) if (!best || count > best.count || (count === best.count && start > best.start)) best = { start, count }
  return best
}

/** Longest run of consecutive weeks with at least one show. */
export function longestWeekStreak(visits: Visit[]): number {
  const weeks = [...new Set(visits.map((v) => weekStart(v.date)))].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const w of weeks) {
    const d = parseDate(w)
    run = prev && Math.round((d.getTime() - prev.getTime()) / 86400000) === 7 ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

export function favouriteWeekday(visits: Visit[]): { day: string; count: number } | null {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const c = new Array(7).fill(0)
  for (const v of visits) c[parseDate(v.date).getDay()]++
  const max = Math.max(...c)
  return max ? { day: names[c.indexOf(max)], count: max } : null
}
