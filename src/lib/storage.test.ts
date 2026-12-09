import { beforeEach, describe, expect, it } from 'vitest'
import { KEYS, renameLegacyKeys } from './storage'

describe('renameLegacyKeys', () => {
  beforeEach(() => localStorage.clear())

  it('moves data from the old "satd:" keys to the new ones', () => {
    localStorage.setItem('satd:visits', '[{"id":"a"}]')
    localStorage.setItem('satd:settings', '{"theme":"dark"}')
    localStorage.setItem('satd:lastSync', '2026-12-01T00:00:00.000Z')
    localStorage.setItem('satd:recapPrefs', '{"includeMoney":false}')
    localStorage.setItem('satd:auth', 'stale')
    renameLegacyKeys()
    expect(localStorage.getItem(KEYS.visits)).toBe('[{"id":"a"}]')
    expect(localStorage.getItem(KEYS.settings)).toBe('{"theme":"dark"}')
    expect(localStorage.getItem(KEYS.lastSync)).toBe('2026-12-01T00:00:00.000Z')
    expect(localStorage.getItem(KEYS.recapPrefs)).toBe('{"includeMoney":false}')
    expect(Object.keys(localStorage).filter((k) => k.startsWith('satd:'))).toEqual([])
  })

  it('never overwrites data already under a new key', () => {
    localStorage.setItem(KEYS.visits, '[{"id":"new"}]')
    localStorage.setItem('satd:visits', '[{"id":"old"}]')
    renameLegacyKeys()
    expect(localStorage.getItem(KEYS.visits)).toBe('[{"id":"new"}]')
    expect(localStorage.getItem('satd:visits')).toBeNull()
  })

  it('does nothing on a new device', () => {
    renameLegacyKeys()
    expect(localStorage.length).toBe(0)
  })
})
