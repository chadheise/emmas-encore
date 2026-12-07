import { describe, expect, it } from 'vitest'
import { visit } from '../test/fixtures'
import { closingSoon, comingUp, countdown, dueToRate, tonight } from './plans'

const now = new Date(2026, 11, 6, 20, 0)

describe('plans', () => {
  const past = visit({ status: 'booked', date: '2026-12-04' })
  const tonightEve = visit({ status: 'booked', date: '2026-12-06', time: 'evening' })
  const tonightMat = visit({ status: 'booked', date: '2026-12-06', time: 'matinee' })
  const later = visit({ status: 'booked', date: '2026-12-20' })
  const plans = [later, tonightEve, past, tonightMat]

  it('knows which shows are over and waiting for a rating', () => {
    expect(dueToRate(plans, now)).toEqual([past, tonightMat])
    expect(tonight(plans, now)).toEqual([tonightEve])
    expect(comingUp(plans, now)).toEqual([tonightEve, later])
    expect(dueToRate(plans, new Date(2026, 11, 6, 22, 30))).toContain(tonightEve)
  })

  it('nudges about wishlist shows closing within two weeks', () => {
    const soon = visit({ status: 'wishlist', closingDate: '2026-12-15' })
    const far = visit({ status: 'wishlist', closingDate: '2027-03-01' })
    const closed = visit({ status: 'wishlist', closingDate: '2026-11-01' })
    expect(closingSoon([far, soon, closed], now)).toEqual([soon])
  })

  it('counts down', () => {
    expect(countdown('2026-12-06', now)).toBe('Tonight')
    expect(countdown('2026-12-07', now)).toBe('Tomorrow')
    expect(countdown('2026-12-09', now)).toBe('In 3 days')
  })
})
