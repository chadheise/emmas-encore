import { describe, expect, it } from 'vitest'
import { visit } from '../test/fixtures'
import {
  afterBadShows,
  byFormat,
  byVenueGroup,
  criticProfile,
  goalProgress,
  moneyTotals,
  onThisDay,
  pace,
  priceVsRating,
  records,
  rewatchTracker,
  theatreBingo,
  venueLeague,
} from './insights'

describe('personal patterns', () => {
  it('profiles her as a critic, year by year', () => {
    const vs = [
      visit({ rating: 4, date: '2025-02-01' }),
      visit({ rating: 6, date: '2025-02-10' }),
      visit({ rating: 9, date: '2026-01-05' }),
      visit({ tenPlus: true, rating: 10, date: '2026-01-06' }),
    ]
    const c = criticProfile(vs)
    expect(c.avg).toBe(7.5)
    expect(c.perYear.map((y) => y.year)).toEqual(['2025', '2026'])
    expect(c.harshestMonth).toMatchObject({ label: 'February 2025', avg: 5 })
    expect(c.generousShare).toBe(0.5)
  })

  it('compares musicals with plays and the West End with the fringe', () => {
    const vs = [
      visit({ format: 'Musical', rating: 9, pricePaid: 30, venue: 'Savoy Theatre' }),
      visit({ format: 'Musical', rating: 8, pricePaid: 20, venue: 'Savoy Theatre' }),
      visit({ format: 'Play', rating: 6, pricePaid: 10, venue: 'Southwark Playhouse' }),
    ]
    expect(byFormat(vs)[0]).toMatchObject({ name: 'Musical', count: 2, avg: 8.5, avgPrice: 25 })
    expect(byVenueGroup(vs).map((g) => g.name)).toEqual(['West End', 'Off-West End & fringe'])
  })

  it('ranks venues and finds the best value', () => {
    const vs = [
      visit({ venue: 'The Old Vic', rating: 8, pricePaid: 20 }),
      visit({ venue: 'The Old Vic', rating: 8, pricePaid: 20 }),
      visit({ venue: 'Kiln Theatre', rating: 7, pricePaid: 10 }),
      visit({ venue: 'Kiln Theatre', rating: 7, pricePaid: 10 }),
      visit({ venue: 'Once Only', rating: 10 }),
    ]
    const l = venueLeague(vs)
    expect(l.rows.map((r) => r.name)).toEqual(['The Old Vic', 'Kiln Theatre'])
    expect(l.bestValue?.name).toBe('Kiln Theatre')
  })

  it('ticks off West End theatres', () => {
    const b = theatreBingo([visit({ venue: 'Duke of Yorks Theatre' }), visit({ venue: 'National Theatre – Olivier' })])
    expect(b.westEndDone).toBe(1)
    expect(b.ntDone).toBe(1)
  })

  it('tracks rewatches and what follows a bad night', () => {
    const vs = [
      visit({ title: 'Showstopper', rating: 8.5, date: '2026-01-01' }),
      visit({ title: 'Flop', rating: 3, date: '2026-01-02' }),
      visit({ title: 'Joy', rating: 9, date: '2026-01-03' }),
      visit({ title: 'Showstopper', rating: 10, date: '2026-02-01' }),
    ]
    expect(rewatchTracker(vs)[0]).toMatchObject({ name: 'Showstopper', first: 8.5, last: 10, change: 1.5 })
    const a = afterBadShows(vs)
    expect(a.pairs).toHaveLength(1)
    expect(a.nextAvg).toBe(9)
    expect(a.bounceBacks).toBe(1)
  })
})

describe('money', () => {
  it('answers whether pricier seats were better', () => {
    const vs = [10, 20, 30, 40].map((p, i) => visit({ pricePaid: p, rating: 5 + i }))
    const r = priceVsRating(vs)
    expect(r.r).toBeCloseTo(1)
    expect(r.answer).toMatch(/^Yes/)
  })

  it('works out totals, cost per 10+ and per hour', () => {
    const vs = [visit({ pricePaid: 20, runtime: 120, tenPlus: true, rating: 10 }), visit({ pricePaid: 40, runtime: 120 }), visit({ pricePaid: null })]
    const t = moneyTotals(vs)
    expect(t).toMatchObject({ total: 60, perShow: 30, perTenPlus: 60, hours: 4, perHourOverall: 15 })
    expect(t.cheapestHour?.perHour).toBe(10)
  })
})

describe('over time', () => {
  const today = new Date(2026, 5, 30)
  it('compares this year with last year so far, spreading undated shows evenly', () => {
    const vs = [
      visit({ date: '2026-01-10' }),
      visit({ date: '2026-03-01' }),
      visit({ date: '2026-06-01' }),
      ...[1, 2, 3, 4].map((seq) => visit({ date: null, year: 2025, seq })),
    ]
    const p = pace(vs, today)
    expect(p.soFar).toBe(3)
    expect(p.lastSoFar).toBe(2)
    expect(p.ahead).toBe(1)
    expect(p.lastEstimated).toBe(true)
  })

  it('finds records and goal progress', () => {
    const vs = [visit({ date: '2026-01-01' }), visit({ date: '2026-01-01', title: 'Matinee' }), visit({ date: '2026-03-01' })]
    const r = records(vs)
    expect(r.doubles).toHaveLength(1)
    expect(r.longestGap?.days).toBe(59)
    const g = goalProgress(vs, 6, today)
    expect(g).toMatchObject({ n: 3, goal: 6, pct: 0.5 })
    expect(g.projected).toBe(6)
  })

  it('remembers what she saw on this day in earlier years', () => {
    expect(onThisDay([visit({ date: '2025-06-30', title: 'Then' }), visit({ date: '2026-06-30' })], today).map((v) => v.title)).toEqual(['Then'])
  })
})
