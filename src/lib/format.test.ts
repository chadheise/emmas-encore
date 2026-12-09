import { describe, expect, it } from 'vitest'
import { normKey } from './format'

describe('normKey', () => {
  it('ignores case, accents, apostrophes, punctuation and a leading "The"', () => {
    expect(normKey('The Duke of York’s Theatre')).toBe('duke of yorks theatre')
    expect(normKey("duke of york's theatre")).toBe('duke of yorks theatre')
    expect(normKey('Noël Coward Theatre')).toBe(normKey('Noel Coward Theatre'))
    expect(normKey('  The Old Vic ')).toBe('old vic')
    expect(normKey('@sohoplace')).toBe('sohoplace')
    expect(normKey('Theatre Royal')).toBe('theatre royal')
  })
})
