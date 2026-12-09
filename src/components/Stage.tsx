import { useId } from 'react'
import { masksSvg, SKYLINE } from '../lib/art'
import { Tagline, Wordmark } from './Logo'

/** London skyline silhouette, coloured with the text colour. */
export function Skyline({ className = '' }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none [&>svg]:h-full [&>svg]:w-full ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: SKYLINE }}
    />
  )
}

/** Comedy and tragedy masks. `halo` should match the background behind them. */
export function Masks({ className = '', halo = '#2A0B21' }: { className?: string; halo?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const art = masksSvg(id, { comedy: `url(#${id}c)`, tragedy: `url(#${id}t)`, halo })
  return (
    <svg viewBox="0 0 165 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FBC0D4" />
          <stop offset="1" stopColor="#E8457A" />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#E9699A" />
          <stop offset="1" stopColor="#A81F55" />
        </linearGradient>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: art }} />
    </svg>
  )
}

/** Velvet curtains, a gold valance, spotlights and the skyline: the stage the app's name sits on. */
export function StageSet({ skyline = true }: { skyline?: boolean }) {
  return (
    <>
      <div className="spotlight left-[18%] -rotate-[16deg]" />
      <div className="spotlight right-[18%] rotate-[16deg]" />
      <div className="curtain curtain-l" />
      <div className="curtain curtain-r" />
      <div className="valance absolute inset-x-0 top-0 z-10" />
      {skyline && <Skyline className="absolute inset-x-[9%] bottom-0 h-12 text-pink-500/75 sm:h-20" />}
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-transparent via-pink-500/60 to-transparent" />
    </>
  )
}

export function StageBanner() {
  return (
    <section className="relative mb-5 overflow-hidden rounded-3xl bg-[#22091B] text-white shadow-[0_18px_40px_-18px_rgba(90,20,60,0.8)]">
      <StageSet />
      <div className="relative z-10 flex items-center justify-center gap-2.5 px-[11%] pt-9 pb-16 sm:gap-5 sm:pt-12 sm:pb-24">
        <Masks className="h-16 w-[70px] shrink-0 drop-shadow-[0_6px_14px_rgba(232,69,122,0.45)] sm:h-28 sm:w-[124px]" />
        <div className="min-w-0">
          <h1>
            <Wordmark light className="text-[27px] sm:text-6xl" />
          </h1>
          <p className="mt-1.5 font-script text-[13px] text-pink-50 sm:mt-3 sm:text-2xl">
            <Tagline light />
          </p>
        </div>
      </div>
    </section>
  )
}
