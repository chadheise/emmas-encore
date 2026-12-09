import type { Visit } from './types'

/** Numeric score used for sorting and averaging. 10+ counts as 11. Half points (e.g. 7.5) are kept. Null if unrated. */
export function score(v: Pick<Visit, 'rating' | 'tenPlus'>): number | null {
  return v.tenPlus ? 11 : v.rating
}

export const isRated = (v: Pick<Visit, 'rating' | 'tenPlus'>) => v.tenPlus || v.rating != null

/** Scores of the rated visits only. */
export function scores(vs: Pick<Visit, 'rating' | 'tenPlus'>[]): number[] {
  return vs.map(score).filter((n): n is number => n != null)
}

export function formatRating(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export function ratingLabel(v: Pick<Visit, 'rating' | 'tenPlus'>): string {
  return v.tenPlus ? '10+' : v.rating == null ? '–' : formatRating(v.rating)
}

/** Format an average score; anything above 10 is shown as "10+". */
export function formatAverage(avg: number | null): string {
  if (avg == null || Number.isNaN(avg)) return '–'
  if (avg > 10) return '10+'
  return avg.toFixed(1).replace(/\.0$/, '')
}

/** Valid ratings: 1, 1.5, 2 … 9.5, 10, and 10+ (stored as 10 with tenPlus). */
export function isValidRating(n: number): boolean {
  return n >= 1 && n <= 10 && Number.isInteger(n * 2)
}

/**
 * Lenient parser for imported ratings: "8", "7.5", "7,5", "7½", "8/10", "10+", "11".
 * Values are rounded to the nearest half point.
 */
export function parseRating(raw: string): { rating: number; tenPlus: boolean } | null {
  const s = raw
    .trim()
    .replace(/\s*\/\s*10$/, '')
    .replace(',', '.')
    .replace('½', '.5')
  if (/^10\s*\++$/.test(s) || s === '11') return { rating: 10, tenPlus: true }
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  const r = Math.round(Number(s) * 2) / 2
  return isValidRating(r) ? { rating: r, tenPlus: false } : null
}
