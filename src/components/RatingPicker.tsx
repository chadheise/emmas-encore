import { useRef } from 'react'
import confetti from 'canvas-confetti'
import { Sparkles } from 'lucide-react'
import { formatRating } from '../lib/rating'

interface Props {
  rating: number | null
  tenPlus: boolean
  onChange: (rating: number, tenPlus: boolean) => void
}

const HINTS: Record<string, string> = {
  '1': 'Walked out at the interval',
  '2': 'Rough night',
  '3': 'Not for me',
  '4': 'Meh',
  '5': 'Fine',
  '6': 'Decent',
  '7': 'Good night out',
  '8': 'Really good',
  '9': 'Brilliant',
  '10': 'Perfect',
  '10+': 'Standing ovation!',
}

function celebrate(el: HTMLElement | null) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = el?.getBoundingClientRect()
  const origin = r ? { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } : { y: 0.6 }
  confetti({
    particleCount: 90,
    spread: 75,
    startVelocity: 35,
    origin,
    colors: ['#E8457A', '#F5B8C9', '#D4A73C', '#F3D98F', '#B8235A', '#ffffff'],
    disableForReducedMotion: true,
  })
}

export function RatingPicker({ rating, tenPlus, onChange }: Props) {
  const plusRef = useRef<HTMLButtonElement>(null)
  const whole = rating == null ? null : Math.floor(rating)
  const half = !tenPlus && rating != null && rating % 1 !== 0
  const current = tenPlus ? '10+' : rating != null ? formatRating(rating) : null
  const canHalf = !tenPlus && rating != null && rating < 10
  return (
    <div>
      <div role="radiogroup" aria-label="Rating" className="grid grid-cols-5 gap-2 sm:grid-cols-10">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const on = !tenPlus && whole === n
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(half && n < 10 ? n + 0.5 : n, false)}
              className={`h-12 rounded-2xl font-display text-lg font-bold tabular-nums transition-all active:scale-95 ${
                on
                  ? 'bg-pink-500 text-white shadow-[0_6px_18px_-6px_rgba(232,69,122,0.8)] scale-105'
                  : 'bg-surface-2 text-ink ring-1 ring-line hover:ring-pink-300'
              }`}
            >
              {on && half ? `${n}½` : n}
            </button>
          )
        })}
      </div>
      <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
        <button
          type="button"
          aria-pressed={half}
          aria-label="Add half a point"
          disabled={!canHalf}
          onClick={() => rating != null && onChange(half ? Math.floor(rating) : Math.floor(rating) + 0.5, false)}
          className={`flex h-14 items-center justify-center gap-1 rounded-2xl px-5 font-display text-xl font-bold transition-all active:scale-95 disabled:opacity-40 ${
            half ? 'bg-pink-500 text-white shadow-[0_6px_18px_-6px_rgba(232,69,122,0.8)]' : 'bg-surface-2 ring-1 ring-line hover:ring-pink-300'
          }`}
        >
          +½
        </button>
        <button
          ref={plusRef}
          type="button"
          role="radio"
          aria-checked={tenPlus}
          onClick={() => {
            onChange(10, true)
            celebrate(plusRef.current)
          }}
          className={`flex h-14 w-full items-center justify-center gap-2 rounded-2xl font-display text-xl font-bold transition-all active:scale-[0.98] ${
            tenPlus
              ? 'foil shadow-[0_8px_24px_-8px_rgba(212,167,60,0.9)]'
              : 'bg-surface-2 ring-1 ring-gold-400/60 hover:ring-gold-500'
          }`}
        >
          <Sparkles className={`h-5 w-5 ${tenPlus ? '' : 'text-gold-500'}`} aria-hidden />
          <span className={tenPlus ? '' : 'text-foil'}>10+</span>
          <span className={`text-sm font-sans font-medium ${tenPlus ? '' : 'text-muted'}`}>off the scale</span>
        </button>
      </div>
      <p className="mt-2 h-5 text-center text-sm text-muted" aria-live="polite">
        {current ? (
          <>
            <span className="font-semibold text-ink">{current}</span> · {HINTS[tenPlus ? '10+' : String(whole)]}
          </>
        ) : (
          'Tap a score · add ½ for in-betweens'
        )}
      </p>
    </div>
  )
}
