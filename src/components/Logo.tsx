import { useId } from 'react'
import { iconSvg } from '../lib/art'

/** The app's name, with a typographic apostrophe. Use this rather than typing the name. */
export const APP_NAME = 'Emma’s Encore'
export const TAGLINE = 'See it. Save it. Score it.'

export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  // Unique gradient ids: several logos render at once and one may be display:none.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <span
      className={`inline-block shrink-0 [&>svg]:h-full [&>svg]:w-full ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: iconSvg(id) }}
    />
  )
}

export function Wordmark({ className = 'text-[22px]', light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`font-script leading-none whitespace-nowrap ${className}`}>
      <span className={light ? 'text-white' : 'text-ink'}>Emma’s</span> <span className={light ? 'text-pink-200' : 'text-pink-500'}>Encore</span>
    </span>
  )
}

/** "See it. Save it. Score it." with the last beat in pink. */
export function Tagline({ className = '', light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={className}>
      See it. Save it. <span className={light ? 'text-pink-300' : 'text-pink-500'}>Score it.</span>
    </span>
  )
}
