/**
 * Generated show posters: a playbill-style SVG for each show, drawn from its title, category and format.
 * The same show always gets the same poster (the design is picked from a hash of its name), so a poster
 * needs no storage and looks the same on every device. Well-known shows get their own drawing (showArt.ts)
 * in place of the generic motif for their category.
 */
import { masksSvg, starPath } from './art'
import { categoryColour } from './categories'
import { normKey } from './format'
import { showArt } from './showArt'

export interface PosterInput {
  title: string
  category: string
  format?: string
  venue?: string
  year?: number
}

/** thumb: art only, for ticket cards. full: with the title, venue and year. */
export type PosterSize = 'thumb' | 'full'

const W = 200
const H = 300
const PLUM = '#2D1B2E'
const CREAM = '#FFF4EA'
const GOLD = '#D4A73C'
const GOLD_LIGHT = '#F3D98F'

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Mixes a hex colour with white (t > 0) or black (t < 0). */
function shade(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16)
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)))
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
}

type Motif = 'masks' | 'star' | 'mic' | 'notes' | 'ribbon' | 'crown' | 'ticket'

export function motifFor(category: string, format = ''): Motif {
  const f = format.toLowerCase()
  if (/musical|cabaret|panto/.test(f)) return 'star'
  if (/ballet|contemporary|dance/.test(f)) return 'ribbon'
  if (/opera/.test(f)) return 'crown'
  if (/gig|festival|orchestral|jazz/.test(f)) return 'notes'
  if (/stand-up|comedy|sketch|improv|podcast/.test(f)) return 'mic'
  switch (category) {
    case 'Theatre':
      return 'masks'
    case 'Comedy':
      return 'mic'
    case 'Music':
      return 'notes'
    case 'Dance':
      return 'ribbon'
    case 'Opera':
      return 'crown'
    default:
      return /comed|stand.?up/i.test(category) ? 'mic' : /music|gig|concert/i.test(category) ? 'notes' : 'ticket'
  }
}

/** A motif drawn in a 100×100 box. */
function motifSvg(m: Motif, id: string, fill: string, accent: string, bg: string): string {
  switch (m) {
    case 'masks':
      return `<g transform="translate(-2 4) scale(0.63)">${masksSvg(id, { comedy: fill, tragedy: accent, halo: bg })}</g>`
    case 'star':
      return (
        `<path d="${starPath(50, 50, 44)}" fill="${fill}"/><path d="${starPath(50, 52, 18)}" fill="${accent}"/>` +
        `<path d="M86 14l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="${accent}"/><path d="M12 76l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${accent}"/>`
      )
    case 'mic':
      return (
        `<rect x="36" y="6" width="28" height="44" rx="14" fill="${fill}"/>` +
        `<path d="M40 20H60M40 28H60M40 36H60" stroke="${bg}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<path d="M26 40Q26 66 50 66Q74 66 74 40" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="M50 66V86M34 90H66" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`
      )
    case 'notes':
      return (
        `<path d="M42 30L84 20V30L42 40Z" fill="${accent}"/>` +
        `<path d="M42 30V78M84 20V68" stroke="${fill}" stroke-width="5"/>` +
        `<ellipse cx="32" cy="80" rx="12" ry="9" transform="rotate(-20 32 80)" fill="${fill}"/>` +
        `<ellipse cx="74" cy="70" rx="12" ry="9" transform="rotate(-20 74 70)" fill="${fill}"/>` +
        `<path d="M12 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${accent}"/>`
      )
    case 'ribbon':
      return (
        `<path d="M14 88C24 30 66 6 70 34S32 76 52 82S88 52 90 20" fill="none" stroke="${fill}" stroke-width="7" stroke-linecap="round"/>` +
        `<path d="M14 88C24 30 66 6 70 34" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" opacity="0.9"/>` +
        `<circle cx="90" cy="20" r="5" fill="${accent}"/>`
      )
    case 'crown':
      return (
        `<path d="M10 74L16 26L34 50L50 16L66 50L84 26L90 74Z" fill="${fill}"/>` +
        `<rect x="10" y="78" width="80" height="12" rx="3" fill="${accent}"/>` +
        `<circle cx="16" cy="24" r="5" fill="${accent}"/><circle cx="50" cy="14" r="6" fill="${accent}"/><circle cx="84" cy="24" r="5" fill="${accent}"/>` +
        `<circle cx="50" cy="58" r="7" fill="${bg}"/>`
      )
    case 'ticket':
      return (
        `<path d="M6 28H94V43A7 7 0 0 0 94 57V72H6V57A7 7 0 0 0 6 43Z" fill="${fill}"/>` +
        `<path d="M70 32V68" stroke="${bg}" stroke-width="2" stroke-dasharray="4 4"/>` +
        `<path d="${starPath(38, 50, 14)}" fill="${accent}"/>`
      )
  }
}

interface Palette {
  bg: string
  bg2: string
  ink: string
  fill: string
  accent: string
  /** Colour of the background pattern, drawn faintly. */
  pattern: string
}

function palettes(cat: string): Palette[] {
  return [
    { bg: PLUM, bg2: '#4A2246', ink: CREAM, fill: cat, accent: GOLD, pattern: cat },
    { bg: CREAM, bg2: '#FBE3EA', ink: PLUM, fill: cat, accent: GOLD, pattern: cat },
    { bg: cat, bg2: shade(cat, -0.35), ink: CREAM, fill: CREAM, accent: GOLD_LIGHT, pattern: '#ffffff' },
    { bg: '#8F1A46', bg2: '#E8457A', ink: CREAM, fill: GOLD_LIGHT, accent: '#ffffff', pattern: '#ffffff' },
    { bg: '#1B2A3A', bg2: '#34264A', ink: CREAM, fill: GOLD_LIGHT, accent: cat, pattern: GOLD },
  ]
}

type Layout = 'sunburst' | 'spotlight' | 'arches' | 'stripes'
const LAYOUTS: Layout[] = ['sunburst', 'spotlight', 'arches', 'stripes']

function background(layout: Layout, p: Palette, id: string, cy: number): string {
  const base =
    `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.bg}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#${id}g)"/>`
  switch (layout) {
    case 'sunburst': {
      const rays = Array.from({ length: 18 }, (_, i) => {
        const a1 = (Math.PI * 2 * i) / 18
        const a2 = a1 + Math.PI / 18
        const r = 400
        return `M100 ${cy}L${(100 + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)}L${(100 + r * Math.cos(a2)).toFixed(1)} ${(cy + r * Math.sin(a2)).toFixed(1)}Z`
      }).join('')
      return base + `<path d="${rays}" fill="${p.pattern}" opacity="0.13"/>`
    }
    case 'spotlight':
      return (
        base +
        `<path d="M78 0H122L190 ${cy + 70}H10Z" fill="${p.pattern}" opacity="0.14"/>` +
        `<ellipse cx="100" cy="${cy + 66}" rx="86" ry="14" fill="${p.pattern}" opacity="0.18"/>`
      )
    case 'arches':
      return (
        base +
        Array.from({ length: 6 }, (_, i) => {
          const r = 30 + i * 22
          return `<path d="M${100 - r} ${H}V${cy + 30}A${r} ${r} 0 0 1 ${100 + r} ${cy + 30}V${H}" fill="none" stroke="${p.pattern}" stroke-width="6" opacity="${(0.22 - i * 0.025).toFixed(3)}"/>`
        }).join('')
      )
    case 'stripes':
      return (
        base +
        `<g opacity="0.12" fill="${p.pattern}">` +
        Array.from({ length: 14 }, (_, i) => `<path d="M${-120 + i * 34} ${H}L${-60 + i * 34} 0H${-46 + i * 34}L${-106 + i * 34} ${H}Z"/>`).join('') +
        `</g>`
      )
  }
}

/** Splits a title into at most `max` lines of roughly `width` characters. */
export function wrapTitle(title: string, width: number, max: number): string[] {
  const words = title.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    if (line && (line + ' ' + w).length > width) {
      lines.push(line)
      line = w
    } else line = line ? line + ' ' + w : w
  }
  if (line) lines.push(line)
  if (lines.length > max) {
    const kept = lines.slice(0, max)
    kept[max - 1] = kept[max - 1].replace(/\s*\S*$/, '') + '…'
    return kept
  }
  return lines
}

/** The title in playbill type at the top of the poster, and where it ends. */
function titleBlock(title: string, ink: string, accent: string): { svg: string; end: number } {
  // Short titles get big type; long ones get smaller type over more lines.
  const n = title.length
  const [width, size] = n <= 8 ? [8, 34] : n <= 16 ? [10, 28] : n <= 28 ? [13, 22] : [16, 18]
  const lines = wrapTitle(title.toUpperCase(), width, 4)
  const lineH = size * 1.08
  const top = 30 + size * 0.8
  const text = lines
    .map(
      (l, i) =>
        `<text x="100" y="${(top + i * lineH).toFixed(1)}" text-anchor="middle" font-size="${size}" textLength="${Math.min(176, l.length * size * 0.66).toFixed(0)}" lengthAdjust="spacingAndGlyphs">${esc(l)}</text>`,
    )
    .join('')
  const rule = top + (lines.length - 1) * lineH + 12
  return {
    svg:
      `<g fill="${ink}" font-family="'Playfair Display Variable', 'Playfair Display', Georgia, serif" font-weight="800" letter-spacing="0.5">${text}</g>` +
      `<path d="M70 ${rule.toFixed(1)}H130" stroke="${accent}" stroke-width="2"/>`,
    end: rule,
  }
}

/** The venue and year along the bottom, squeezed to fit inside the border when long. */
function footerText(text: string, ink: string): string {
  const t = text.length > 40 ? text.slice(0, 39) + '…' : text
  // Inter capitals at 10px with 1.6 letter-spacing are about 8.3 units each.
  const fit = t.length * 8.3 > 168 ? ` textLength="168" lengthAdjust="spacingAndGlyphs"` : ''
  const spacing = fit ? 0.6 : 1.6
  return `<text x="100" y="${H - 24}" text-anchor="middle" fill="${ink}" font-family="'Inter Variable', Inter, system-ui, sans-serif" font-size="10" font-weight="600" letter-spacing="${spacing}" opacity="0.9"${fit}>${esc(t)}</text>`
}

/** The poster as SVG markup. `id` keeps gradient and mask ids unique when several posters share a page. */
export function posterSvg(show: PosterInput, size: PosterSize = 'full', id = 'p'): string {
  const h = hash(normKey(show.title) || show.title)
  const cat = categoryColour(show.category)
  const pal = palettes(cat)[h % 5]
  const layout = LAYOUTS[(h >>> 3) % LAYOUTS.length]
  const motif = motifFor(show.category, show.format)
  const uid = `${id}${h.toString(36)}`
  const own = showArt(show.title)
  const art = own ? own({ fill: pal.fill, accent: pal.accent, bg: pal.bg }) : motifSvg(motif, uid + 'm', pal.fill, pal.accent, pal.bg)

  if (size === 'thumb') {
    const cy = 150
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
      background(layout, pal, uid, cy) +
      `<g transform="translate(30 ${cy - 70}) scale(1.4)">${art}</g>` +
      `</svg>`
    )
  }

  const title = titleBlock(show.title, pal.ink, pal.accent)
  const motifTop = Math.max(title.end + 12, 118)
  const motifSize = Math.min(120, 252 - motifTop)
  const cy = motifTop + motifSize / 2
  const footer = [show.venue, show.year].filter(Boolean).join(' · ')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">` +
    background(layout, pal, uid, cy) +
    `<rect x="7" y="7" width="${W - 14}" height="${H - 14}" fill="none" stroke="${pal.accent}" stroke-width="1.5" opacity="0.8"/>` +
    title.svg +
    `<g transform="translate(${100 - motifSize / 2} ${motifTop}) scale(${motifSize / 100})">${art}</g>` +
    (footer ? footerText(footer.toUpperCase(), pal.ink) : '') +
    `</svg>`
  )
}
