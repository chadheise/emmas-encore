import { loadSeed, refreshSeed } from './seed'

describe('loadSeed', () => {
  it('loads every show from Emma\'s history with a stable, unique id', async () => {
    const seed = await loadSeed()
    expect(seed).toHaveLength(158)
    expect(new Set(seed.map((v) => v.id)).size).toBe(158)
    expect(seed.every((v) => v.title && v.year >= 2023 && v.year <= 2026)).toBe(true)
    const again = await loadSeed()
    expect(again.map((v) => v.id)).toEqual(seed.map((v) => v.id))
  })
})

describe('refreshSeed', () => {
  it('fills venues on untouched shows, keeps her edits, and leaves her own shows alone', async () => {
    const seed = await loadSeed()
    const old = seed.map((v) => ({ ...v, venue: '' }))
    const edited = { ...old[1], rating: 9, updatedAt: '2026-05-01T00:00:00.000Z' }
    const editedWithVenue = { ...old[2], venue: 'Somewhere she typed', updatedAt: '2026-05-01T00:00:00.000Z' }
    const mine = { ...old[3], id: 'her-own', venue: '' }
    const out = refreshSeed([old[0], edited, editedWithVenue, mine], seed)
    expect(out[0].venue).toBe(seed[0].venue)
    expect(out[1]).toMatchObject({ venue: seed[1].venue, rating: 9 })
    expect(out[2].venue).toBe('Somewhere she typed')
    expect(out[3].venue).toBe('')
  })

  it('has a venue for nearly every show', async () => {
    const seed = await loadSeed()
    expect(seed.filter((v) => v.venue).length).toBeGreaterThanOrEqual(150)
  })
})
