import { describe, expect, it } from 'vitest'
import { boundsOf, inside, locate, mapVenues, projector, THEATRELAND } from './places'
import { LONDON_VENUES } from './venues'
import { visit } from '../test/fixtures'
import history from '../../data/emma-history.json'

describe('venue locations', () => {
  it('knows where every starter venue is, apart from a few without a fixed home', () => {
    const missing = LONDON_VENUES.filter((v) => !locate(v))
    expect(missing).toEqual(['Tom Stoppard Theatre', 'House of Sisters Grimm'])
  })

  it('places every venue in her history except the two unusual ones', () => {
    const names = [...new Set((history as { shows: { venue?: string | null }[] }).shows.map((s) => s.venue).filter(Boolean))] as string[]
    expect(names.filter((n) => !locate(n))).toEqual(['House of Sisters Grimm'])
  })

  it('ignores "The", apostrophes, accents and case', () => {
    expect(locate('old vic')).toEqual(locate('The Old Vic'))
    expect(locate("duke of york's theatre")?.approximate).toBe(false)
    expect(locate('Noel Coward Theatre')).not.toBeNull()
  })

  it('falls back to the neighbourhood when only the area is known', () => {
    expect(locate('Denmark Hill church')).toMatchObject({ approximate: true })
    expect(locate('Peckham')).toMatchObject({ approximate: true })
    expect(locate('My friend’s flat')).toBeNull()
  })

  it('splits her venues into mapped and unmapped, most visited first', () => {
    const vs = [
      visit({ venue: 'The Old Vic' }),
      visit({ venue: 'Young Vic' }),
      visit({ venue: 'Young Vic' }),
      visit({ venue: 'A pub somewhere' }),
      visit({ venue: '' }),
    ]
    const { placed, unplaced } = mapVenues(vs)
    expect(placed.map((p) => [p.name, p.count])).toEqual([
      ['Young Vic', 2],
      ['The Old Vic', 1],
    ])
    expect(unplaced.map((p) => p.name)).toEqual(['A pub somewhere'])
  })
})

describe('map geometry', () => {
  it('pads the bounds and keeps a minimum size for a single venue', () => {
    const b = boundsOf([[51.5, -0.1]])!
    expect(b.north - b.south).toBeGreaterThan(0.012)
    expect(inside(b, [51.5, -0.1])).toBe(true)
    expect(boundsOf([])).toBeNull()
  })

  it('projects the box into the drawing with north at the top', () => {
    const { project } = projector(THEATRELAND, 400, 300)
    const [x1, y1] = project([THEATRELAND.north, THEATRELAND.west])
    const [x2, y2] = project([THEATRELAND.south, THEATRELAND.east])
    expect(x1).toBeLessThan(x2)
    expect(y1).toBeLessThan(y2)
    for (const v of [x1, x2]) {
      expect(v).toBeGreaterThanOrEqual(-0.001)
      expect(v).toBeLessThanOrEqual(400.001)
    }
    for (const v of [y1, y2]) {
      expect(v).toBeGreaterThanOrEqual(-0.001)
      expect(v).toBeLessThanOrEqual(300.001)
    }
  })
})
