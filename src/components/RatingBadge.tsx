import { ratingLabel } from '../lib/rating'

type Size = 'sm' | 'md' | 'lg'
const sizes: Record<Size, string> = {
  sm: 'h-8 min-w-8 px-1.5',
  md: 'h-12 min-w-12 px-2',
  lg: 'h-20 min-w-20 px-3',
}
// Half-point labels ("7.5") are a character longer, so they step down a size.
const text: Record<Size, [string, string]> = {
  sm: ['text-sm', 'text-xs'],
  md: ['text-xl', 'text-lg'],
  lg: ['text-4xl', 'text-3xl'],
}

/** Rating chip: deepening pink as scores climb, gold foil for 10+. */
export function RatingBadge({ rating, tenPlus, size = 'md' }: { rating: number | null; tenPlus: boolean; size?: Size }) {
  if (rating == null && !tenPlus)
    return (
      <span
        className={`inline-flex items-center justify-center rounded-2xl border-2 border-dashed border-pink-200 font-display font-bold text-pink-300 dark:border-pink-800 dark:text-pink-700 ${sizes[size]} ${text[size][0]}`}
        aria-label="Not rated"
        title="Not rated"
      >
        ?
      </span>
    )
  const label = ratingLabel({ rating, tenPlus })
  rating = rating ?? 10
  const tone = tenPlus
    ? 'foil shadow-[0_4px_14px_-4px_rgba(212,167,60,0.7)]'
    : rating >= 9
      ? 'bg-pink-600 text-white'
      : rating >= 7
        ? 'bg-pink-500 text-white'
        : rating >= 5
          ? 'bg-pink-200 text-pink-900 dark:bg-pink-800 dark:text-pink-50'
          : 'bg-surface text-muted ring-1 ring-line'
  return (
    <span
      className={`inline-flex items-center justify-center rounded-2xl font-display font-bold tabular-nums ${sizes[size]} ${text[size][label.includes('.') ? 1 : 0]} ${tone}`}
      aria-label={`Rated ${label} out of 10`}
      title={`${label}/10`}
    >
      {label}
    </span>
  )
}
