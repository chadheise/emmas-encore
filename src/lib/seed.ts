import type { Visit } from './types'
import { fromParsed } from './importer'

/**
 * Emma's 2023–2026 history (data/emma-history.json), loaded into a new device's diary on first visit.
 * IDs are fixed (year + list position) so two devices syncing through the cloud don't double up.
 */
/** Bump when data/emma-history.json changes, so devices that already loaded it pick up the fixes. */
export const SEED_VERSION = 2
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
 * Bring an older copy of the history up to date. Shows she hasn't touched take the new venue, category and title;
 * shows she has edited only gain a venue if theirs is still blank. Her own shows are never changed.
 */
export function refreshSeed(current: Visit[], seed: Visit[]): Visit[] {
  const byId = new Map(seed.map((s) => [s.id, s]))
  return current.map((v) => {
    const s = byId.get(v.id)
    if (!s || v.deleted) return v
    if (v.updatedAt === SEED_STAMP) return { ...v, venue: s.venue, category: s.category, title: s.title }
    return v.venue.trim() ? v : { ...v, venue: s.venue }
  })
}
