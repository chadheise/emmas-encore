import { X } from 'lucide-react'
import type { SubScoreKey, SubScores } from '../lib/types'
import { subScoreLabel, subScoresFor } from '../lib/kinds'
import { formatRating } from '../lib/rating'

/** Optional part-scores (story, music, performances, staging) as thumb-friendly sliders. */
export function SubScorePicker({
  category,
  value,
  onChange,
  start,
}: {
  category: string
  value: SubScores
  onChange: (v: SubScores) => void
  /** Where a new slider starts: the overall rating if there is one. */
  start: number
}) {
  const set = (k: SubScoreKey, n: number | null) => {
    const next = { ...value }
    if (n == null) delete next[k]
    else next[k] = n
    onChange(next)
  }
  return (
    <ul className="space-y-2">
      {subScoresFor(category).map(({ key }) => {
        const label = subScoreLabel(key, category)
        const n = value[key]
        return (
          <li key={key} className="flex min-h-12 items-center gap-3 rounded-2xl bg-surface-2 px-3 ring-1 ring-line">
            <span className="w-28 shrink-0 text-sm font-semibold">{label}</span>
            {n == null ? (
              <button
                type="button"
                className="flex-1 py-3 text-left text-sm font-semibold text-pink-600 dark:text-pink-300"
                onClick={() => set(key, Math.min(10, Math.max(1, Math.round(start))))}
              >
                + Score it
              </button>
            ) : (
              <>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={n}
                  onChange={(e) => set(key, Number(e.target.value))}
                  aria-label={`${label} score`}
                  className="h-10 flex-1 accent-pink-500"
                />
                <span className="w-8 text-right font-display text-lg font-bold tabular-nums">{formatRating(n)}</span>
                <button
                  type="button"
                  aria-label={`Clear ${label} score`}
                  onClick={() => set(key, null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:text-pink-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </>
            )}
          </li>
        )
      })}
    </ul>
  )
}
