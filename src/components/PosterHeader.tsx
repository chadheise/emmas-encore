import { useId, useMemo, type ReactNode } from 'react'
import { posterBanner, type PosterInput } from '../lib/poster'

/**
 * A page heading set into a wide version of the show's poster: the poster's colours and pattern run
 * behind the title, its drawing sits on the right like a spotlit prop, and the playbill's inner border
 * frames both. The title is real text, so it reads the same to screen readers as any heading.
 */
export function PosterHeader({
  show,
  kicker,
  title,
  footer,
  action,
}: {
  show: PosterInput
  kicker?: ReactNode
  title: ReactNode
  /** A small line under the title, like the poster's venue and year. */
  footer?: ReactNode
  /** A button in the top corner, such as Close. */
  action?: ReactNode
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { title: t, category, format } = show
  const b = useMemo(() => posterBanner({ title: t, category, format }, id), [t, category, format, id])
  return (
    <header
      className="poster-header relative isolate mb-5 overflow-hidden rounded-3xl shadow-[0_18px_40px_-22px_rgba(45,27,46,0.75)]"
      style={{ backgroundColor: b.bg, color: b.ink }}
    >
      <span className="absolute inset-0 -z-10 [&>svg]:h-full [&>svg]:w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: b.backdrop }} />
      <span
        className="poster-header-art absolute right-4 bottom-3 -z-10 h-[104px] w-[104px] sm:right-16 sm:bottom-1/2 sm:h-36 sm:w-36 sm:translate-y-1/2 [&>svg]:h-full [&>svg]:w-full"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: b.art }}
      />
      {/* The playbill's thin inner border. */}
      <span
        className="pointer-events-none absolute inset-1.5 rounded-[20px] border opacity-80"
        style={{ borderColor: b.accent }}
        aria-hidden="true"
      />
      {action && <div className="absolute top-3 right-3">{action}</div>}
      <div className="flex min-h-44 flex-col justify-center py-6 pr-32 pl-6 sm:pr-56 sm:pl-8">
        {kicker && (
          <p className="text-xs font-semibold tracking-[0.18em] uppercase" style={{ color: b.label }}>
            {kicker}
          </p>
        )}
        <h1
          className="font-display text-3xl leading-tight font-extrabold [overflow-wrap:anywhere] sm:text-4xl"
          style={{ textShadow: b.dark ? '0 1px 10px rgba(0,0,0,0.25)' : '0 1px 10px rgba(255,255,255,0.6)' }}
        >
          {title}
        </h1>
        <span className="mt-2.5 block h-0.5 w-14" style={{ backgroundColor: b.accent }} aria-hidden="true" />
        {footer && <p className="mt-2 text-[11px] font-semibold tracking-[0.12em] uppercase opacity-90">{footer}</p>}
      </div>
    </header>
  )
}
