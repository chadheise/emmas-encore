import type { Visit } from './types'
import { daysUntil } from './format'

export const booked = (plans: Visit[]) => plans.filter((v) => v.status === 'booked').sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
export const wishlist = (plans: Visit[]) =>
  plans
    .filter((v) => v.status === 'wishlist')
    .sort((a, b) => (a.closingDate ?? '9999').localeCompare(b.closingDate ?? '9999') || a.createdAt.localeCompare(b.createdAt))

/** Roughly when the curtain comes down: 5pm for a matinee, 10pm for an evening show. */
function curtainDown(v: Visit): number {
  return v.time === 'matinee' ? 17 : 22
}

/** A booked show is over (so ready for "How was it?") once its day has passed, or tonight after curtain down. */
export function isOver(v: Visit, now = new Date()): boolean {
  if (v.status !== 'booked' || !v.date) return false
  const d = daysUntil(v.date, now)
  return d < 0 || (d === 0 && now.getHours() >= curtainDown(v))
}

/** Booked shows waiting for a rating, oldest first. */
export const dueToRate = (plans: Visit[], now = new Date()) => booked(plans).filter((v) => isOver(v, now))

/** Booked for today and not over yet. */
export const tonight = (plans: Visit[], now = new Date()) => booked(plans).filter((v) => v.date && daysUntil(v.date, now) === 0 && !isOver(v, now))

export const comingUp = (plans: Visit[], now = new Date()) => booked(plans).filter((v) => !isOver(v, now))

/** Wishlist shows that close within two weeks (and haven't closed yet). */
export const closingSoon = (plans: Visit[], now = new Date(), days = 14) =>
  wishlist(plans).filter((v) => v.closingDate && daysUntil(v.closingDate, now) >= 0 && daysUntil(v.closingDate, now) <= days)

export const upcomingSpend = (plans: Visit[], now = new Date()) => comingUp(plans, now).reduce((s, v) => s + (v.pricePaid ?? 0), 0)

/** "Tonight", "Tomorrow", "In 3 days", "Sat 14 Mar". */
export function countdown(iso: string, now = new Date()): string {
  const d = daysUntil(iso, now)
  if (d === 0) return 'Tonight'
  if (d === 1) return 'Tomorrow'
  if (d === -1) return 'Last night'
  if (d < 0) return `${-d} days ago`
  if (d < 7) return `In ${d} days`
  if (d < 14) return 'Next week'
  return `In ${Math.round(d / 7)} weeks`
}
