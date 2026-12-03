import { describe, expect, it } from 'vitest'
import { fromCSV, parseCSV, toCSV } from './csv'
import { visit } from '../test/fixtures'

describe('csv', () => {
  it('parses quoted fields, escaped quotes and embedded newlines', () => {
    expect(parseCSV('a,b\r\n"x, y","he said ""wow""\nok"\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'he said "wow"\nok'],
    ])
  })

  it('round-trips export → import', () => {
    const v = visit({ title: 'Les Mis, again', notes: 'Line 1\n"Bring him home"', people: ['Sophie', 'Mum'], tenPlus: true, rating: 10, pricePaid: 25, priceRetail: 95.5, seat: 'Stalls K14', favourite: true })
    const { visits, errors } = fromCSV(toCSV([v]))
    expect(errors).toEqual([])
    expect(visits[0]).toMatchObject({
      title: 'Les Mis, again', notes: 'Line 1\n"Bring him home"', people: ['Sophie', 'Mum'], tenPlus: true, rating: 10, pricePaid: 25, priceRetail: 95.5, seat: 'Stalls K14', favourite: true, time: 'evening',
    })
  })

  it('accepts friendly headers, UK dates and £ prices', () => {
    const { visits, errors } = fromCSV('Show,Theatre,Date,Score,Price,With\nHamlet,Old Vic,14/03/2026,9,£45.50,Sophie; Mum\n')
    expect(errors).toEqual([])
    expect(visits[0]).toMatchObject({ title: 'Hamlet', venue: 'Old Vic', date: '2026-03-14', rating: 9, pricePaid: 45.5, people: ['Sophie', 'Mum'], category: 'Theatre' })
  })

  it('reports bad rows and missing columns', () => {
    expect(fromCSV('title,date\nx,2026-01-01').errors[0]).toMatch(/Missing column/)
    const r = fromCSV('title,venue,date,rating\nA,B,2026-01-01,12\n,B,2026-01-01,5\nC,D,2026-01-02,7')
    expect(r.visits).toHaveLength(1)
    expect(r.errors).toHaveLength(2)
  })
})
