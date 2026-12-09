import { describe, expect, it } from 'vitest'
import { calendarFile, closingEvent, fold, googleClosingLink, googleShowLink, icsText, nudgeDay, showEvent } from './calendar'
import { visit } from '../test/fixtures'

const NOW = new Date('2026-12-08T10:00:00Z')
const lines = (ics: string) => ics.replace(/\r\n /g, '').split('\r\n')

describe('calendar reminders', () => {
  it('puts an evening show at 7.30pm London time, ending after its running time', () => {
    const e = showEvent(
      visit({ id: 'a', title: 'Hamlet', date: '2026-12-12', time: 'evening', runtime: 195, venue: 'The Old Vic', status: 'booked' }),
      NOW,
    )!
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

describe('Google Calendar links (Android)', () => {
  const params = (url: string | null) => new URL(url!).searchParams

  it('fills in an evening show in London time', () => {
    const q = params(googleShowLink(visit({ title: 'Hamlet', date: '2027-01-15', time: 'evening', venue: 'Young Vic', seat: 'B12', runtime: 180 })))
    expect(q.get('action')).toBe('TEMPLATE')
    expect(q.get('text')).toBe('🎭 Hamlet')
    expect(q.get('dates')).toBe('20270115T193000/20270115T223000')
    expect(q.get('ctz')).toBe('Europe/London')
    expect(q.get('location')).toBe('Young Vic')
    expect(q.get('details')).toBe('Seat: B12')
  })

  it('makes an all-day event when the time isn’t known, and nothing without a date', () => {
    expect(params(googleShowLink(visit({ date: '2027-03-31', time: undefined }))).get('dates')).toBe('20270331/20270401')
    expect(googleShowLink(visit({ date: undefined }))).toBeNull()
  })

  it('puts the closing reminder two weeks ahead, or on the last day when that has passed', () => {
    expect(nudgeDay('2027-02-20', '2026-12-08')).toBe('2027-02-06')
    expect(nudgeDay('2026-12-15', '2026-12-08')).toBe('2026-12-15')
    const q = params(googleClosingLink(visit({ title: 'Cats', closingDate: '2027-02-20' }), '2026-12-08'))
    expect(q.get('dates')).toBe('20270206/20270207')
    expect(q.get('text')).toBe('Cats closes in two weeks')
    expect(q.get('details')).toBe('It closes on Saturday 20 February. Time to book?')
    expect(params(googleClosingLink(visit({ title: 'Cats', closingDate: '2026-12-15' }), '2026-12-08')).get('text')).toBe(
      'Last chance: Cats closes today',
    )
    expect(googleClosingLink(visit({ closingDate: undefined }), '2026-12-08')).toBeNull()
  })
})
