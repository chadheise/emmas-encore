import { describe, expect, it } from 'vitest'
import { chooseWhen, emptyForm, formFromVisit, toInput, toMoney, validate } from './form'
import { visit } from '../../test/fixtures'

const EVENING = new Date('2026-12-08T21:00:00')
const AFTER_MIDNIGHT = new Date('2026-12-09T00:30:00')

describe('show form', () => {
  it('starts a new show as tonight, evening performance', () => {
    const f = emptyForm('seen', { now: EVENING })
    expect(f).toMatchObject({ when: 'tonight', date: '2026-12-08', time: 'evening', category: 'Theatre' })
  })

  it('counts just after midnight as the night before', () => {
    expect(emptyForm('seen', { now: AFTER_MIDNIGHT }).date).toBe('2026-12-08')
  })

  it('leaves a booked show without a date until one is picked', () => {
    const f = emptyForm('booked', { now: EVENING })
    expect(f.date).toBe('')
    expect(validate({ ...f, title: 'Hadestown' })).toEqual({ date: 'When is it?' })
  })

  it('needs a title, and a sensible year when only the year is known', () => {
    const f = { ...emptyForm('seen', { now: EVENING }), when: 'year' as const, year: '24' }
    expect(validate(f)).toMatchObject({ title: 'What did you see?', year: 'Enter a year like 2024' })
  })

  it('reads prices with or without £ and rejects nonsense', () => {
    expect(toMoney('£45.50')).toBe(45.5)
    expect(toMoney('')).toBeNull()
    expect(toMoney('lots')).toBeNaN()
    const f = { ...emptyForm('seen', { now: EVENING }), title: 'Hamlet', pricePaid: 'lots', priceRetail: '-5', runtime: '900' }
    expect(validate(f)).toEqual({
      pricePaid: 'Enter an amount like 45 or 45.50',
      priceRetail: 'Enter an amount like 45 or 45.50',
      runtime: 'Minutes, e.g. 150',
    })
  })

  it('turns a seen show into a diary entry', () => {
    const f = {
      ...emptyForm('seen', { now: EVENING }),
      title: ' Hamlet ',
      venue: 'The Old Vic',
      tenPlus: true,
      rating: 9,
      pricePaid: '25',
      priceRetail: '£85',
    }
    expect(toInput(f, EVENING)).toMatchObject({
      title: 'Hamlet',
      date: '2026-12-08',
      year: 2026,
      rating: 10,
      tenPlus: true,
      pricePaid: 25,
      priceRetail: 85,
      status: undefined,
    })
  })

  it('keeps ratings off plans and dates off the wishlist', () => {
    const wish = { ...emptyForm('wishlist', { now: EVENING }), title: 'Six', rating: 8, closingDate: '2027-01-31' }
    expect(toInput(wish, EVENING)).toMatchObject({ status: 'wishlist', date: null, rating: null, closingDate: '2027-01-31', year: 2026 })
  })

  it('only saves the extra fields that fit the category', () => {
    const f = {
      ...emptyForm('seen', { now: EVENING }),
      title: 'Taylor Tomlinson',
      category: 'Comedy',
      cast: 'someone',
      performer: 'Taylor Tomlinson',
    }
    const input = toInput(f, EVENING)
    expect(input.performer).toBe('Taylor Tomlinson')
    expect(input.cast).toBeUndefined()
  })

  it('switching to "Just the year" keeps the year of the picked date', () => {
    const f = chooseWhen({ ...emptyForm('seen', { now: EVENING }), when: 'date', date: '2023-05-01' }, 'year', EVENING)
    expect(f.year).toBe('2023')
  })

  it('opens a saved show for editing, ready to move it from the wishlist to booked', () => {
    const v = visit({ status: 'wishlist', date: null, closingDate: '2027-01-31', pricePaid: 30 })
    const f = formFromVisit(v, 'booked', EVENING)
    expect(f).toMatchObject({ status: 'booked', when: 'date', pricePaid: '30', closingDate: '2027-01-31' })
    expect(f.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
