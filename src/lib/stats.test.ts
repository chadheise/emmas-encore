import { describe, expect, it } from 'vitest'
import { visit } from '../test/fixtures'
import {
  busiestWeek,
  byCategory,
  sortByDateDesc,
  byMonth,
  byPerson,
  byShow,
  byVenue,
  byYear,
  filterVisits,
  hallOfFame,
  longestWeekStreak,
  moneyStats,
  ratingDistribution,
  soloCount,
  summary,
  years,
} from './stats'
import { formatAverage, parseRating, ratingLabel, score } from './rating'

describe('rating', () => {
  it('treats 10+ as 11 for scoring but labels it 10+', () => {
    expect(score({ rating: 10, tenPlus: true })).toBe(11)
    expect(score({ rating: 10, tenPlus: false })).toBe(10)
    expect(ratingLabel({ rating: 10, tenPlus: true })).toBe('10+')
    expect(ratingLabel({ rating: 7.5, tenPlus: false })).toBe('7.5')
    expect(score({ rating: 9.5, tenPlus: false })).toBe(9.5)
  })
  it('formats averages, capping display at 10+', () => {
    expect(formatAverage(11)).toBe('10+')
    expect(formatAverage(10.5)).toBe('10+')
    expect(formatAverage(8)).toBe('8')
    expect(formatAverage(7.25)).toBe('7.3')
    expect(formatAverage(null)).toBe('–')
  })
  it('parses ratings', () => {
    expect(parseRating('10+')).toEqual({ rating: 10, tenPlus: true })
    expect(parseRating('11')).toEqual({ rating: 10, tenPlus: true })
    expect(parseRating('7')).toEqual({ rating: 7, tenPlus: false })
    expect(parseRating('7.5')).toEqual({ rating: 7.5, tenPlus: false })
    expect(parseRating('7,5')).toEqual({ rating: 7.5, tenPlus: false })
    expect(parseRating('7½')).toEqual({ rating: 7.5, tenPlus: false })
    expect(parseRating('8/10')).toEqual({ rating: 8, tenPlus: false })
    expect(parseRating('7.3')).toEqual({ rating: 7.5, tenPlus: false })
    expect(parseRating('10.5')).toBeNull()
    expect(parseRating('0')).toBeNull()
    expect(parseRating('great')).toBeNull()
  })
})

describe('stats', () => {
  const vs = [
    visit({ title: 'Hamlet', rating: 10, tenPlus: true, date: '2025-11-03', pricePaid: 20, priceRetail: 80, people: ['Sophie'] }),
    visit({ title: 'hamlet', rating: 8, date: '2026-01-10', pricePaid: 50, priceRetail: 50, venue: 'the old vic', people: ['Sophie', 'Mum'] }),
    visit({ title: 'Taylor Tomlinson', category: 'Comedy', venue: 'Eventim Apollo', rating: 6, date: '2026-01-12', pricePaid: 0 }),
    visit({ title: 'Gone', deleted: true, date: '2026-01-12' }),
  ]

  it('ignores deleted visits and filters by year/category', () => {
    expect(filterVisits(vs, { year: 'all', category: 'all' })).toHaveLength(3)
    expect(filterVisits(vs, { year: 2026, category: 'all' })).toHaveLength(2)
    expect(filterVisits(vs, { year: 'all', category: 'Comedy' })).toHaveLength(1)
    expect(years(vs)).toEqual([2026, 2025])
  })

  it('summarises with 10+ counted as 11', () => {
    const s = summary(filterVisits(vs, { year: 'all', category: 'all' }))
    expect(s.count).toBe(3)
    expect(s.avgScore).toBeCloseTo((11 + 8 + 6) / 3)
    expect(s.tenPlusCount).toBe(1)
    expect(s.totalPaid).toBe(70)
    expect(s.totalSaved).toBe(60)
    expect(s.venueCount).toBe(2) // "The Old Vic" and "the old vic" are the same place
    expect(s.showCount).toBe(2)
  })

  it('builds an 11-bucket rating distribution', () => {
    const d = ratingDistribution(filterVisits(vs, { year: 'all', category: 'all' }))
    expect(d).toHaveLength(11)
    expect(d[10]).toMatchObject({ label: '10+', count: 1 })
    expect(d[7].count).toBe(1)
    expect(d[5].count).toBe(1)
    const halves = ratingDistribution([visit({ rating: 7.5 }), visit({ rating: 7 }), visit({ rating: 9.5 })])
    expect(halves[6]).toMatchObject({ label: '7', count: 2, halves: 1 })
    expect(halves[8]).toMatchObject({ count: 1, halves: 1 })
  })

  it('groups by year, month, venue, show, person, category', () => {
    const live = filterVisits(vs, { year: 'all', category: 'all' })
    expect(byYear(live).map((y) => [y.year, y.count])).toEqual([
      ['2025', 1],
      ['2026', 2],
    ])
    expect(byMonth(live)[0].count).toBe(2)
    expect(byMonth(live)[10].count).toBe(1)
    const venues = byVenue(live)
    expect(venues[0]).toMatchObject({ count: 2, avg: 9.5 })
    expect(byShow(live)[0]).toMatchObject({ count: 2 })
    expect(byPerson(live)[0]).toMatchObject({ name: 'Sophie', count: 2 })
    expect(byCategory(live).map((c) => c.name)).toEqual(['Theatre', 'Comedy'])
    expect(soloCount(live)).toBe(1)
  })

  it('computes money stats', () => {
    const m = moneyStats(filterVisits(vs, { year: 'all', category: 'all' }))
    expect(m.bargain?.title).toBe('Hamlet')
    expect(m.priciest?.pricePaid).toBe(50)
    expect(m.freebies).toBe(1)
    expect(m.avgPaid).toBeCloseTo(70 / 3)
    expect(m.costPerPoint).toBeCloseTo(70 / 25)
  })

  it('finds hall of fame, busiest week and streaks', () => {
    const live = filterVisits(vs, { year: 'all', category: 'all' })
    expect(hallOfFame(live).map((v) => v.title)).toEqual(['Hamlet'])
    expect(busiestWeek(live)).toEqual({ start: '2026-01-12', count: 1 })
    const run = [visit({ date: '2026-02-02' }), visit({ date: '2026-02-11' }), visit({ date: '2026-02-15' }), visit({ date: '2026-03-20' })]
    expect(longestWeekStreak(run)).toBe(2)
    expect(busiestWeek(run)).toEqual({ start: '2026-02-09', count: 2 })
  })
})

describe('optional date, venue and rating', () => {
  const vs = [
    visit({ title: 'A', date: null, year: 2024, seq: 1, rating: 8, venue: '' }),
    visit({ title: 'B', date: null, year: 2024, seq: 2, rating: null }),
    visit({ title: 'C', date: '2024-05-04', rating: 6 }),
  ]
  it('counts undated shows by year but leaves them out of month stats', () => {
    const s = summary(vs)
    expect(s).toMatchObject({ count: 3, ratedCount: 2, datedCount: 1, venueCount: 1, avgScore: 7 })
    expect(byYear(vs)).toEqual([expect.objectContaining({ year: '2024', count: 3, avg: 7 })])
    expect(byMonth(vs)[4].count).toBe(1)
    expect(byMonth(vs).reduce((n, m) => n + m.count, 0)).toBe(1)
    expect(ratingDistribution(vs).reduce((n, r) => n + r.count, 0)).toBe(2)
    expect(byVenue(vs).map((v) => v.name)).toEqual(['The Old Vic'])
  })
  it('sorts undated shows after the dated ones of their year, in list order', () => {
    expect(sortByDateDesc(vs).map((v) => v.title)).toEqual(['C', 'B', 'A'])
  })
})
