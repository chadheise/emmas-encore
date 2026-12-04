import type { Visit } from './types'
import { fromParsed } from './importer'

/**
 * Emma's 2023–2026 history (data/emma-history.json), loaded into a new device's diary on first visit.
 * IDs are fixed (year + list position) so two devices syncing through the cloud don't double up.
 */
export async function loadSeed(): Promise<Visit[]> {
  const { default: data } = await import('../../data/emma-history.json')
  const stamp = '2026-01-01T00:00:00.000Z'
  return fromParsed(data).visits.map((v, i) => ({
    ...v,
    id: `emma-${v.year}-${v.seq ?? i}`,
    createdAt: stamp,
    updatedAt: stamp,
  }))
}
