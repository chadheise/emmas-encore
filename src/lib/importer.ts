import type { Visit, VisitInput } from './types'
import { fromCSV, type ImportResult } from './csv'
import { isValidRating } from './rating'
import { normKey } from './format'

/** Parse a CSV/TSV export, pasted spreadsheet cells, or a JSON backup from this app. */
export function parseImport(text: string, filename = ''): ImportResult {
  const trimmed = text.trimStart()
  if (filename.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) return fromJSON(text)
  return fromCSV(text)
}

function fromJSON(text: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { visits: [], errors: ['That file isn’t valid JSON.'] }
  }
  return fromParsed(parsed)
}

/** Same as importing a JSON file, for data that is already parsed. */
export function fromParsed(parsed: unknown): ImportResult {
  // Accepts this app's backup ({ visits }) and the history file format ({ shows }, see data/emma-history.json).
  const obj = parsed as { visits?: unknown; shows?: unknown }
  const arr = (Array.isArray(parsed) ? parsed : (obj?.visits ?? obj?.shows)) as (Partial<Visit> & { order?: number })[] | undefined
  if (!Array.isArray(arr)) return { visits: [], errors: ['No shows found in that file.'] }
  const visits: VisitInput[] = []
  const errors: string[] = []
  arr.forEach((v, i) => {
    if (v.deleted) return
    const date = typeof v.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.date) ? v.date : null
    const year = date ? Number(date.slice(0, 4)) : Number(v.year)
    const rating = v.tenPlus ? 10 : v.rating == null ? null : Number(v.rating)
    if (!v.title || !Number.isInteger(year) || year < 1900 || year > 2200 || (rating != null && !isValidRating(rating))) {
      errors.push(`Entry ${i + 1}${v.title ? ` (${v.title})` : ''}: needs a title, a year and, if rated, a valid rating.`)
      return
    }
    const seq = v.seq ?? v.order
    visits.push({
      title: v.title,
      venue: v.venue ?? '',
      year,
      date,
      ...(date || seq == null ? {} : { seq }),
      category: v.category === 'Musical' ? 'Theatre' : (v.category ?? 'Theatre'),
      time: v.time ?? null,
      rating,
      tenPlus: !!v.tenPlus,
      pricePaid: v.pricePaid ?? null,
      priceRetail: v.priceRetail ?? null,
      seat: v.seat ?? '',
      people: v.people ?? [],
      notes: v.notes ?? '',
      favourite: !!v.favourite,
      ...extras(v),
    })
  })
  return { visits, errors }
}

/** The optional fields (status, format, tags, sub-scores…), copied only when present and well-formed. */
export const EXTRA_FIELDS = [
  'status',
  'closingDate',
  'format',
  'origin',
  'tags',
  'ticketSource',
  'subScores',
  'runtime',
  'performer',
  'tour',
  'support',
  'cast',
  'understudy',
  'wip',
  'setlist',
  'recorded',
] as const

function extras(v: Partial<Visit>): Partial<VisitInput> {
  const out: Record<string, unknown> = {}
  const str = (x: unknown) => typeof x === 'string' && x.trim() !== ''
  for (const f of EXTRA_FIELDS) {
    const x = v[f]
    if (x == null) continue
    if (f === 'origin' || f === 'tags') {
      if (Array.isArray(x) && x.length) out[f] = x.filter(str)
    } else if (f === 'subScores') {
      const entries = Object.entries(x as object).filter(([, n]) => typeof n === 'number' && isValidRating(n))
      if (entries.length) out[f] = Object.fromEntries(entries)
    } else if (f === 'runtime') {
      if (typeof x === 'number' && x > 0) out[f] = x
    } else if (f === 'understudy' || f === 'wip' || f === 'recorded') {
      if (x === true) out[f] = true
    } else if (f === 'status') {
      if (x === 'booked' || x === 'wishlist') out[f] = x
    } else if (str(x)) out[f] = x
  }
  return out as Partial<VisitInput>
}

/** Identity for de-duplicating imports: when (date, or year + list position), show and venue. */
export const visitKey = (v: Pick<Visit, 'year' | 'date' | 'seq' | 'title' | 'venue'>) =>
  `${v.date ?? `${v.year}#${v.seq ?? ''}`}|${normKey(v.title)}|${normKey(v.venue)}`
