import { describe, expect, it } from 'vitest'
import { DEFAULT_CATEGORIES } from './categories'
import { contrast, motifFor, posterBanner, posterSvg, wrapTitle } from './poster'

describe('show posters', () => {
  it('gives the same show the same poster, however its name is typed', () => {
    const a = posterSvg({ title: 'The Lehman Trilogy', category: 'Theatre' }, 'thumb', 'x')
    const b = posterSvg({ title: 'lehman trilogy', category: 'Theatre' }, 'thumb', 'x')
    expect(a).toBe(b)
  })

  it('gives different shows different posters', () => {
    const titles = ['Hamlet', 'Wicked', 'Hamilton', 'Fleabag', 'Cabaret', 'Six', 'Matilda', 'Operation Mincemeat']
    const looks = new Set(titles.map((t) => posterSvg({ title: t, category: 'Theatre' }, 'thumb', 'x').replace(/x[a-z0-9]+/g, '')))
    expect(looks.size).toBeGreaterThan(4)
  })

  it('picks a motif from the format first, then the category', () => {
    expect(motifFor('Theatre', 'Musical')).toBe('star')
    expect(motifFor('Theatre', 'Play')).toBe('masks')
    expect(motifFor('Comedy')).toBe('mic')
    expect(motifFor('Music', 'Gig')).toBe('notes')
    expect(motifFor('Dance', 'Ballet')).toBe('ribbon')
    expect(motifFor('Opera')).toBe('crown')
    expect(motifFor('Circus')).toBe('ticket')
  })

  it('writes the title, venue and year on the full poster, safely escaped', () => {
    const svg = posterSvg({ title: 'Romeo & Juliet <live>', category: 'Theatre', venue: 'Shakespeare’s Globe', year: 2025 }, 'full')
    expect(svg).toContain('>ROMEO &amp;<')
    expect(svg).toContain('JULIET')
    expect(svg).toContain('&lt;LIVE&gt;')
    expect(svg).toContain('SHAKESPEARE’S GLOBE · 2025')
    expect(svg).not.toContain('<live>')
  })

  it('leaves the words off the thumbnail', () => {
    expect(posterSvg({ title: 'Hamlet', category: 'Theatre' }, 'thumb')).not.toContain('<text')
  })

  it('wraps long titles onto a few lines and shortens what will not fit', () => {
    expect(wrapTitle('Two Strangers Carry a Cake Across New York', 13, 4)).toEqual(['Two Strangers', 'Carry a Cake', 'Across New', 'York'])
    const cut = wrapTitle('one two three four five six seven eight nine ten', 6, 2)
    expect(cut).toHaveLength(2)
    expect(cut[1].endsWith('…')).toBe(true)
  })

  it('makes a wide banner from the same design, the same however the name is typed', () => {
    const a = posterBanner({ title: 'The Lehman Trilogy', category: 'Theatre' }, 'x')
    expect(posterBanner({ title: 'lehman trilogy', category: 'Theatre' }, 'x')).toEqual(a)
    expect(a.backdrop).toContain('preserveAspectRatio="xMaxYMid slice"')
    expect(a.backdrop).not.toContain('<text')
    // Well-known shows keep their own drawing on the banner.
    const wicked = posterSvg({ title: 'Wicked', category: 'Theatre' }, 'thumb', 'x')
    const art = posterBanner({ title: 'Wicked', category: 'Theatre' }, 'x').art.replace(/^<svg[^>]*>|<\/svg>$/g, '')
    expect(wicked).toContain(art)
  })

  it('keeps the banner’s words readable on every colour scheme (WCAG AA for small text)', () => {
    for (const category of [...DEFAULT_CATEGORIES, 'Circus'])
      for (let i = 0; i < 80; i++) {
        const b = posterBanner({ title: `Show ${i}`, category })
        expect(contrast(b.ink, b.bg)).toBeGreaterThanOrEqual(4.5)
        expect(contrast(b.label, b.bg)).toBeGreaterThanOrEqual(4.5)
      }
  })
})
