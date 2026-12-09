import type { Visit, VisitInput } from './types'
import { ratingLabel, parseRating } from './rating'
import { toISO } from './format'
import { normaliseCategory } from './categories'

const COLUMNS = [
  'year',
  'date',
  'title',
  'category',
  'venue',
  'rating',
  'time',
  'price_paid',
  'price_retail',
  'seat',
  'with',
  'notes',
  'favourite',
  'format',
  'origin',
  'tags',
  'ticket_source',
  'runtime',
  'performer',
  'cast',
] as const

function esc(v: string): string {
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

export function toCSV(visits: Visit[]): string {
  const rows = visits.map((v) =>
    [
      v.year,
      v.date ?? '',
      v.title,
      v.category,
      v.venue,
      v.tenPlus || v.rating != null ? ratingLabel(v) : '',
      v.time ?? '',
      v.pricePaid?.toFixed(2) ?? '',
      v.priceRetail?.toFixed(2) ?? '',
      v.seat,
      v.people.join('; '),
      v.notes,
      v.favourite ? 'yes' : '',
      v.format ?? '',
      (v.origin ?? []).join('; '),
      (v.tags ?? []).join('; '),
      v.ticketSource ?? '',
      v.runtime ?? '',
      v.performer ?? '',
      v.cast ?? '',
    ]
      .map((x) => esc(String(x)))
      .join(','),
  )
  return [COLUMNS.join(','), ...rows].join('\r\n') + '\r\n'
}

/** Pick the delimiter from the header line: tab (pasted from a spreadsheet), semicolon (European Excel) or comma. */
export function detectDelimiter(text: string): string {
  const head = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? ''
  const count = (c: string) => head.split(c).length - 1
  if (count('\t') > 0) return '\t'
  return count(';') > count(',') ? ';' : ','
}

/** RFC 4180-ish parser: quoted fields, escaped quotes, CRLF/LF, newlines inside quotes. */
export function parseCSV(text: string, delimiter = detectDelimiter(text)): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === delimiter) {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((x) => x.trim() !== ''))
}

const ALIASES: Record<string, string[]> = {
  date: ['date', 'when', 'performance date', 'show date'],
  year: ['year', 'yr', 'season'],
  title: ['title', 'show', 'name', 'production', 'performance', 'show title'],
  category: ['category', 'type', 'genre', 'kind'],
  venue: ['venue', 'theatre', 'theater', 'location', 'place'],
  rating: ['rating', 'score', 'stars', 'mark'],
  time: ['time', 'time of day', 'performance'],
  price_paid: ['price_paid', 'price paid', 'paid', 'price', 'cost', 'ticket price', 'purchase price'],
  price_retail: ['price_retail', 'price retail', 'retail', 'retail price', 'face value', 'full price'],
  seat: ['seat', 'seat location', 'seats', 'seat number'],
  with: ['with', 'people', 'attended with', 'companions', 'who', 'friends'],
  notes: ['notes', 'note', 'comments', 'review', 'thoughts'],
  favourite: ['favourite', 'favorite', 'fav', 'star'],
  format: ['format', 'subtype', 'sub-category', 'subcategory'],
  origin: ['origin'],
  tags: ['tags', 'tag', 'labels'],
  ticket_source: ['ticket_source', 'ticket source', 'source', 'how booked', 'got it via'],
  runtime: ['runtime', 'running time', 'length', 'duration'],
  performer: ['performer', 'artist', 'comedian', 'company', 'band'],
  cast: ['cast'],
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function valid(y: number, m: number, d: number): string | null {
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? toISO(dt) : null
}

/** Dates as people actually type them: 2026-03-14, 14/03/2026, 14.3.26, 14 Mar 2026, Saturday 14th March 2026, March 14, 2026. */
export function parseDateCell(s: string): string | null {
  const t = s
    .trim()
    .toLowerCase()
    .replace(/(\d)(st|nd|rd|th)\b/g, '$1')
    .replace(/,/g, ' ')
    .replace(/\s+/g, ' ')
  if (!t) return null
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return valid(+m[1], +m[2], +m[3])
  // UK order: day first
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/)
  if (m) return valid(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1])
  const mon = (w: string) => MONTHS.indexOf(w.slice(0, 3)) + 1
  m = t.match(/^(?:[a-z]+ )?(\d{1,2}) ([a-z]+) (\d{2,4})$/)
  if (m && mon(m[2])) return valid(+m[3] < 100 ? 2000 + +m[3] : +m[3], mon(m[2]), +m[1])
  m = t.match(/^(?:[a-z]+ )?([a-z]+) (\d{1,2}) (\d{4})$/)
  if (m && mon(m[1])) return valid(+m[3], mon(m[1]), +m[2])
  // Excel serial day number (e.g. 46095), if a raw value slipped through
  if (/^\d{5}$/.test(t) && +t > 30000 && +t < 70000) return toISO(new Date(Date.UTC(1899, 11, 30) + +t * 86400000 + 43200000))
  return null
}

function parseMoney(s: string): number | null {
  const t = s.replace(/[£$,\s]/g, '')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null
}

const list = (s: string) =>
  s
    .split(/[;|,]/)
    .map((x) => x.trim())
    .filter(Boolean)

/** Drop empty optional fields so imported rows look like hand-entered ones. */
function optional(o: Partial<VisitInput>): Partial<VisitInput> {
  return Object.fromEntries(Object.entries(o).filter(([, x]) => x != null && x !== '' && !(Array.isArray(x) && !x.length))) as Partial<VisitInput>
}

export interface ImportResult {
  visits: VisitInput[]
  errors: string[]
}

export function fromCSV(text: string, defaultCategory = 'Theatre'): ImportResult {
  const rows = parseCSV(text)
  if (rows.length < 2) return { visits: [], errors: ['The file has no data rows.'] }
  const header = rows[0].map((h) => h.trim().toLowerCase())
  const col: Partial<Record<string, number>> = {}
  for (const [key, names] of Object.entries(ALIASES)) {
    const i = header.findIndex((h) => names.includes(h))
    if (i >= 0 && !Object.values(col).includes(i)) col[key] = i
  }
  const missing = ['title'].filter((k) => col[k] == null)
  if (col.date == null && col.year == null) missing.push('date or year')
  if (missing.length) return { visits: [], errors: [`Missing column(s): ${missing.join(', ')}.`] }

  const visits: VisitInput[] = []
  const errors: string[] = []
  const seqByYear = new Map<number, number>()
  rows.slice(1).forEach((r, idx) => {
    const line = idx + 2
    const get = (k: string) => (col[k] != null ? (r[col[k]!] ?? '').trim() : '')
    const title = get('title')
    if (!title) return void errors.push(`Row ${line}: missing title.`)
    // When: an exact date is optional; a year on its own is enough.
    const rawDate = get('date')
    const date = rawDate ? parseDateCell(rawDate) : null
    const rawYear = get('year') || (/^\d{4}$/.test(rawDate) ? rawDate : '')
    if (rawDate && !date && !/^\d{4}$/.test(rawDate)) return void errors.push(`Row ${line}: couldn’t read date “${rawDate}”.`)
    const year = date ? Number(date.slice(0, 4)) : /^\d{4}$/.test(rawYear) ? Number(rawYear) : null
    if (!year) return void errors.push(`Row ${line}: needs a year or a date.`)
    // Rating is optional, but if present it must make sense.
    const rawRating = get('rating')
    const rating = rawRating ? parseRating(rawRating) : { rating: null, tenPlus: false }
    if (!rating) return void errors.push(`Row ${line}: rating “${rawRating}” should be 1–10 (halves like 7.5 are fine) or 10+.`)
    const seq = (seqByYear.get(year) ?? 0) + 1
    seqByYear.set(year, seq)
    const time = get('time').toLowerCase()
    visits.push({
      title,
      venue: get('venue'),
      year,
      date,
      ...(date ? {} : { seq }),
      ...rating,
      category: normaliseCategory(get('category'), defaultCategory),
      time: time.startsWith('mat') ? 'matinee' : time.startsWith('eve') ? 'evening' : null,
      pricePaid: parseMoney(get('price_paid')),
      priceRetail: parseMoney(get('price_retail')),
      seat: get('seat'),
      people: get('with')
        .split(/[;|]|,(?=\s*\S)/)
        .map((p) => p.trim())
        .filter(Boolean),
      notes: get('notes'),
      favourite: /^(y|yes|true|1|★|\*)$/i.test(get('favourite')),
      ...optional({
        format: get('format'),
        origin: list(get('origin')),
        tags: list(get('tags')),
        ticketSource: get('ticket_source'),
        runtime: Number(get('runtime').replace(/\D/g, '')) || null,
        performer: get('performer'),
        cast: get('cast'),
      }),
    })
  })
  return { visits, errors }
}
