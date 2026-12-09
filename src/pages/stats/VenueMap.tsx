import { lazy, Suspense, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Star } from 'lucide-react'
import type { Visit } from '../../lib/types'
import { inside, mapVenues, THEATRELAND } from '../../lib/places'
import { formatAverage } from '../../lib/rating'
import { plural } from '../../lib/format'
import { KEYS } from '../../lib/storage'
import { Card, CardTitle, Segmented } from '../../components/ui'
import { IllustratedMap, type MapZoom } from '../../components/IllustratedMap'

const StreetMap = lazy(() => import('../../components/StreetMap'))

type Style = 'illustrated' | 'street'

function savedStyle(): Style {
  try {
    return localStorage.getItem(KEYS.mapStyle) === 'street' ? 'street' : 'illustrated'
  } catch {
    return 'illustrated'
  }
}

/** Stats → Map: where she's been, as an illustrated map or a real street map. */
export function VenueMap({ vs }: { vs: Visit[] }) {
  const { placed, unplaced } = useMemo(() => mapVenues(vs), [vs])
  const [style, setStyle] = useState<Style>(savedStyle)
  const anyInTown = placed.some((v) => inside(THEATRELAND, v.at))
  const allInTown = placed.every((v) => inside(THEATRELAND, v.at))
  const [zoom, setZoom] = useState<MapZoom>(anyInTown ? 'theatreland' : 'london')
  const [selected, setSelected] = useState<string | null>(null)
  const chosen = placed.find((v) => v.key === selected)

  const changeStyle = (s: Style) => {
    setStyle(s)
    try {
      localStorage.setItem(KEYS.mapStyle, s)
    } catch {
      // Not saved; fine.
    }
  }
  const changeZoom = (z: MapZoom) => {
    setZoom(z)
    if (chosen && z === 'theatreland' && !inside(THEATRELAND, chosen.at)) setSelected(null)
  }

  const shown = style === 'illustrated' && zoom === 'theatreland' ? placed.filter((v) => inside(THEATRELAND, v.at)) : placed
  const visitsShown = shown.reduce((n, v) => n + v.count, 0)

  if (!placed.length)
    return (
      <Card>
        <CardTitle icon={MapPin}>Map</CardTitle>
        <p className="text-muted">Add venues to your shows and they’ll appear here on a map of London.</p>
      </Card>
    )

  return (
    <div className="space-y-4">
      <Card className="p-3! sm:p-4!">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Segmented<Style>
            label="Map style"
            value={style}
            onChange={changeStyle}
            options={[
              { value: 'illustrated', label: 'Illustrated' },
              { value: 'street', label: 'Street map' },
            ]}
          />
          {style === 'illustrated' && anyInTown && !allInTown && (
            <Segmented<MapZoom>
              label="Area"
              value={zoom}
              onChange={changeZoom}
              options={[
                { value: 'theatreland', label: 'Theatreland' },
                { value: 'london', label: 'All London' },
              ]}
            />
          )}
        </div>

        <div className="overflow-hidden rounded-2xl ring-1 ring-line/70">
          {style === 'illustrated' ? (
            <IllustratedMap venues={placed} zoom={zoom} onZoom={changeZoom} selected={selected} onSelect={setSelected} />
          ) : (
            <Suspense fallback={<div className="flex h-[22rem] items-center justify-center text-muted sm:h-[28rem]">Loading the map…</div>}>
              <StreetMap venues={placed} selected={selected} onSelect={setSelected} />
            </Suspense>
          )}
        </div>

        <p className="mt-2 text-xs text-muted">
          {plural(shown.length, 'venue')} · {plural(visitsShown, 'visit')}. Bigger pins mean more visits; a gold ring means a 10+ night there. Tap a
          pin for details.
        </p>
      </Card>

      {chosen && (
        <Card className="curtain-in">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display text-xl font-bold">{chosen.name}</h3>
              <p className="text-sm text-muted">
                {plural(chosen.count, 'visit')}
                {chosen.avg != null && (
                  <>
                    {' '}
                    · <Star className="inline h-3.5 w-3.5 -translate-y-px" aria-hidden /> avg {formatAverage(chosen.avg)}
                  </>
                )}
                {chosen.approximate && ' · placed by neighbourhood'}
              </p>
            </div>
            <Link to={`/venue/${encodeURIComponent(chosen.key)}`} className="btn-primary h-11 shrink-0">
              See shows
            </Link>
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {chosen.visits.slice(0, 5).map((v) => (
              <li key={v.id} className="flex justify-between gap-3">
                <Link to={`/visit/${v.id}`} className="truncate font-semibold hover:text-pink-600 dark:hover:text-pink-300">
                  {v.title}
                </Link>
                <span className="shrink-0 text-muted">{v.date ? v.date.slice(0, 4) : v.year}</span>
              </li>
            ))}
            {chosen.visits.length > 5 && <li className="text-muted">and {chosen.visits.length - 5} more</li>}
          </ul>
        </Card>
      )}

      {unplaced.length > 0 && (
        <p className="px-1 text-sm text-muted">
          Not on the map:{' '}
          {unplaced.map((g, i) => (
            <span key={g.key}>
              {i > 0 && ', '}
              <Link to={`/venue/${encodeURIComponent(g.key)}`} className="underline decoration-line underline-offset-2">
                {g.name}
              </Link>
            </span>
          ))}
          .
        </p>
      )}
    </div>
  )
}
