import { describe, expect, it } from 'vitest'
import { mergeVisits } from './sync'
import { visit } from '../test/fixtures'

describe('mergeVisits', () => {
  it('keeps the newest version of each record, including deletes', () => {
    const a = visit({ id: 'x', rating: 5, updatedAt: '2026-01-01T00:00:00Z' })
    const b = { ...a, rating: 9, updatedAt: '2026-01-02T00:00:00Z' }
    const c = visit({ id: 'y', updatedAt: '2026-01-01T00:00:00Z' })
    const cDeleted = { ...c, deleted: true, updatedAt: '2026-01-03T00:00:00Z' }
    const merged = mergeVisits([a, cDeleted], [b, c])
    expect(merged.find((v) => v.id === 'x')!.rating).toBe(9)
    expect(merged.find((v) => v.id === 'y')!.deleted).toBe(true)
    expect(merged).toHaveLength(2)
  })
})
