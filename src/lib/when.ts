import type { Visit } from './types'
import { formatDate } from './format'

type When = Pick<Visit, 'year' | 'date' | 'seq'>

export const isDated = <T extends When>(v: T): v is T & { date: string } => !!v.date

/**
 * Chronological sort key. Shows without an exact date sort before 1 January of their year
 * (so, newest-first, they sit at the end of that year), ordered by their position in her list.
 */
export function sortKey(v: When): string {
  return v.date ?? `${v.year}-00-00#${String(v.seq ?? 0).padStart(5, '0')}`
}

export function compareDesc(a: When & { createdAt: string }, b: When & { createdAt: string }): number {
  return sortKey(b).localeCompare(sortKey(a)) || b.createdAt.localeCompare(a.createdAt)
}

/** "14 Mar 2026", or just "2026" when there's no exact date. */
export function whenLabel(v: When, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
  return v.date ? formatDate(v.date, opts) : String(v.year)
}

export function yearOfDate(iso: string): number {
  return Number(iso.slice(0, 4))
}
