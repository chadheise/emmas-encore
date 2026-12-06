import type { Visit } from './types'
import { EXTRA_FIELDS, fromParsed } from './importer'

/**
 * Emma's 2023–2026 history (data/emma-history.json), loaded into a new device's diary on first visit.
 * IDs are fixed (year + list position) so two devices syncing through the cloud don't double up.
 */
/** Bump when data/emma-history.json changes, so devices that already loaded it pick up the fixes. */
export const SEED_VERSION = 4
export const SEED_STAMP = '2026-01-01T00:00:00.000Z'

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
export function refreshSeed(current: Visit[], seed: Visit[]): Visit[] {
  const byId = new Map(seed.map((s) => [s.id, s]))
  const blank = (x: unknown) => x == null || x === '' || (Array.isArray(x) && !x.length)
  return current.map((v) => {
    const s = byId.get(v.id)
    if (!s || v.deleted) return v
    const fresh = v.updatedAt === SEED_STAMP
    const out: Visit = fresh ? { ...v, venue: s.venue, category: s.category, title: s.title } : v.venue.trim() ? { ...v } : { ...v, venue: s.venue }
    for (const f of [...EXTRA_FIELDS, 'seat'] as const) {
      if (blank(s[f])) continue
      if (fresh || blank(out[f])) (out as unknown as Record<string, unknown>)[f] = s[f]
    }
    return out
  })
}
