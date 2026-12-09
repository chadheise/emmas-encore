import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Repeat, Wallet, Users, MapPin, Star, Drama } from 'lucide-react'
import { useStore } from '../lib/store'
import { byPerson, byShow, byVenue, moneyStats, summary } from '../lib/stats'
import { formatAverage } from '../lib/rating'
import { money, plural } from '../lib/format'
import { TicketCard } from '../components/TicketCard'
import { PageHeader, StatTile } from '../components/ui'
import { Poster } from '../components/Poster'

type Kind = 'show' | 'venue' | 'person'

const LABELS: Record<Kind, string> = { show: 'Show', venue: 'Venue', person: 'Show buddy' }

export function GroupDetail({ kind }: { kind: Kind }) {
  const { key = '' } = useParams()
  const { visits } = useStore()
  const group = useMemo(() => {
    const fn = kind === 'show' ? byShow : kind === 'venue' ? byVenue : byPerson
    return fn(visits).find((g) => g.key === key)
  }, [visits, kind, key])

  if (!group)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">Nothing here yet.</p>
        <Link to="/" className="btn-primary mt-6">
          Back to diary
        </Link>
      </div>
    )

  const s = summary(group.visits)
  const m = moneyStats(group.visits)
  const second = kind === 'show' ? byVenue(group.visits) : byShow(group.visits)
  const companions = kind === 'person' ? [] : byPerson(group.visits)

  return (
    <div className="curtain-in">
      <button onClick={() => history.back()} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-pink-600 dark:text-pink-300">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className={kind === 'show' ? 'mb-6 flex flex-col gap-5 sm:flex-row sm:items-start' : ''}>
        {kind === 'show' && (
          <Poster
            show={{
              title: group.name,
              category: group.visits[0].category,
              format: group.visits.find((v) => v.format)?.format,
              venue: second.length === 1 ? second[0].name : undefined,
              year: group.visits[0].year,
            }}
            className="mx-auto w-44 shrink-0 rounded-2xl shadow-[0_18px_40px_-18px_rgba(45,27,46,0.7)] ring-1 ring-black/5 sm:mx-0 sm:w-48"
          />
        )}
        <div className="min-w-0 flex-1">
          <PageHeader kicker={LABELS[kind]} title={group.name} />
          <div className={`grid grid-cols-2 gap-3 ${kind === 'show' ? 'lg:grid-cols-4' : 'mb-6 sm:grid-cols-4'}`}>
            <StatTile label={kind === 'show' ? 'Times seen' : 'Shows'} value={s.count} icon={Repeat} />
            <StatTile label="Avg rating" value={formatAverage(s.avgScore)} icon={Star} gold={s.avgScore != null && s.avgScore > 10} />
            <StatTile label="Spent" value={money(m.totalPaid, true)} sub={m.saved > 0 ? `saved ${money(m.saved, true)}` : undefined} icon={Wallet} />
            <StatTile label="10+ nights" value={s.tenPlusCount} gold={s.tenPlusCount > 0} />
          </div>
        </div>
      </div>

      {(second.length > 1 || companions.length > 0) && (
        <div className="mb-6 flex flex-wrap gap-2 text-sm">
          {second.length > 1 &&
            second.slice(0, 8).map((g) => (
              <Link
                key={g.key}
                to={`/${kind === 'show' ? 'venue' : 'show'}/${encodeURIComponent(g.key)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 ring-1 ring-line hover:ring-pink-300"
              >
                {kind === 'show' ? <MapPin className="h-3.5 w-3.5 text-pink-500" /> : <Drama className="h-3.5 w-3.5 text-pink-500" />}
                {g.name} <span className="text-muted">×{g.count}</span>
              </Link>
            ))}
          {companions.slice(0, 8).map((p) => (
            <Link
              key={p.key}
              to={`/person/${encodeURIComponent(p.key)}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-pink-100 px-3 py-1.5 text-pink-800 hover:bg-pink-200 dark:bg-pink-900/50 dark:text-pink-100"
            >
              <Users className="h-3.5 w-3.5" />
              {p.name} <span className="opacity-70">×{p.count}</span>
            </Link>
          ))}
        </div>
      )}

      <h2 className="mb-3 font-display text-xl font-bold">{plural(group.visits.length, 'visit')}</h2>
      <div className="grid gap-3 lg:grid-cols-2">
        {group.visits.map((v) => (
          <TicketCard key={v.id} visit={v} showDate={false} />
        ))}
      </div>
    </div>
  )
}
