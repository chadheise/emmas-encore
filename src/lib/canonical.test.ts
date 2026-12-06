import { describe, expect, it } from 'vitest'
import { canonicalTitle, canonicalVenue } from './canonical'
import history from '../../data/emma-history.json'
import { normKey } from './format'

describe('canonical names', () => {
  it('maps loose spellings and shorthands to one name', () => {
    expect(canonicalVenue('old vic')).toBe('The Old Vic')
    expect(canonicalVenue('Duke of Yorks Theatre')).toBe('Duke of York’s Theatre')
    expect(canonicalVenue('Olivier')).toBe('National Theatre – Olivier')
    expect(canonicalVenue('soho place')).toBe('@sohoplace')
    expect(canonicalTitle('guys and dolls')).toBe('Guys & Dolls')
    expect(canonicalTitle('Les Mis')).toBe('Les Misérables')
    expect(canonicalTitle('Tim Burton orchestra')).toBe('The Music of Tim Burton, Danny Elfman & Beyond')
  })

  it('leaves unknown names as she typed them (trimmed)', () => {
    expect(canonicalTitle('  A Brand New Play ')).toBe('A Brand New Play')
    expect(canonicalVenue('')).toBe('')
  })

  it('keeps every name in her history canonical, with no near-duplicates', () => {
    const shows = (history as { shows: { title: string; venue: string | null }[] }).shows
    for (const s of shows) {
      expect(canonicalTitle(s.title)).toBe(s.title)
      if (s.venue) expect(canonicalVenue(s.venue)).toBe(s.venue)
    }
    // Two spellings that group together in stats must be identical.
    for (const field of ['title', 'venue'] as const) {
      const byKey = new Map<string, Set<string>>()
      for (const s of shows) if (s[field]) byKey.set(normKey(s[field]!), (byKey.get(normKey(s[field]!)) ?? new Set()).add(s[field]!))
      for (const names of byKey.values()) expect([...names]).toHaveLength(1)
    }
  })
})
