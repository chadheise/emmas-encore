import type { Visit } from '../lib/types'

let n = 0
export function visit(p: Partial<Visit> = {}): Visit {
  n++
  return {
    id: `v${n}`,
    title: 'Hamlet',
    category: 'Theatre',
    venue: 'The Old Vic',
    date: '2026-03-14',
    time: 'evening',
    rating: 8,
    tenPlus: false,
    pricePaid: null,
    priceRetail: null,
    seat: '',
    people: [],
    notes: '',
    favourite: false,
    createdAt: '2026-03-14T22:00:00.000Z',
    updatedAt: '2026-03-14T22:00:00.000Z',
    ...p,
    // Keep year consistent with the date unless a test sets it explicitly.
    year: p.year ?? (p.date === null ? 2026 : Number((p.date ?? '2026-03-14').slice(0, 4))),
  }
}
