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
  const arr = (Array.isArray(parsed) ? parsed : (parsed as { visits?: unknown })?.visits) as Partial<Visit>[] | undefined
  if (!Array.isArray(arr)) return { visits: [], errors: ['No shows found in that backup.'] }
  const visits: VisitInput[] = []
  const errors: string[] = []
  arr.forEach((v, i) => {
    if (v.deleted) return
    if (!v.title || !v.venue || !v.date || !(v.tenPlus || isValidRating(Number(v.rating)))) {
      errors.push(`Entry ${i + 1}: missing title, venue, date or a valid rating.`)
      return
    }
    visits.push({
      title: v.title,
      venue: v.venue,
      date: v.date,
      category: v.category === 'Musical' ? 'Theatre' : (v.category ?? 'Theatre'),
      time: v.time ?? null,
      rating: v.tenPlus ? 10 : Number(v.rating),
      tenPlus: !!v.tenPlus,
      pricePaid: v.pricePaid ?? null,
      priceRetail: v.priceRetail ?? null,
      seat: v.seat ?? '',
      people: v.people ?? [],
      notes: v.notes ?? '',
      favourite: !!v.favourite,
    })
  })
  return { visits, errors }
}

export const visitKey = (v: { date: string; title: string; venue: string }) => `${v.date}|${normKey(v.title)}|${normKey(v.venue)}`
