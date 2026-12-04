import { categoryColour, categoryIcon } from '../lib/categories'

export function CategoryDot({ category, className = 'h-2.5 w-2.5' }: { category: string; className?: string }) {
  return <span className={`inline-block shrink-0 rounded-full ${className}`} style={{ background: categoryColour(category) }} />
}

export function CategoryPill({ category }: { category: string }) {
  const Icon = categoryIcon(category)
  const c = categoryColour(category)
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-ink"
      style={{ background: `color-mix(in oklab, ${c} 16%, transparent)` }}
    >
      <Icon className="h-3.5 w-3.5" style={{ color: c }} aria-hidden />
      {category}
    </span>
  )
}
