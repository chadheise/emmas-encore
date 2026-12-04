import { loadSeed } from './seed'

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
