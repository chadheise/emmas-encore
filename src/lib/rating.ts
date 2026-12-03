import type { Visit } from './types'

/** Numeric score used for sorting and averaging. 10+ counts as 11. */
export function score(v: Pick<Visit, 'rating' | 'tenPlus'>): number {
  return v.tenPlus ? 11 : v.rating
}

export function ratingLabel(v: Pick<Visit, 'rating' | 'tenPlus'>): string {
  return v.tenPlus ? '10+' : String(v.rating)
}

/** Format an average score; anything above 10 is shown as "10+". */
export function formatAverage(avg: number | null): string {
  if (avg == null || Number.isNaN(avg)) return '–'
  if (avg > 10) return '10+'
  return avg.toFixed(1).replace(/\.0$/, '')
}

export const RATING_STEPS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '10+'] as const

export function parseRating(raw: string): { rating: number; tenPlus: boolean } | null {
  const s = raw.trim()
  if (/^10\s*\+$/.test(s) || s === '11') return { rating: 10, tenPlus: true }
  const n = Number(s)
  if (!Number.isFinite(n)) return null
  const r = Math.round(n)
  if (r < 1 || r > 10) return null
  return { rating: r, tenPlus: false }
}
