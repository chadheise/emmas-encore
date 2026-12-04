import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isValidRating } from './rating'
import { DEFAULT_CATEGORIES } from './categories'

const file = JSON.parse(readFileSync(resolve(process.cwd(), 'data/emma-history.json'), 'utf8'))

describe('data/emma-history.json', () => {
  it('has well-formed entries', () => {
    for (const s of file.shows) {
      expect(s.title, s.original).toBeTruthy()
      expect(DEFAULT_CATEGORIES, s.original).toContain(s.category)
      if (s.rating !== null) expect(isValidRating(s.rating), s.original).toBe(true)
      if (s.tenPlus) expect(s.rating).toBe(10)
      for (const p of [s.pricePaid, s.priceRetail]) if (p !== null) expect(p, s.original).toBeGreaterThanOrEqual(0)
    }
  })

  it('lists every show counted per year', () => {
    for (const y of file.years) expect(file.shows.filter((s: { year: number }) => s.year === y.year)).toHaveLength(y.listedCount)
  })
})
