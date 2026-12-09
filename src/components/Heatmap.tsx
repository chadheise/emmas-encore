import { useEffect, useMemo, useRef } from 'react'
import type { Visit } from '../lib/types'
import { toISO } from '../lib/format'

const LEVELS = [
  'bg-[var(--grid)]',
  'bg-pink-300 dark:bg-pink-900',
  'bg-pink-400 dark:bg-pink-700',
  'bg-pink-600 dark:bg-pink-500',
  'bg-pink-800 dark:bg-pink-300',
]

/** GitHub-style calendar: one column per week (Mon–Sun), sequential pink ramp. */
export function Heatmap({ year, days }: { year: number; days: Map<string, Visit[]> }) {
  const weeks = useMemo(() => {
    const start = new Date(year, 0, 1)
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    const out: { iso: string; inYear: boolean }[][] = []
    const d = new Date(start)
    const end = new Date(year, 11, 31)
    while (d <= end) {
      const week: { iso: string; inYear: boolean }[] = []
      for (let i = 0; i < 7; i++) {
        week.push({ iso: toISO(d), inYear: d.getFullYear() === year })
        d.setDate(d.getDate() + 1)
      }
      out.push(week)
    }
    return out
  }, [year])

  // On narrow screens, start scrolled to the latest weeks (today, or year end).
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const now = new Date()
    const frac = now.getFullYear() === year ? (now.getMonth() + 1) / 12 : 1
    el.scrollLeft = Math.max(0, el.scrollWidth * frac - el.clientWidth)
  }, [year])

  const monthStarts = weeks.map((w) => {
    const first = w.find((c) => c.inYear && c.iso.endsWith('-01'))
    return first ? new Date(first.iso + 'T00:00').toLocaleDateString('en-GB', { month: 'short' }) : ''
  })

  return (
    <div>
      <div ref={scroller} className="no-scrollbar overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1">
          <div className="flex gap-[3px] pl-7 text-[10px] text-muted">
            {monthStarts.map((m, i) => (
              <span key={i} className="w-3 overflow-visible whitespace-nowrap">
                {m}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="flex w-6 flex-col gap-[3px] text-[10px] leading-3 text-muted">
              {['M', '', 'W', '', 'F', '', 'S'].map((l, i) => (
                <span key={i} className="h-3">
                  {l}
                </span>
              ))}
            </div>
            {weeks.map((w, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {w.map((c) => {
                  const vs = days.get(c.iso) ?? []
                  const lvl = Math.min(vs.length, 4)
                  const label = `${new Date(c.iso + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}: ${vs.length ? vs.map((v) => v.title).join(', ') : 'no shows'}`
                  return (
                    <span
                      key={c.iso}
                      title={c.inYear ? label : undefined}
                      aria-label={c.inYear && vs.length ? label : undefined}
                      className={`h-3 w-3 rounded-[3px] ${c.inYear ? LEVELS[lvl] : 'bg-transparent'} ${vs.some((v) => v.tenPlus) ? 'ring-1 ring-gold-500 ring-offset-1 ring-offset-[var(--surface)]' : ''}`}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          Fewer
          {LEVELS.map((l, i) => (
            <span key={i} className={`h-3 w-3 rounded-[3px] ${l}`} />
          ))}
          More
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] bg-[var(--grid)] ring-1 ring-gold-500 ring-offset-1 ring-offset-[var(--surface)]" /> a 10+ night
        </span>
      </div>
    </div>
  )
}
