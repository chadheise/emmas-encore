import { useMemo, type KeyboardEvent } from 'react'
import { AREA_LABELS, boundsOf, inside, PARKS, projector, THAMES, THEATRELAND, type LatLng, type MapVenue } from '../lib/places'

export type MapZoom = 'theatreland' | 'london'

const W = 400
const H = 320

/** A smooth path through points (Catmull-Rom as cubic Béziers). */
function smooth(pts: [number, number][]): string {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

interface Pin {
  key: string
  name: string
  count: number
  at: LatLng
  hasTenPlus: boolean
  /** The Theatreland bubble on the London view. */
  cluster?: boolean
}

/**
 * A hand-drawn style map of London: the Thames, the big parks and a few neighbourhood names, with a
 * pin for each venue sized by how often she's been. On the London view, every venue in Theatreland
 * is gathered into one bubble that zooms in when tapped.
 */
export function IllustratedMap({
  venues,
  zoom,
  onZoom,
  selected,
  onSelect,
}: {
  venues: MapVenue[]
  zoom: MapZoom
  onZoom: (z: MapZoom) => void
  selected: string | null
  onSelect: (key: string | null) => void
}) {
  const { pins, bounds } = useMemo(() => {
    const tenPlus = (v: MapVenue) => v.visits.some((x) => x.tenPlus)
    if (zoom === 'theatreland') {
      const pins: Pin[] = venues
        .filter((v) => inside(THEATRELAND, v.at))
        .map((v) => ({ key: v.key, name: v.name, count: v.count, at: v.at, hasTenPlus: tenPlus(v) }))
      return { pins, bounds: THEATRELAND }
    }
    const inTown = venues.filter((v) => inside(THEATRELAND, v.at))
    const pins: Pin[] = venues
      .filter((v) => !inside(THEATRELAND, v.at))
      .map((v) => ({ key: v.key, name: v.name, count: v.count, at: v.at, hasTenPlus: tenPlus(v) }))
    if (inTown.length)
      pins.push({
        key: '__theatreland',
        name: 'Theatreland',
        count: inTown.reduce((n, v) => n + v.count, 0),
        at: [(THEATRELAND.north + THEATRELAND.south) / 2, (THEATRELAND.west + THEATRELAND.east) / 2],
        hasTenPlus: inTown.some(tenPlus),
        cluster: true,
      })
    // Always include central London so the map has its bearings, then fit everything she's been to.
    const b = boundsOf([...pins.map((p) => p.at), [THEATRELAND.north, THEATRELAND.west], [THEATRELAND.south, THEATRELAND.east]], 0.1)!
    return { pins, bounds: b }
  }, [venues, zoom])

  const { project, scale } = useMemo(() => projector(bounds, W, H), [bounds])
  const river = useMemo(() => smooth(THAMES.map(project)), [project])
  const riverWidth = Math.min(22, Math.max(3, scale * 0.0024))
  const maxCount = Math.max(1, ...pins.map((p) => p.count))
  const radius = (p: Pin) =>
    p.cluster ? 18 + 6 * Math.sqrt(p.count / maxCount) : 4 + (zoom === 'theatreland' ? 7 : 6) * Math.sqrt(p.count / maxCount)
  // Biggest first, so small pins sit on top and stay tappable.
  const ordered = [...pins].sort((a, b) => b.count - a.count)

  const choose = (p: Pin) => (p.cluster ? onZoom('theatreland') : onSelect(selected === p.key ? null : p.key))
  const onKey = (e: KeyboardEvent, p: Pin) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(p)
    }
  }

  // On the London view, labels under the Theatreland bubble are left out.
  const bubble = pins.find((p) => p.cluster)
  const labels = AREA_LABELS.filter((a) => a.zoom === 'both' || a.zoom === zoom).filter((a) => {
    if (!bubble) return true
    const [x, y] = project(a.at)
    const [bx, by] = project(bubble.at)
    return Math.hypot(x - bx, y - by) > radius(bubble) + 34
  })
  const sel = pins.find((p) => p.key === selected)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block h-auto w-full touch-manipulation select-none"
      role="group"
      aria-label={zoom === 'theatreland' ? 'Map of Theatreland' : 'Map of London'}
    >
      <defs>
        <pattern id="map-dots" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.8" className="fill-pink-200 dark:fill-plum-700" />
        </pattern>
      </defs>
      <rect width={W} height={H} className="fill-pink-50 dark:fill-plum-900" />
      <rect width={W} height={H} fill="url(#map-dots)" />

      {PARKS.map((p) => {
        const [x, y] = project(p.at)
        const k = Math.cos((p.at[0] * Math.PI) / 180)
        const rx = p.rx * k * scale
        const ry = p.ry * scale
        if (rx < 1.5) return null
        return (
          <g key={p.name}>
            <ellipse cx={x} cy={y} rx={rx} ry={ry} className="fill-[#cfe3c6] dark:fill-[#2f4230]" />
            {p.label && rx > 22 && (
              <text x={x} y={y + 3} textAnchor="middle" className="fill-[#5d7a52] text-[8px] font-semibold italic dark:fill-[#9cbc8f]">
                {p.name}
              </text>
            )}
          </g>
        )
      })}

      <path
        d={river}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={riverWidth}
        className="stroke-[#bcd3ee] dark:stroke-[#33476b]"
      />
      <path
        d={river}
        fill="none"
        strokeLinecap="round"
        strokeWidth={Math.max(0.6, riverWidth * 0.08)}
        strokeDasharray="6 8"
        className="stroke-white/70 dark:stroke-white/20"
      />

      {labels.map((a) => {
        const [x, y] = project(a.at)
        if (x < 20 || x > W - 20 || y < 10 || y > H - 6) return null
        return (
          <text key={a.name} x={x} y={y} textAnchor="middle" className="fill-muted text-[9px] font-semibold tracking-[0.14em] uppercase opacity-70">
            {a.name}
          </text>
        )
      })}

      {ordered.map((p) => {
        const [x, y] = project(p.at)
        const r = radius(p)
        const on = p.key === selected
        return (
          <g
            key={p.key}
            role="button"
            tabIndex={0}
            aria-label={p.cluster ? `Theatreland: ${p.count} visits. Zoom in` : `${p.name}: ${p.count} ${p.count === 1 ? 'visit' : 'visits'}`}
            aria-pressed={p.cluster ? undefined : on}
            onClick={() => choose(p)}
            onKeyDown={(e) => onKey(e, p)}
            className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-pink-700"
          >
            {/* A larger, invisible target for fingers. */}
            <circle cx={x} cy={y} r={Math.max(r, 12)} fill="transparent" stroke="transparent" strokeWidth={3} />
            <circle
              cx={x}
              cy={y}
              r={r}
              className={p.cluster ? 'fill-plum-800/85 dark:fill-pink-700/85' : on ? 'fill-pink-700' : 'fill-pink-500/80'}
              stroke={p.hasTenPlus ? '#D4A73C' : '#fff'}
              strokeWidth={p.hasTenPlus ? 2.4 : 1.5}
            />
            {(p.cluster || r >= 10) && (
              <text x={x} y={y + 3.5} textAnchor="middle" className="pointer-events-none fill-white text-[10px] font-bold">
                {p.count}
              </text>
            )}
            {p.cluster && (
              <text x={x} y={y + r + 11} textAnchor="middle" className="pointer-events-none fill-ink text-[9px] font-bold">
                Theatreland · tap to zoom
              </text>
            )}
          </g>
        )
      })}

      {sel &&
        !sel.cluster &&
        (() => {
          const [x, y] = project(sel.at)
          const r = radius(sel)
          const above = y - r - 8 > 14
          const ty = above ? y - r - 7 : y + r + 14
          const anchor = x < 80 ? 'start' : x > W - 80 ? 'end' : 'middle'
          return (
            <text
              x={x}
              y={ty}
              textAnchor={anchor}
              className="pointer-events-none fill-ink text-[11px] font-bold"
              paintOrder="stroke"
              stroke="var(--bg)"
              strokeWidth={4}
              strokeLinejoin="round"
            >
              {sel.name}
            </text>
          )
        })()}
    </svg>
  )
}
