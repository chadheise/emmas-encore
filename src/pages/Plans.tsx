import type { ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarClock, CalendarPlus, Plus, Star, Ticket, Bookmark, MapPin, Hourglass, Trash2, Wallet } from 'lucide-react'
import { useStore } from '../lib/store'
import { closingSoon, comingUp, countdown, dueToRate, upcomingSpend, wishlist } from '../lib/plans'
import { daysUntil, formatDate, money, plural, todayISO } from '../lib/format'
import { categoryColour } from '../lib/categories'
import { PageHeader, Segmented } from '../components/ui'
import { useToast } from '../components/Toast'
import type { Visit } from '../lib/types'
import { calendarFile, closingEvent, googleClosingLink, googleShowLink, showEvent } from '../lib/calendar'
import { useCalendarSheet, type CalendarLink } from '../components/CalendarSheet'

type Tab = 'booked' | 'wishlist'

export function Plans() {
  const { plans } = useStore()
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'wishlist' ? 'wishlist' : 'booked'
  const due = dueToRate(plans)
  const upcoming = comingUp(plans)
  const wish = wishlist(plans)
  const soon = new Set(closingSoon(plans).map((v) => v.id))
  const spend = upcomingSpend(plans)
  const calendar = useCalendarSheet()

  return (
    <div className="curtain-in mx-auto max-w-3xl">
      <PageHeader kicker="Plans" title={tab === 'booked' ? 'Coming up' : 'Wishlist'} />

      <div className="mb-5">
        <Segmented<Tab>
          size="lg"
          label="Plans"
          value={tab}
          onChange={(t) => setParams(t === 'wishlist' ? { tab: t } : {}, { replace: true })}
          options={[
            { value: 'booked', label: `Coming up${upcoming.length + due.length ? ` · ${upcoming.length + due.length}` : ''}` },
            { value: 'wishlist', label: `Wishlist${wish.length ? ` · ${wish.length}` : ''}` },
          ]}
        />
      </div>

      {tab === 'booked' ? (
        <div className="space-y-5">
          {due.length > 0 && (
            <section>
              <h2 className="mb-2 font-display text-xl font-bold">How was it?</h2>
              <div className="space-y-3">
                {due.map((v) => (
                  <PlanCard
                    key={v.id}
                    v={v}
                    highlight
                    action={
                      <Link to={`/rate/${v.id}`} className="btn-primary h-12 w-full sm:w-auto">
                        <Star className="h-5 w-5" /> Rate it
                      </Link>
                    }
                  />
                ))}
              </div>
            </section>
          )}
          {upcoming.length > 0 ? (
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="font-display text-xl font-bold">{plural(upcoming.length, 'ticket')} booked</h2>
                {spend > 0 && (
                  <span className="inline-flex items-center gap-1 text-sm text-muted">
                    <Wallet className="h-4 w-4" /> {money(spend, true)} to come
                  </span>
                )}
              </div>
              {upcoming.filter((v) => v.date).length > 1 && (
                <button
                  className="btn-ghost mb-3 h-11 w-full sm:w-auto"
                  onClick={() =>
                    calendar.open({
                      heading: 'Add your shows to your calendar',
                      links: upcoming.map(showLink).filter((l): l is CalendarLink => !!l),
                      fileName: 'coming-up',
                      ics: calendarFile(upcoming.map((v) => showEvent(v))),
                    })
                  }
                >
                  <CalendarPlus className="h-5 w-5" /> Add all to my calendar
                </button>
              )}
              <div className="space-y-3">
                {upcoming.map((v) => (
                  <PlanCard key={v.id} v={v} />
                ))}
              </div>
            </section>
          ) : (
            due.length === 0 && (
              <Empty icon={Ticket}>No tickets booked. When you buy one, add it here and it’ll remind you on the day, then ask how it was.</Empty>
            )
          )}
          <Link to="/add?status=booked" className="btn-primary h-14 w-full text-lg">
            <Plus className="h-5 w-5" /> Add a booked show
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {wish.length === 0 ? (
            <Empty icon={Bookmark}>Shows you want to see. Add a closing date and you’ll get a nudge two weeks before it ends.</Empty>
          ) : (
            <div className="space-y-3">
              {wish.map((v) => (
                <WishCard key={v.id} v={v} closing={soon.has(v.id)} />
              ))}
            </div>
          )}
          <Link to="/add?status=wishlist" className="btn-primary h-14 w-full text-lg">
            <Plus className="h-5 w-5" /> Add to wishlist
          </Link>
        </div>
      )}
      {calendar.sheet}
    </div>
  )
}

/** A booked show as a row in the calendar sheet. */
function showLink(v: Visit): CalendarLink | null {
  const href = googleShowLink(v)
  if (!href || !v.date) return null
  return { key: v.id, title: v.title, sub: [formatDate(v.date), v.venue].filter(Boolean).join(' · '), href }
}

function Empty({ icon: Icon, children }: { icon: typeof Ticket; children: string }) {
  return (
    <div className="rounded-3xl bg-surface-2 p-6 text-center ring-1 ring-line/70">
      <Icon className="mx-auto h-8 w-8 text-pink-400" aria-hidden />
      <p className="mt-2 text-muted">{children}</p>
    </div>
  )
}

function PlanCard({ v, action, highlight }: { v: Visit; action?: ReactNode; highlight?: boolean }) {
  const d = v.date ? daysUntil(v.date) : null
  const calendar = useCalendarSheet()
  const link = showLink(v)
  return (
    <article
      className={`relative overflow-hidden rounded-3xl p-4 ring-1 ${highlight ? 'bg-gradient-to-br from-pink-50 to-surface ring-pink-300 dark:from-pink-900/40 dark:ring-pink-700' : 'bg-surface ring-line/70'}`}
    >
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: categoryColour(v.category) }} />
      <div className="flex flex-wrap items-center gap-3 pl-2">
        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-100">
          {v.date && (
            <>
              <span className="text-[11px] font-semibold uppercase">{formatDate(v.date, { month: 'short' })}</span>
              <span className="font-display text-2xl leading-none font-bold">{Number(v.date.slice(8))}</span>
            </>
          )}
        </div>
        <Link to={`/visit/${v.id}`} className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-snug font-bold">{v.title}</h3>
          <p className="truncate text-sm text-muted">
            {[v.date && countdown(v.date), v.time === 'matinee' ? 'Matinée' : v.time === 'evening' ? 'Evening' : null, v.venue]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {(v.seat || v.people.length > 0 || v.pricePaid != null) && (
            <p className="truncate text-xs text-muted">
              {[v.seat, v.people.length ? `with ${v.people.join(', ')}` : null, v.pricePaid != null ? money(v.pricePaid) : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </Link>
        {d === 0 && !action && <span className="rounded-full bg-pink-500 px-3 py-1 text-xs font-bold text-white">Tonight!</span>}
        {!action && link && d != null && d >= 0 && (
          <button
            className="btn-ghost h-11 w-11 shrink-0 px-0!"
            aria-label={`Add ${v.title} to my calendar`}
            title="Add to my calendar"
            onClick={() =>
              calendar.open({ heading: `Add ${v.title} to your calendar`, links: [link], fileName: v.title, ics: calendarFile([showEvent(v)]) })
            }
          >
            <CalendarPlus className="h-5 w-5" />
          </button>
        )}
        {action && <div className="w-full sm:w-auto">{action}</div>}
      </div>
      {calendar.sheet}
    </article>
  )
}

function WishCard({ v, closing }: { v: Visit; closing: boolean }) {
  const { deleteVisit, restoreVisit } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const left = v.closingDate ? daysUntil(v.closingDate) : null
  const calendar = useCalendarSheet()
  const remind = () => {
    const href = googleClosingLink(v, todayISO())
    if (!href) return
    calendar.open({
      heading: `A reminder before ${v.title} closes`,
      links: [{ key: v.id, title: v.title, href }],
      fileName: `${v.title} closing`,
      ics: calendarFile([closingEvent(v)]),
    })
  }
  return (
    <article
      className={`relative overflow-hidden rounded-3xl p-4 ring-1 ${closing ? 'bg-gradient-to-br from-gold-300/30 to-surface ring-gold-400/60' : 'bg-surface ring-line/70'}`}
    >
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: categoryColour(v.category) }} />
      <Link to={`/visit/${v.id}`} className="block pl-2">
        <h3 className="font-display text-lg leading-snug font-bold">{v.title}</h3>
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
          {v.venue && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {v.venue}
            </span>
          )}
          {v.closingDate && (
            <span className={`inline-flex items-center gap-1 ${closing ? 'font-semibold text-gold-700 dark:text-gold-300' : ''}`}>
              <Hourglass className="h-3.5 w-3.5" />
              {left != null && left < 0
                ? 'Closed'
                : left === 0
                  ? 'Closes today!'
                  : `Closes ${formatDate(v.closingDate, { day: 'numeric', month: 'short' })}${left != null && left <= 14 ? ` · ${plural(left, 'day')} left` : ''}`}
            </span>
          )}
        </p>
        {v.notes && <p className="mt-1 line-clamp-2 text-sm">{v.notes}</p>}
      </Link>
      {left != null && left >= 0 && (
        <button className="ml-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-pink-700 dark:text-pink-300" onClick={remind}>
          <CalendarPlus className="h-4 w-4" aria-hidden /> Remind me before it closes
        </button>
      )}
      <div className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2 pl-2">
        <button className="btn-primary h-12 px-3! whitespace-nowrap" onClick={() => navigate(`/visit/${v.id}?status=booked`)}>
          <CalendarClock className="h-5 w-5" /> Booked it
        </button>
        <button className="btn-ghost h-12" onClick={() => navigate(`/visit/${v.id}?status=seen`)}>
          Seen it
        </button>
        <button
          className="btn-ghost h-12 w-12 px-0!"
          aria-label={`Remove ${v.title}`}
          onClick={() => {
            deleteVisit(v.id)
            toast({ message: `Removed ${v.title}`, action: { label: 'Undo', onClick: () => restoreVisit(v.id) } })
          }}
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>
      {calendar.sheet}
    </article>
  )
}
