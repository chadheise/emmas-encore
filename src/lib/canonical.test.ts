import { describe, expect, it } from 'vitest'
import { canonicalise, canonicalTitle, canonicalVenue, diaryNames } from './canonical'
import { visit } from '../test/fixtures'

describe('canonical names', () => {
  it('maps loose spellings and shorthands to one name', () => {
    expect(canonicalVenue('old vic')).toBe('The Old Vic')
    expect(canonicalVenue('Duke of Yorks Theatre')).toBe('Duke of York’s Theatre')
    expect(canonicalVenue('Olivier')).toBe('National Theatre – Olivier')
    expect(canonicalVenue('soho place')).toBe('@sohoplace')
    expect(canonicalTitle('mamma mia')).toBe('Mamma Mia!')
    expect(canonicalTitle('Les Mis')).toBe('Les Misérables')
    expect(canonicalTitle('Tim Burton orchestra')).toBe('The Music of Tim Burton, Danny Elfman & Beyond')
  })

  it('leaves unknown names as she typed them (trimmed)', () => {
    expect(canonicalTitle('  A Brand New Play ')).toBe('A Brand New Play')
    expect(canonicalVenue('')).toBe('')
  })

  it('matches new entries to the spellings already in her diary', () => {
    const diary = diaryNames([
      visit({ title: 'Teeth ’n’ Smiles', venue: 'Duke of York’s Theatre' }),
      visit({ title: 'Ballad Lines', venue: 'Finborough Theatre' }),
      visit({ title: 'Deleted Show', venue: 'Somewhere', deleted: true }),
    ])
    expect(canonicalise({ title: "teeth 'n' smiles", venue: 'finborough theatre' }, diary)).toEqual({
      title: 'Teeth ’n’ Smiles',
      venue: 'Finborough Theatre',
    })
    expect(canonicalTitle('the ballad lines', diary)).toBe('Ballad Lines')
    expect(canonicalTitle('deleted show', diary)).toBe('deleted show')
    // The built-in lists still win, so a mistyped name in the diary doesn't spread.
    expect(canonicalVenue('old vic', diaryNames([visit({ venue: 'old vic' })]))).toBe('The Old Vic')
  })
})
