import { describe, expect, it } from 'vitest'
import { visit } from '../test/fixtures'
import { buildRecap, busiestMonth, decodeRecap, encodeRecap } from './recap'

const diary = [
  visit({ title: 'Hamlet', date: '2026-01-10', rating: 10, tenPlus: true, people: ['Sophie'], pricePaid: 20, priceRetail: 60, time: 'matinee' }),
  visit({ title: 'Hamlet', date: '2026-03-02', rating: 8.5, people: ['Sophie', 'Mum'], pricePaid: 50 }),
  visit({ title: 'Mitski', category: 'Music', venue: 'Royal Albert Hall', date: '2026-03-20', rating: 9 }),
  visit({ title: 'Old show', date: '2025-12-31', rating: 5 }),
  visit({ title: 'Gone', date: '2026-02-01', deleted: true }),
]

describe('recap', () => {
  it('summarises one year only', () => {
    const r = buildRecap(diary, 2026, { name: 'Emma', includeMoney: true, includePeople: true }, new Date(2026, 11, 31))!
    expect(r).toMatchObject({ name: 'Emma', year: 2026, count: 3, productions: 2, venues: 2, tenPlus: 1, matinees: 1, solo: 1, days: 365 })
    expect(r.top[0]).toMatchObject({ t: 'Hamlet', r: '10+' })
    expect(r.top.map((t) => t.t)).toEqual(['Hamlet', 'Mitski'])
    expect(r.buddies?.[0]).toEqual({ n: 'Sophie', c: 2 })
    expect(r.money).toMatchObject({ spent: 70, saved: 40 })
    expect(r.rewatch).toEqual({ t: 'Hamlet', c: 2 })
    expect(r.first.t).toBe('Hamlet')
    expect(r.last.t).toBe('Mitski')
    expect(busiestMonth(r)).toEqual({ month: 'March', n: 2 })
    expect(buildRecap(diary, 2024, { name: '', includeMoney: true, includePeople: true })).toBeNull()
  })

  it('leaves out names and money when asked', () => {
    const r = buildRecap(diary, 2026, { name: '', includeMoney: false, includePeople: false })!
    expect(r.buddies).toBeUndefined()
    expect(r.money).toBeUndefined()
    expect(JSON.stringify(r)).not.toContain('Sophie')
  })

  it('round-trips through a link', async () => {
    const r = buildRecap(diary, 2026, { name: 'Zoë', includeMoney: true, includePeople: true })!
    const code = await encodeRecap(r)
    expect(code).toMatch(/^[zj][A-Za-z0-9_-]+$/)
    expect(await decodeRecap(code)).toEqual(r)
    await expect(decodeRecap('jbm9wZQ')).rejects.toThrow()
  })
})

describe('recap hall of fame', () => {
  it('groups repeat 10+ nights by show', () => {
    const r = buildRecap(
      [
        visit({ title: 'Hamlet', date: '2026-01-01', tenPlus: true, rating: 10 }),
        visit({ title: 'hamlet', date: '2026-02-01', tenPlus: true, rating: 10 }),
        visit({ title: 'Wicked', date: '2026-03-01', tenPlus: true, rating: 10 }),
      ],
      2026,
      { name: '', includeMoney: false, includePeople: false },
    )!
    expect(r.tenPlus).toBe(3)
    expect(r.fame.map((f) => [f.t.toLowerCase(), f.n])).toEqual([
      ['wicked', 1],
      ['hamlet', 2],
    ])
  })
})
