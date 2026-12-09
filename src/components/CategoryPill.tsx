import { createElement, type CSSProperties } from 'react'
import { categoryColour, categoryIcon } from '../lib/categories'

/** The icon for a category (a drama mask, a microphone…). */
export function CategoryIcon({ category, className, style }: { category: string; className?: string; style?: CSSProperties }) {
  return createElement(categoryIcon(category), { className, style, 'aria-hidden': true })
}

export function CategoryDot({ category, className = 'h-2.5 w-2.5' }: { category: string; className?: string }) {
  return <span className={`inline-block shrink-0 rounded-full ${className}`} style={{ background: categoryColour(category) }} />
}

export function CategoryPill({ category }: { category: string }) {
  const c = categoryColour(category)
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-ink"
      style={{ background: `color-mix(in oklab, ${c} 16%, transparent)` }}
    >
      <CategoryIcon category={category} className="h-3.5 w-3.5" style={{ color: c }} />
      {category}
    </span>
  )
}
