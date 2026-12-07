import type { Visit } from './types'
import { EXTRA_FIELDS, fromParsed } from './importer'

/**
 * Emma's 2023–2026 history (data/emma-history.json), loaded into a new device's diary on first visit.
 * IDs are fixed (year + list position) so loading it again never doubles up.
 */
/** Bump when data/emma-history.json changes, so devices that already loaded it pick up the fixes. */
export const SEED_VERSION = 5
export const SEED_STAMP = '2026-01-01T00:00:00.000Z'

/**
 * Untouched history shows are stamped with a time inside 1 Jan 2026 00:00:00 (before any real edit), with the
 * history version as milliseconds. Every device refreshes to the same content with the same stamp, and the stamp
 * is newer than the last version's, so the Google Sheet sync takes the refresh instead of keeping the older copy.
 */
export const seedStamp = (version: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, 0, version)).toISOString()
const isSeedStamp = (s: string) => s.startsWith('2026-01-01T00:00:00.')

export async function loadSeed(): Promise<Visit[]> {
  const { default: data } = await import('../../data/emma-history.json')
  return fromParsed(data).visits.map((v, i) => ({
    ...v,
    id: `emma-${v.year}-${v.seq ?? i}`,
    createdAt: SEED_STAMP,
    updatedAt: SEED_STAMP,
  }))
}

/**
 * Bring an older copy of the history up to date. Shows she hasn't touched take the new venue, category, title
 * and details (format, origin, tags…); shows she has edited only gain what they're still missing.
 * Her own shows are never changed.
 */
export function refreshSeed(current: Visit[], seed: Visit[], version = SEED_VERSION, now = new Date().toISOString()): Visit[] {
  const byId = new Map(seed.map((s) => [s.id, s]))
  const blank = (x: unknown) => x == null || x === '' || (Array.isArray(x) && !x.length)
  return current.map((v) => {
    const s = byId.get(v.id)
    if (!s || v.deleted) return v
    const fresh = isSeedStamp(v.updatedAt)
    const out: Visit = fresh ? { ...v, venue: s.venue, category: s.category, title: s.title } : v.venue.trim() ? { ...v } : { ...v, venue: s.venue }
    for (const f of [...EXTRA_FIELDS, 'seat'] as const) {
      if (blank(s[f])) continue
      if (fresh || blank(out[f])) (out as unknown as Record<string, unknown>)[f] = s[f]
    }
    if (JSON.stringify(out) === JSON.stringify(v)) return v
    // Changed: stamp it so the change syncs. Shows she edited count as edited now; untouched ones stay "untouched".
    return { ...out, updatedAt: fresh ? seedStamp(version) : now }
  })
}
