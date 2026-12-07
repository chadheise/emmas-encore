import { loadSeed, refreshSeed, SEED_STAMP } from './seed'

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

describe('refreshSeed stamps', () => {
  it('stamps changed shows so the sheet sync takes them, and leaves unchanged ones alone', async () => {
    const seed = await loadSeed()
    const untouchedOld = { ...seed[0], venue: '' }
    const edited = { ...seed[1], venue: '', updatedAt: '2026-05-01T00:00:00.000Z' }
    const same = seed[2]
    const [a, b, c] = refreshSeed([untouchedOld, edited, same], seed, 5, '2026-12-07T10:00:00.000Z')
    expect(a.updatedAt).toBe('2026-01-01T00:00:00.005Z')
    expect(a.updatedAt > SEED_STAMP).toBe(true)
    expect(b.updatedAt).toBe('2026-12-07T10:00:00.000Z')
    expect(c).toBe(same)
    // A show refreshed by an earlier version still counts as untouched.
    const again = refreshSeed([{ ...a, venue: '' }], seed, 6)[0]
    expect(again).toMatchObject({ venue: seed[0].venue, updatedAt: '2026-01-01T00:00:00.006Z' })
  })
})

describe('backfilled details', () => {
  it('carries formats, sub-scores and ticket sources from the history file', async () => {
    const seed = await loadSeed()
    const kinky = seed.find((v) => v.title === 'Kinky Boots')!
    expect(kinky).toMatchObject({ format: 'Musical', subScores: { music: 9 } })
    expect(seed.find((v) => v.title === 'Hamilton')).toMatchObject({ ticketSource: 'Lottery' })
    expect(seed.filter((v) => v.format).length).toBeGreaterThanOrEqual(150)
  })

  it('adds new details to edited shows without touching what she changed', async () => {
    const seed = await loadSeed()
    const i = seed.findIndex((v) => v.title === 'Kinky Boots')
    const edited = { ...seed[i], format: undefined, subScores: undefined, notes: 'mine', updatedAt: '2026-05-01T00:00:00.000Z' }
    const hers = { ...seed[i], id: seed[i].id, format: 'Concert', updatedAt: '2026-05-01T00:00:00.000Z' }
    expect(refreshSeed([edited], seed)[0]).toMatchObject({ format: 'Musical', subScores: { music: 9 }, notes: 'mine' })
    expect(refreshSeed([hers], seed)[0].format).toBe('Concert')
  })
})
