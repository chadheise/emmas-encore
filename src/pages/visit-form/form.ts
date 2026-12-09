/**
 * The show form's logic, kept free of React so it can be tested: the form's starting state, checking it,
 * and turning it into a show to save.
 */
import type { SubScores, TimeOfDay, Visit, VisitInput, VisitStatus } from '../../lib/types'
import { fieldsFor } from '../../lib/kinds'
import { showDayISO, todayISO } from '../../lib/format'

export type When = 'tonight' | 'lastnight' | 'date' | 'year'

/** Everything on the form, as typed: numbers stay as text until the form is saved. */
export interface FormState {
  status: VisitStatus
  title: string
  venue: string
  category: string
  format: string
  when: When
  date: string
  year: string
  closingDate: string
  time: TimeOfDay | null
  rating: number | null
  tenPlus: boolean
  pricePaid: string
  priceRetail: string
  ticketSource: string
  seat: string
  people: string[]
  notes: string
  favourite: boolean
  origin: string[]
  tags: string[]
  runtime: string
  subScores: SubScores
  performer: string
  tour: string
  support: string
  cast: string
  setlist: string
  understudy: boolean
  wip: boolean
  recorded: boolean
}

export type FormErrors = Partial<Record<'title' | 'date' | 'year' | 'category' | 'pricePaid' | 'priceRetail' | 'runtime', string>>

/** "£45.50", "45,00" or "" → 45.5, 45 or null. Text that isn't a number gives NaN, which `validate` reports. */
export function toMoney(s: string): number | null {
  const t = s.replace(/[£,\s]/g, '')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

/** The `?status=` in the address, if it's a real status. */
export const statusParam = (s: string | null): VisitStatus | null => (s === 'booked' || s === 'wishlist' || s === 'seen' ? s : null)

/** A blank form. A show logged in the evening defaults to Tonight, evening performance. */
export function emptyForm(status: VisitStatus, { title = '', category = 'Theatre', now = new Date() } = {}): FormState {
  const hour = now.getHours()
  return {
    status,
    title,
    venue: '',
    category,
    format: '',
    when: status === 'seen' ? 'tonight' : 'date',
    date: status === 'booked' ? '' : showDayISO(0, now),
    year: String(now.getFullYear()),
    closingDate: '',
    time: hour < 17 && hour >= 5 ? null : 'evening',
    rating: null,
    tenPlus: false,
    pricePaid: '',
    priceRetail: '',
    ticketSource: '',
    seat: '',
    people: [],
    notes: '',
    favourite: false,
    origin: [],
    tags: [],
    runtime: '',
    subScores: {},
    performer: '',
    tour: '',
    support: '',
    cast: '',
    setlist: '',
    understudy: false,
    wip: false,
    recorded: false,
  }
}

/** The form for editing a saved show, possibly moving it to another status (e.g. "Booked it" from the wishlist). */
export function formFromVisit(v: Visit, status: VisitStatus, now = new Date()): FormState {
  const date = v.date ?? ''
  return {
    ...emptyForm(status, { now }),
    ...v,
    status,
    format: v.format ?? '',
    when: !date
      ? status === 'seen'
        ? 'year'
        : 'date'
      : date === showDayISO(0, now)
        ? 'tonight'
        : date === showDayISO(-1, now)
          ? 'lastnight'
          : 'date',
    date: date || (status === 'booked' ? todayISO() : ''),
    year: String(v.year),
    closingDate: v.closingDate ?? '',
    pricePaid: v.pricePaid?.toString() ?? '',
    priceRetail: v.priceRetail?.toString() ?? '',
    ticketSource: v.ticketSource ?? '',
    origin: v.origin ?? [],
    tags: v.tags ?? [],
    runtime: v.runtime?.toString() ?? '',
    subScores: v.subScores ?? {},
    performer: v.performer ?? '',
    tour: v.tour ?? '',
    support: v.support ?? '',
    cast: v.cast ?? '',
    setlist: v.setlist ?? '',
    understudy: !!v.understudy,
    wip: !!v.wip,
    recorded: !!v.recorded,
  }
}

/** Whether a saved show has any of the details tucked under "More details", so the form opens them. */
export const hasMoreDetails = (v: Visit) =>
  !!(v.pricePaid != null || v.priceRetail != null || v.seat || v.people.length || v.notes || v.tags?.length || v.ticketSource)

/** Changes to the form when "Tonight", "Last night", "Pick date" or "Just the year" is chosen. */
export function chooseWhen(s: FormState, w: When, now = new Date()): FormState {
  return {
    ...s,
    when: w,
    date: w === 'tonight' ? showDayISO(0, now) : w === 'lastnight' ? showDayISO(-1, now) : w === 'date' ? s.date || todayISO() : s.date,
    year: w === 'year' && s.date ? s.date.slice(0, 4) : s.year,
    time: w === 'tonight' || w === 'lastnight' ? (s.time ?? 'evening') : s.time,
  }
}

/** What's wrong with the form, in her words. Empty when it can be saved. */
export function validate(f: FormState): FormErrors {
  const errs: FormErrors = {}
  const seen = f.status === 'seen'
  const wish = f.status === 'wishlist'
  if (!f.title.trim()) errs.title = 'What did you see?'
  const year = Number(f.year)
  const dated = !wish && f.when !== 'year'
  if (f.status === 'booked' && !f.date) errs.date = 'When is it?'
  else if (dated && !f.date) errs.date = 'Pick a date, or switch to “Just the year”'
  if (seen && f.when === 'year' && !(Number.isInteger(year) && year >= 1900 && year <= 2200)) errs.year = 'Enter a year like 2024'
  if (!f.category.trim()) errs.category = 'Pick a category'
  const paid = toMoney(f.pricePaid)
  const retail = toMoney(f.priceRetail)
  if (paid != null && (Number.isNaN(paid) || paid < 0)) errs.pricePaid = 'Enter an amount like 45 or 45.50'
  if (retail != null && (Number.isNaN(retail) || retail < 0)) errs.priceRetail = 'Enter an amount like 45 or 45.50'
  const runtime = f.runtime ? Number(f.runtime) : null
  if (runtime != null && !(runtime > 0 && runtime < 600)) errs.runtime = 'Minutes, e.g. 150'
  return errs
}

/** The show to save from a valid form. Fields that don't apply to its status or category are left out. */
export function toInput(f: FormState, now = new Date()): VisitInput {
  const seen = f.status === 'seen'
  const wish = f.status === 'wishlist'
  const dated = !wish && f.when !== 'year'
  const date = dated ? f.date : null
  const kind = fieldsFor(f.category)
  return {
    title: f.title.trim(),
    venue: f.venue.trim(),
    category: f.category.trim(),
    year: date ? Number(date.slice(0, 4)) : wish ? now.getFullYear() : Number(f.year),
    date,
    time: wish ? null : f.time,
    rating: seen ? (f.tenPlus ? 10 : f.rating) : null,
    tenPlus: seen && f.tenPlus,
    pricePaid: toMoney(f.pricePaid),
    priceRetail: toMoney(f.priceRetail),
    seat: f.seat.trim(),
    people: f.people,
    notes: f.notes.trim(),
    favourite: seen && f.favourite,
    status: seen ? undefined : f.status,
    closingDate: wish && f.closingDate ? f.closingDate : undefined,
    format: f.format.trim() || undefined,
    origin: f.origin.length ? f.origin : undefined,
    tags: f.tags.length ? f.tags : undefined,
    ticketSource: f.ticketSource || undefined,
    runtime: f.runtime ? Number(f.runtime) : null,
    subScores: seen && Object.keys(f.subScores).length ? f.subScores : undefined,
    ...Object.fromEntries(kind.text.map(({ key }) => [key, f[key].trim() || undefined])),
    ...Object.fromEntries(kind.toggles.map(({ key }) => [key, f[key] || undefined])),
  }
}
