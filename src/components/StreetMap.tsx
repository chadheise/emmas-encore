import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { MapVenue } from '../lib/places'

/** OpenStreetMap's own tiles: free for light use like this, with credit, and no key. Dark mode darkens them with a CSS filter (.street-map in index.css). */
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

/**
 * A real, zoomable street map (Leaflet), with a pin per venue sized by visits. Needs an internet
 * connection for the map tiles; loaded only when she switches to it.
 */
export default function StreetMap({
  venues,
  selected,
  onSelect,
}: {
  venues: MapVenue[]
  selected: string | null
  onSelect: (key: string | null) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const markers = useRef(new Map<string, L.CircleMarker>())
  const [online, setOnline] = useState(() => navigator.onLine)
  const pick = useRef(onSelect)
  useEffect(() => {
    pick.current = onSelect
  })

  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    addEventListener('online', up)
    addEventListener('offline', down)
    return () => {
      removeEventListener('online', up)
      removeEventListener('offline', down)
    }
  }, [])

  // Create the map once.
  useEffect(() => {
    if (!box.current) return
    const m = L.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([51.511, -0.125], 13)
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(m)
    m.on('click', () => pick.current(null))
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
  }, [])

  // Pins.
  useEffect(() => {
    const m = map.current
    if (!m) return
    const layer = L.layerGroup().addTo(m)
    const max = Math.max(1, ...venues.map((v) => v.count))
    markers.current.clear()
    for (const v of [...venues].sort((a, b) => b.count - a.count)) {
      const tenPlus = v.visits.some((x) => x.tenPlus)
      const marker = L.circleMarker(v.at, {
        radius: 5 + 9 * Math.sqrt(v.count / max),
        color: tenPlus ? '#D4A73C' : '#ffffff',
        weight: tenPlus ? 3 : 2,
        fillColor: '#E8457A',
        fillOpacity: 0.85,
      }).addTo(layer)
      marker.bindTooltip(`${v.name} · ${v.count}`, { direction: 'top', offset: [0, -6] })
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e)
        pick.current(v.key)
      })
      markers.current.set(v.key, marker)
    }
    if (venues.length) m.fitBounds(L.latLngBounds(venues.map((v) => v.at)).pad(0.15), { maxZoom: 15 })
    return () => {
      layer.remove()
    }
  }, [venues])

  // Highlight the chosen venue and bring it into view.
  useEffect(() => {
    for (const [key, marker] of markers.current) {
      const on = key === selected
      marker.setStyle({ fillColor: on ? '#B8235A' : '#E8457A' })
      if (on) {
        marker.bringToFront()
        map.current?.panTo(marker.getLatLng())
      }
    }
  }, [selected, venues])

  return (
    <div className="relative">
      <div
        ref={box}
        className="street-map z-0 h-[22rem] w-full overflow-hidden rounded-2xl sm:h-[28rem]"
        role="application"
        aria-label="Street map of the venues"
      />
      {!online && (
        <p className="absolute inset-x-3 top-3 z-[500] rounded-xl bg-surface/95 p-3 text-sm shadow ring-1 ring-line">
          You’re offline, so the street map can’t load. The illustrated map works without a connection.
        </p>
      )}
    </div>
  )
}
