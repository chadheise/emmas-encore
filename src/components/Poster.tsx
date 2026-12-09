import { useId, useMemo } from 'react'
import { posterSvg, type PosterInput, type PosterSize } from '../lib/poster'

/** A generated poster for a show (see lib/poster.ts). Decorative: the show's name is always written nearby. */
export function Poster({ show, size = 'full', className = '' }: { show: PosterInput; size?: PosterSize; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { title, category, format, venue, year } = show
  const svg = useMemo(() => posterSvg({ title, category, format, venue, year }, size, id), [title, category, format, venue, year, size, id])
  return (
    <span
      className={`block overflow-hidden [&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
