import type { Visit } from './types'
import { ratingLabel, score } from './rating'
import { sortKey } from './when'
import {
  busiestWeek,
  byCategory,
  byMonth,
  byPerson,
  byShow,
  byVenue,
  favouriteWeekday,
  hallOfFame,
  longestWeekStreak,
  moneyStats,
  ratingDistribution,
  summary,
} from './stats'
import { parseDate } from './format'
import { byFormat } from './insights'
import { milestones } from './milestones'
import { isSeen } from './kinds'

/** A self-contained year summary. It is all a shared link carries: no raw diary data. */
export interface Recap {
  v: 1
  name: string
  year: number
  /** Days covered: whole year, or up to today for the current year. */
  days: number
  count: number
  productions: number
  venues: number
  avg: number | null
  tenPlus: number
  matinees: number
  perMonth: number[]
  dist: number[]
  weekday: { day: string; n: number } | null
  streak: number
  busiestWeek: { start: string; n: number } | null
  categories: { c: string; n: number; avg: number | null }[]
  /** d = exact date, or null when only the year is known. */
  top: { t: string; v: string; r: string; d: string | null }[]
  /** 10+ shows, grouped by title (n = how many 10+ nights). */
  fame: { t: string; d: string | null; n: number }[]
  venueTop: { n: string; c: number; avg: number | null }[]
  buddies?: { n: string; c: number }[]
  solo: number
  rewatch: { t: string; c: number } | null
  money?: { spent: number; saved: number; avg: number | null; priced: number }
  first: { t: string; d: string | null }
  last: { t: string; d: string | null }
  /** Shows with an exact date (month, weekday and streak stats only cover these). */
  dated: number
  rated: number
  /** Shows with a venue recorded (absent in older links). */
  placed?: number
  /** Formats (Musical, Play, Stand-up…), when recorded. */
  formats?: { f: string; n: number; avg: number | null }[]
  /** Milestones reached during the year. */
  milestones?: { t: string; e: string }[]
  /** Her goal for the year, if she set one. */
  goal?: number
  /** True while the year is still going. */
  live?: boolean
}

export interface RecapOptions {
  name: string
  includeMoney: boolean
  includePeople: boolean
  goal?: number
}

export function buildRecap(all: Visit[], year: number, opts: RecapOptions, today = new Date()): Recap | null {
  const vs = all.filter((v) => !v.deleted && isSeen(v) && v.year === year).sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  if (!vs.length) return null
  const s = summary(vs)
  const m = moneyStats(vs)
  const isLeap = new Date(year, 1, 29).getMonth() === 1
  const days =
    today.getFullYear() === year ? Math.max(1, Math.round((today.getTime() - new Date(year, 0, 1).getTime()) / 86400000) + 1) : isLeap ? 366 : 365
  const shows = byShow(vs)
  const rewatched = shows.find((x) => x.count > 1)
  const people = byPerson(vs)
  const week = busiestWeek(vs)
  const wd = favouriteWeekday(vs)
  const r1 = (n: number | null) => (n == null ? null : Math.round(n * 100) / 100)
  return {
    v: 1,
    name: opts.name.trim(),
    year,
    days,
    count: s.count,
    productions: s.showCount,
    venues: s.venueCount,
    avg: r1(s.avgScore),
    tenPlus: s.tenPlusCount,
    matinees: vs.filter((v) => v.time === 'matinee').length,
    perMonth: byMonth(vs).map((x) => x.count),
    dist: ratingDistribution(vs).map((x) => x.count),
    weekday: wd && { day: wd.day, n: wd.count },
    streak: longestWeekStreak(vs),
    busiestWeek: week && { start: week.start, n: week.count },
    categories: byCategory(vs).map((c) => ({ c: c.name, n: c.count, avg: r1(c.avg) })),
    top: [...vs]
      .filter((v) => score(v) != null)
      .sort((a, b) => score(b)! - score(a)! || sortKey(b).localeCompare(sortKey(a)))
      .filter((v, i, arr) => arr.findIndex((x) => x.title.toLowerCase() === v.title.toLowerCase()) === i)
      .slice(0, 5)
      .map((v) => ({ t: v.title, v: v.venue, r: ratingLabel(v), d: v.date })),
    fame: hallOfFame(vs)
      .reduce<{ t: string; d: string | null; n: number }[]>((acc, v) => {
        const hit = acc.find((f) => f.t.toLowerCase() === v.title.toLowerCase())
        if (hit) hit.n++
        else acc.push({ t: v.title, d: v.date, n: 1 })
        return acc
      }, [])
      .slice(0, 12),
    venueTop: byVenue(vs)
      .filter((x) => x.count > 1)
      .slice(0, 3)
      .map((x) => ({ n: x.name, c: x.count, avg: r1(x.avg) })),
    buddies: opts.includePeople ? people.slice(0, 3).map((p) => ({ n: p.name, c: p.count })) : undefined,
    // Only meaningful once companions are being recorded at all.
    solo: vs.some((v) => v.people.length) ? vs.filter((v) => v.people.length === 0).length : 0,
    rewatch: rewatched ? { t: rewatched.name, c: rewatched.count } : null,
    money:
      opts.includeMoney && m.pricedCount
        ? { spent: Math.round(m.totalPaid), saved: Math.round(m.saved), avg: r1(m.avgPaid), priced: m.pricedCount }
        : undefined,
    first: { t: vs[0].title, d: vs[0].date },
    last: { t: vs.at(-1)!.title, d: vs.at(-1)!.date },
    dated: s.datedCount,
    rated: s.ratedCount,
    placed: vs.filter((v) => v.venue.trim()).length,
    formats: byFormat(vs)
      .slice(0, 4)
      .map((x) => ({ f: x.name, n: x.count, avg: r1(x.avg) })),
    milestones: milestones(all.filter((v) => !v.deleted && isSeen(v)))
      .filter((m) => m.at && m.at.year === year)
      .slice(0, 8)
      .map((m) => ({ t: m.title, e: m.emoji })),
    goal: opts.goal,
    live: today.getFullYear() === year,
  }
}

export function busiestMonth(r: Recap): { month: string; n: number } | null {
  const max = Math.max(...r.perMonth)
  if (!max) return null
  return {
    month: parseDate(`${r.year}-${String(r.perMonth.indexOf(max) + 1).padStart(2, '0')}-01`).toLocaleDateString('en-GB', { month: 'long' }),
    n: max,
  }
}

// ---- Link encoding: JSON → deflate (when available) → base64url ----

function toB64url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromB64url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(bytes as BodyInit).body!.pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export async function encodeRecap(r: Recap): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(r))
  if (typeof CompressionStream !== 'undefined') return 'z' + toB64url(await pipe(json, new CompressionStream('deflate-raw')))
  return 'j' + toB64url(json)
}

export async function decodeRecap(s: string): Promise<Recap> {
  const bytes = fromB64url(s.slice(1))
  const json = s[0] === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes
  const r = JSON.parse(new TextDecoder().decode(json)) as Recap
  if (r?.v !== 1 || typeof r.year !== 'number' || !Array.isArray(r.perMonth)) throw new Error('Not a recap')
  return r
}
