import { useId } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MapPin, Users, Armchair } from 'lucide-react'
import type { Visit } from '../lib/types'
import { whenLabel } from '../lib/when'
import { categoryColour } from '../lib/categories'
import { CategoryPill } from './CategoryPill'
import { RatingBadge } from './RatingBadge'
import { Poster } from './Poster'
import { useStore } from '../lib/store'

export function TicketCard({ visit, showDate = true }: { visit: Visit; showDate?: boolean }) {
  const { settings } = useStore()
  const titleId = useId()
  const poster = settings.posters !== false
  const d = visit.date ? new Date(visit.date + 'T00:00') : null
  // Undated shows sit under a "2026 · no exact date" heading, so they skip the date stub.
  const stub = showDate && d
  return (
    <Link
      to={`/visit/${visit.id}`}
      // Name the link from its title: browsers don't take a link's name from inside an <article>.
      aria-labelledby={titleId}
      className="group block drop-shadow-[0_6px_14px_rgba(184,35,90,0.10)] transition-transform active:scale-[0.99] dark:drop-shadow-none"
    >
      <article className="ticket flex min-h-[104px] items-stretch">
        {poster ? (
          <Poster show={visit} size="thumb" className="w-12 shrink-0 rounded-l-[18px] sm:w-14" />
        ) : (
          <div className="absolute inset-y-0 left-0 w-1.5 rounded-l-[18px]" style={{ background: categoryColour(visit.category) }} />
        )}
        {stub && (
          <div className="flex w-14 shrink-0 flex-col items-center justify-center pl-2 text-center">
            <>
                <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                  {d!.toLocaleDateString('en-GB', { weekday: 'short' })}
                </span>
                <span className="font-display text-2xl leading-none font-bold">{d!.getDate()}</span>
                <span className="text-[11px] font-semibold tracking-wider text-pink-600 uppercase dark:text-pink-300">
                  {d!.toLocaleDateString('en-GB', { month: 'short' })}
                </span>
            </>
          </div>
        )}
        <div className={`min-w-0 flex-1 py-3 pr-[92px] ${stub ? 'pl-2' : poster ? 'pl-3' : 'pl-5'}`}>
          <div className="flex items-start gap-1.5">
            <h3 id={titleId} className="font-display text-lg leading-snug font-bold group-hover:text-pink-600 dark:group-hover:text-pink-300">
              {visit.title}
            </h3>
            {visit.favourite && <Heart className="mt-1.5 h-4 w-4 shrink-0 fill-pink-500 text-pink-500" aria-label="Favourite" />}
          </div>
          {visit.venue && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate">{visit.venue}</span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <CategoryPill category={visit.category} />
            {visit.format && <span className="font-semibold">{visit.format}</span>}
            {visit.recorded && <span className="rounded-full bg-surface-2 px-2 py-0.5 ring-1 ring-line">Screening</span>}
            {!showDate && <span>{whenLabel(visit)}</span>}
            {visit.seat && (
              <span className="inline-flex items-center gap-1">
                <Armchair className="h-3.5 w-3.5" aria-hidden />
                {visit.seat}
              </span>
            )}
            {visit.people.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" aria-hidden />
                {visit.people.join(', ')}
              </span>
            )}
          </div>
        </div>
        <div className="ticket-perf" aria-hidden />
        <div className="absolute inset-y-0 right-0 flex w-[76px] items-center justify-center">
          <RatingBadge rating={visit.rating} tenPlus={visit.tenPlus} />
        </div>
      </article>
    </Link>
  )
}
