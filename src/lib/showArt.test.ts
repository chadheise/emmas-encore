import { describe, expect, it } from 'vitest'
import { posterSvg } from './poster'
import { SHOWS_WITH_ART, showArt } from './showArt'
import catalogue from '../../data/show-catalogue.json'

const paint = { fill: '#111111', accent: '#222222', bg: '#333333' }

describe('show-specific poster art', () => {
  it('finds a show however its name is typed', () => {
    expect(showArt('The Phantom of the Opera')).toBe(showArt('phantom of the opera'))
    expect(showArt('Les Misérables')).toBe(showArt('les miserables'))
    expect(showArt('Guys and Dolls')).toBe(showArt('Guys & Dolls'))
    expect(showArt('Two Strangers (Carry a Cake Across New York)')).toBeDefined()
    expect(showArt('Matilda')).toBe(showArt('Matilda the Musical'))
    expect(showArt('A Christmas Carol')).toBe(showArt('Christmas Carol'))
  })

  it('leaves shows without their own drawing to the generic motif', () => {
    expect(showArt('A Show Nobody Has Heard Of')).toBeUndefined()
    // The generic theatre motif is the comedy and tragedy masks, drawn with an SVG mask.
    expect(posterSvg({ title: 'A Show Nobody Has Heard Of', category: 'Theatre', format: 'Play' }, 'thumb', 'x')).toContain('<mask')
  })

  it('uses the show’s own drawing on the poster in place of the category motif', () => {
    const wicked = posterSvg({ title: 'Wicked', category: 'Theatre', format: 'Musical' }, 'thumb', 'x')
    expect(wicked).toContain(showArt('Wicked')!(paint).slice(0, 12))
    expect(wicked).not.toContain('<mask')
  })

  it('has a drawing for every long-running show in the catalogue', () => {
    const missing = catalogue.shows.map((s) => s.title).filter((t) => !showArt(t))
    expect(missing).toEqual([])
  })

  it('draws every show in the poster’s own colours, as well-formed shapes', () => {
    for (const key of SHOWS_WITH_ART) {
      const svg = showArt(key)!(paint)
      expect(svg, key).toMatch(/^<(path|circle|rect|ellipse|g)\b/)
      expect(svg, key).not.toMatch(/NaN|undefined/)
      const colours = svg.match(/#[0-9a-fA-F]{6}/g) ?? []
      expect(
        colours.every((c) => Object.values(paint).includes(c)),
        key,
      ).toBe(true)
      const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${svg}</svg>`, 'image/svg+xml')
      expect(doc.querySelector('parsererror'), key).toBeNull()
    }
  })
})
