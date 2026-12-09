import { describe, expect, it } from 'vitest'
import { calendarFile, closingEvent, fold, icsText, showEvent } from './calendar'
import { visit } from '../test/fixtures'

const NOW = new Date('2026-12-08T10:00:00Z')
const lines = (ics: string) => ics.replace(/\r\n /g, '').split('\r\n')

describe('calendar reminders', () => {
  it('puts an evening show at 7.30pm London time, ending after its running time', () => {
    const e = showEvent(visit({ id: 'a', title: 'Hamlet', date: '2026-12-12', time: 'evening', runtime: 195, venue: 'The Old Vic', status: 'booked' }), NOW)!
    expect(e).toContain('DTSTART;TZID=Europe/London:20261212T193000')
    expect(e).toContain('DTEND;TZID=Europe/London:20261212T224500')
    expect(e).toContain('LOCATION:The Old Vic')
    expect(e).toContain('UID:a@emmas-encore')
    expect(e).toContain('TRIGGER:-PT3H')
  })

  it('runs past midnight into the next day when the show does', () => {
    const e = showEvent(visit({ date: '2026-12-12', time: 'evening', runtime: 300 }), NOW)!
    expect(e).toContain('DTEND;TZID=Europe/London:20261213T003000')
  })

  it('makes an all-day event with a 9am reminder when the time is not known', () => {
    const e = showEvent(visit({ date: '2026-12-31', time: null }), NOW)!
    expect(e).toContain('DTSTART;VALUE=DATE:20261231')
    expect(e).toContain('DTEND;VALUE=DATE:20270101')
    expect(e).toContain('TRIGGER:PT9H')
  })

  it('skips shows without a date', () => {
    expect(showEvent(visit({ date: null }), NOW)).toBeNull()
  })

  it('reminds two weeks before a wishlist show closes', () => {
    const e = closingEvent(visit({ id: 'w', title: 'Six', status: 'wishlist', date: null, closingDate: '2027-01-31' }), NOW)!
    expect(e).toContain('SUMMARY:Last chance: Six closes')
    expect(e).toContain('DTSTART;VALUE=DATE:20270131')
    expect(e).toContain('TRIGGER:-P13DT15H')
    expect(e).toContain('UID:w-closing@emmas-encore')
    expect(closingEvent(visit({ closingDate: null }), NOW)).toBeNull()
  })

  it('escapes commas, semicolons and new lines', () => {
    expect(icsText('Seat: A1, A2; with Sam\nand Jo')).toBe('Seat: A1\\, A2\\; with Sam\\nand Jo')
  })

  it('folds long lines to 75 bytes without splitting a character', () => {
    const long = 'DESCRIPTION:' + '’'.repeat(60)
    const folded = fold(long)
    for (const part of folded.split('\r\n')) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75)
    expect(folded.replace(/\r\n /g, '')).toBe(long)
  })

  it('wraps events in a calendar with the London time zone', () => {
    const ics = calendarFile([showEvent(visit({ date: '2026-12-12' }), NOW), null])
    const ls = lines(ics)
    expect(ls[0]).toBe('BEGIN:VCALENDAR')
    expect(ls).toContain('TZID:Europe/London')
    expect(ls.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(1)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })
})
