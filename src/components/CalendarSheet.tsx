import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarCheck, CalendarPlus, Download, X } from 'lucide-react'
import { downloadCalendar } from '../lib/calendar'

/** One event that can go straight into Google Calendar. */
export interface CalendarLink {
  key: string
  title: string
  sub?: string
  href: string
}

/** What the sheet offers: Google Calendar links, and the same events as a calendar file for any other app. */
export interface CalendarChoice {
  heading: string
  links: CalendarLink[]
  fileName: string
  ics: string
}

/** Apple devices open .ics files in their own calendar, so the file comes first there; everyone else gets Google first. */
const appleFirst = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent)

/**
 * A sheet that asks which calendar to use. Android's Google Calendar can't import a file, so it gets
 * a link per event; Apple, Samsung and Outlook calendars take the file. Returns the sheet to render
 * and a function that opens it.
 */
export function useCalendarSheet(): { sheet: ReactNode; open: (c: CalendarChoice) => void } {
  const [choice, setChoice] = useState<CalendarChoice | null>(null)
  return { sheet: choice && <CalendarSheet key={choice.fileName} choice={choice} onClose={() => setChoice(null)} />, open: setChoice }
}

function CalendarSheet({ choice, onClose }: { choice: CalendarChoice; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [added, setAdded] = useState<Set<string>>(() => new Set())
  const one = choice.links.length === 1

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal?.()
  }, [])

  const google = one ? (
    <a
      href={choice.links[0].href}
      target="_blank"
      rel="noopener noreferrer"
      className="btn-primary min-h-14 w-full flex-col gap-0! py-2 text-base"
      onClick={() => setTimeout(() => ref.current?.close(), 300)}
    >
      <span className="inline-flex items-center gap-2">
        <CalendarPlus className="h-5 w-5" aria-hidden /> Google Calendar
      </span>
      <span className="text-xs font-normal opacity-90">With your usual Google reminder</span>
    </a>
  ) : (
    <div>
      <p className="mb-2 text-sm text-muted">Google Calendar, one at a time:</p>
      <ul className="divide-y divide-line/70 rounded-2xl ring-1 ring-line/70">
        {choice.links.map((l) => (
          <li key={l.key} className="flex items-center gap-3 py-2 pr-2 pl-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{l.title}</p>
              {l.sub && <p className="truncate text-xs text-muted">{l.sub}</p>}
            </div>
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Add ${l.title} to Google Calendar`}
              className={`${added.has(l.key) ? 'btn-ghost' : 'btn-primary'} h-11 shrink-0 px-4!`}
              onClick={() => setAdded((s) => new Set(s).add(l.key))}
            >
              {added.has(l.key) ? <CalendarCheck className="h-5 w-5" aria-hidden /> : <CalendarPlus className="h-5 w-5" aria-hidden />}
              {added.has(l.key) ? 'Added' : 'Add'}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )

  const file = (
    <button
      className="btn-ghost min-h-14 w-full flex-col gap-0! py-2 text-base"
      onClick={() => {
        downloadCalendar(choice.fileName, choice.ics)
        if (one) ref.current?.close()
      }}
    >
      <span className="inline-flex items-center gap-2">
        <Download className="h-5 w-5" aria-hidden /> {one ? 'Calendar file' : 'All in one calendar file'}
      </span>
      <span className="text-xs font-normal text-muted">For Apple, Samsung or Outlook calendars, with a reminder built in</span>
    </button>
  )

  return (
    <dialog
      ref={ref}
      aria-labelledby="calendar-sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="sheet-in m-auto max-h-[85dvh] w-[min(28rem,calc(100%-1.5rem))] rounded-3xl bg-surface p-5 text-ink shadow-2xl backdrop:bg-plum-900/50 max-sm:mb-3"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id="calendar-sheet-title" className="font-display text-xl font-bold">
          {choice.heading}
        </h2>
        <button className="btn-ghost -mt-1 -mr-1 h-11 w-11 shrink-0 px-0!" aria-label="Close" onClick={() => ref.current?.close()}>
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="space-y-3">
        {appleFirst() ? (
          <>
            {file}
            {google}
          </>
        ) : (
          <>
            {google}
            {file}
          </>
        )}
      </div>
    </dialog>
  )
}
