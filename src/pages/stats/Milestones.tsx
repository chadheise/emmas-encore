import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Award, Lock } from 'lucide-react'
import type { Visit } from '../../lib/types'
import { milestones } from '../../lib/milestones'
import { whenLabel } from '../../lib/when'
import { Card, CardTitle } from '../../components/ui'

export function Milestones({ vs }: { vs: Visit[] }) {
  const ms = useMemo(() => milestones(vs), [vs])
  const done = ms.filter((m) => m.at).sort((a, b) => vs.indexOf(a.at!) - vs.indexOf(b.at!))
  // Locked: closest to unlocking first.
  const todo = ms
    .filter((m) => !m.at)
    .sort((a, b) => (b.progress ? b.progress[0] / b.progress[1] : 0) - (a.progress ? a.progress[0] / a.progress[1] : 0))

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle
          icon={Award}
          right={
            <span className="font-display text-lg font-bold text-pink-700 dark:text-pink-300">
              {done.length}/{ms.length}
            </span>
          }
        >
          Unlocked
        </CardTitle>
        {done.length === 0 ? (
          <p className="text-sm text-muted">Log your first show to unlock your first milestone.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {done.map((m) => (
              <li key={m.id}>
                <Link
                  to={`/visit/${m.at!.id}`}
                  className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-gold-300/30 to-surface p-3 ring-1 ring-gold-400/50 hover:ring-gold-500"
                >
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-2xl ring-1 ring-gold-400/60"
                    aria-hidden
                  >
                    {m.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-bold">{m.title}</span>
                    <span className="block truncate text-xs text-muted">
                      {m.detail} · {m.at!.title}, {whenLabel(m.at!)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {todo.length > 0 && (
        <Card>
          <CardTitle icon={Lock}>Still to come</CardTitle>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {todo.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 ring-1 ring-line">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--grid)] text-2xl opacity-50 grayscale"
                  aria-hidden
                >
                  {m.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.title}</span>
                  <span className="block truncate text-xs text-muted">{m.detail}</span>
                  {m.progress && (
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 rounded-full bg-[var(--grid)]">
                        <span className="block h-full rounded-full bg-pink-400" style={{ width: `${(m.progress[0] / m.progress[1]) * 100}%` }} />
                      </span>
                      <span className="text-[11px] text-muted tabular-nums">
                        {m.progress[0]}/{m.progress[1]}
                      </span>
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
