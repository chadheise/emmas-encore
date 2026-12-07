import { describe, expect, it } from 'vitest'
import { visit } from '../test/fixtures'
import { buildCatalogue, fillAllMissing, lookupShow, missingDetails } from './catalogue'
import { showDayISO } from './format'

describe('show catalogue', () => {
  it('fills from her own diary first, then the built-in list', () => {
    const cat = buildCatalogue([visit({ title: 'Wicked', venue: 'Somewhere Else', format: 'Musical' })])
    const info = lookupShow(cat, 'wicked')!
    expect(info.venue).toBe('Somewhere Else')
    expect(info.runtime).toBe(165)
    expect(lookupShow(cat, 'The Mousetrap')?.venue).toBe('St Martin’s Theatre')
  })

  it('never overwrites what she entered', () => {
    expect(missingDetails({ venue: 'Mine', format: '' }, { title: 'x', venue: 'Theirs', format: 'Play' })).toEqual({ format: 'Play' })
  })

  it('fills gaps across the diary, only within the same category', () => {
    const a = visit({ title: 'Hamlet', format: 'Play', runtime: 180 })
    const b = visit({ title: 'Hamlet', venue: '' })
    const c = visit({ title: 'Hamlet', category: 'Music' })
    const gaps = fillAllMissing([a, b, c])
    expect(gaps.get(b.id)).toMatchObject({ format: 'Play', runtime: 180, venue: 'The Old Vic' })
    expect(gaps.has(c.id)).toBe(false)
  })
})

describe('showDayISO', () => {
  it('treats the small hours as the night before', () => {
    expect(showDayISO(0, new Date(2026, 2, 15, 1, 30))).toBe('2026-03-14')
    expect(showDayISO(-1, new Date(2026, 2, 15, 20, 0))).toBe('2026-03-14')
  })
})
