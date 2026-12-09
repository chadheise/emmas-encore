import { describe, expect, it } from 'vitest'
import { detectDelimiter, fromCSV, parseCSV, parseDateCell, toCSV } from './csv'
import { normaliseCategory } from './categories'
import { visit } from '../test/fixtures'

describe('csv', () => {
  it('parses quoted fields, escaped quotes and embedded newlines', () => {
    expect(parseCSV('a,b\r\n"x, y","he said ""wow""\nok"\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'he said "wow"\nok'],
    ])
  })

  it('round-trips export → import', () => {
    const v = visit({
      title: 'Les Mis, again',
      notes: 'Line 1\n"Bring him home"',
      people: ['Sophie', 'Mum'],
      tenPlus: true,
      rating: 10,
      pricePaid: 25,
      priceRetail: 95.5,
      seat: 'Stalls K14',
      favourite: true,
    })
    const { visits, errors } = fromCSV(toCSV([v]))
    expect(errors).toEqual([])
    expect(visits[0]).toMatchObject({
      title: 'Les Mis, again',
      notes: 'Line 1\n"Bring him home"',
      people: ['Sophie', 'Mum'],
      tenPlus: true,
      rating: 10,
      pricePaid: 25,
      priceRetail: 95.5,
      seat: 'Stalls K14',
      favourite: true,
      time: 'evening',
    })
  })

  it('accepts friendly headers, UK dates and £ prices', () => {
    const { visits, errors } = fromCSV('Show,Theatre,Date,Score,Price,With\nHamlet,Old Vic,14/03/2026,9,£45.50,Sophie; Mum\n')
    expect(errors).toEqual([])
    expect(visits[0]).toMatchObject({
      title: 'Hamlet',
      venue: 'Old Vic',
      date: '2026-03-14',
      rating: 9,
      pricePaid: 45.5,
      people: ['Sophie', 'Mum'],
      category: 'Theatre',
    })
  })

  it('reports bad rows and missing columns', () => {
    expect(fromCSV('venue,date\nx,2026-01-01').errors[0]).toMatch(/Missing column.*title/)
    expect(fromCSV('title,venue\nx,y').errors[0]).toMatch(/date or year/)
    const r = fromCSV('title,venue,date,rating\nA,B,2026-01-01,12\n,B,2026-01-01,5\nC,D,2026-01-02,7')
    expect(r.visits).toHaveLength(1)
    expect(r.errors).toHaveLength(2)
  })
})

describe('import formats', () => {
  it('reads cells pasted from a spreadsheet (tab-separated) and maps categories', () => {
    const paste =
      'Date\tShow\tTheatre\tType\tRating\tPaid\n14 Mar 2026\tHadestown\tLyric Theatre\tMusical\t9.5\t£35\nSat 1st Feb 2025\tNish Kumar\tSoho Theatre\tStand-up\t7½\t\n'
    const { visits, errors } = fromCSV(paste)
    expect(errors).toEqual([])
    expect(visits[0]).toMatchObject({ date: '2026-03-14', title: 'Hadestown', category: 'Theatre', rating: 9.5, pricePaid: 35 })
    expect(visits[1]).toMatchObject({ date: '2025-02-01', category: 'Comedy', rating: 7.5, pricePaid: null })
  })

  it('handles semicolon CSV (European Excel) and many date styles', () => {
    expect(detectDelimiter('date;title;venue;rating\n')).toBe(';')
    expect(fromCSV('date;title;venue;rating\n2026-01-02;A;B;10+').visits[0]).toMatchObject({ tenPlus: true, rating: 10 })
    expect(parseDateCell('14/03/2026')).toBe('2026-03-14')
    expect(parseDateCell('14.3.26')).toBe('2026-03-14')
    expect(parseDateCell('March 14, 2026')).toBe('2026-03-14')
    expect(parseDateCell('Saturday 14th March 2026')).toBe('2026-03-14')
    expect(parseDateCell('31/02/2026')).toBeNull()
    expect(parseDateCell('46095')).toBe('2026-03-14')
  })

  it('normalises categories', () => {
    expect(normaliseCategory('Musical')).toBe('Theatre')
    expect(normaliseCategory('gig')).toBe('Music')
    expect(normaliseCategory('Ballet')).toBe('Dance')
    expect(normaliseCategory('drag brunch')).toBe('Drag Brunch')
    expect(normaliseCategory('')).toBe('Theatre')
  })
})

describe('year-only rows', () => {
  it('needs only a title and a year; venue, date and rating are optional', () => {
    const { visits, errors } = fromCSV('Year,Show,Rating\n2024,Hello Dolly,10\n2024,As You Like It,\n2024,Hello Dolly,10\n,No year,5\n')
    expect(errors).toEqual(['Row 5: needs a year or a date.'])
    expect(visits).toHaveLength(3)
    expect(visits[0]).toMatchObject({ title: 'Hello Dolly', year: 2024, date: null, venue: '', rating: 10, seq: 1 })
    expect(visits[1]).toMatchObject({ title: 'As You Like It', rating: null, tenPlus: false, seq: 2 })
    expect(visits[2]).toMatchObject({ seq: 3 }) // repeat visits stay distinct
  })

  it('accepts a bare year in the date column and round-trips through export', () => {
    const { visits } = fromCSV('date,title\n2023,Vanya\n')
    expect(visits[0]).toMatchObject({ year: 2023, date: null })
    const again = fromCSV(toCSV([{ ...visit({ title: 'Vanya', date: null, year: 2023, rating: null, venue: '' }) }]))
    expect(again.errors).toEqual([])
    expect(again.visits[0]).toMatchObject({ title: 'Vanya', year: 2023, date: null, rating: null, venue: '' })
  })
})
