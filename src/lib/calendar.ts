/**
 * Calendar reminders: booked shows and wishlist closing dates as iCalendar (.ics) files, which her
 * phone's calendar can import. The calendar then does the reminding, so no server is needed.
 */
import type { Visit } from './types'

/** Usual curtain-up times when only "matinée" or "evening" is known. */
const CURTAIN = { matinee: '1430', evening: '1930' } as const
/** Length of a show when its running time isn't known: 2½ hours. */
const DEFAULT_MINUTES = 150

const LONDON_TZ = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/London',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0000',
  'TZOFFSETTO:+0100',
  'TZNAME:BST',
  'DTSTART:19700329T010000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0000',
  'TZNAME:GMT',
  'DTSTART:19701025T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

/** Escapes text for an iCalendar property value. */
export function icsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Folds a content line to 75 bytes, as the format requires (continuation lines start with a space). */
export function fold(line: string): string {
  const enc = new TextEncoder()
  const parts: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (bytes + n > (parts.length ? 74 : 75)) {
      parts.push(cur)
      cur = ''
      bytes = 0
    }
    cur += ch
    bytes += n
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

const ymd = (iso: string) => iso.replace(/-/g, '')
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** The day after a YYYY-MM-DD date, for all-day events (whose end date is exclusive). */
function nextDay(iso: string): string {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Adds minutes to a local HHMM time on a date, returning [YYYYMMDD, HHMMSS]. Ignores clock changes, which never fall in a show. */
function addMinutes(iso: string, hhmm: string, minutes: number): [string, string] {
  const d = new Date(`${iso}T${hhmm.slice(0, 2)}:${hhmm.slice(2)}:00Z`)
  d.setUTCMinutes(d.getUTCMinutes() + minutes)
  return [ymd(d.toISOString().slice(0, 10)), d.toISOString().slice(11, 16).replace(':', '') + '00']
}

function details(v: Visit): string {
  return [v.seat && `Seat: ${v.seat}`, v.people.length > 0 && `With ${v.people.join(', ')}`, v.notes].filter(Boolean).join('\n')
}

/** A booked show as a calendar event, with a reminder before it starts. Null if it has no date. */
export function showEvent(v: Visit, now = new Date()): string[] | null {
  if (!v.date) return null
  const lines = ['BEGIN:VEVENT', `UID:${v.id}@emmas-encore`, `DTSTAMP:${stamp(now)}`, `SUMMARY:${icsText(`🎭 ${v.title}`)}`]
  if (v.time) {
    const start = CURTAIN[v.time]
    const [endDay, endTime] = addMinutes(v.date, start, v.runtime || DEFAULT_MINUTES)
    lines.push(`DTSTART;TZID=Europe/London:${ymd(v.date)}T${start}00`, `DTEND;TZID=Europe/London:${endDay}T${endTime}`)
  } else {
    lines.push(`DTSTART;VALUE=DATE:${ymd(v.date)}`, `DTEND;VALUE=DATE:${ymd(nextDay(v.date))}`)
  }
  if (v.venue) lines.push(`LOCATION:${icsText(v.venue)}`)
  const desc = details(v)
  if (desc) lines.push(`DESCRIPTION:${icsText(desc)}`)
  // Timed shows: three hours before curtain up. All-day: 9am on the day.
  const trigger = v.time ? '-PT3H' : 'PT9H'
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(`${v.title} today`)}`, `TRIGGER:${trigger}`, 'END:VALARM', 'END:VEVENT')
  return lines
}

/** A wishlist show's closing date as an all-day event, with a nudge two weeks before. Null without a closing date. */
export function closingEvent(v: Visit, now = new Date()): string[] | null {
  if (!v.closingDate) return null
  return [
    'BEGIN:VEVENT',
    `UID:${v.id}-closing@emmas-encore`,
    `DTSTAMP:${stamp(now)}`,
    `SUMMARY:${icsText(`Last chance: ${v.title} closes`)}`,
    `DTSTART;VALUE=DATE:${ymd(v.closingDate)}`,
    `DTEND;VALUE=DATE:${ymd(nextDay(v.closingDate))}`,
    ...(v.venue ? [`LOCATION:${icsText(v.venue)}`] : []),
    'TRANSP:TRANSPARENT',
    // 9am, two weeks before it closes.
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(`${v.title} closes in two weeks`)}`,
    'TRIGGER:-P13DT15H',
    'END:VALARM',
    'END:VEVENT',
  ]
}

/** A calendar file holding the given events. */
export function calendarFile(events: (string[] | null)[]): string {
  const body = events.filter((e): e is string[] => !!e).flat()
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Emma’s Encore//Plans//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...LONDON_TZ, ...body, 'END:VCALENDAR']
    .map(fold)
    .join('\r\n') + '\r\n'
}

/** Hands the file to the phone: its calendar offers to add the events. */
export function openInCalendar(fileName: string, ics: string) {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = (fileName.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'show') + '.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
