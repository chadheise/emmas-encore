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

/** Relative luminance of a hex colour (WCAG). */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two hex colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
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

/** The poster's backdrop: a gradient and a faint pattern centred on (cx, cy). Sized for the poster unless told otherwise. */
function background(layout: Layout, p: Palette, id: string, cy: number, w = W, h = H, cx = 100, sideways = false): string {
  const f = (n: number) => n.toFixed(1)
  const base =
    (sideways
      ? `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.bg}"/><stop offset="0.45" stop-color="${p.bg}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient></defs>`
      : `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.bg}"/><stop offset="1" stop-color="${p.bg2}"/></linearGradient></defs>`) +
    `<rect width="${w}" height="${h}" fill="url(#${id}g)"/>`
  switch (layout) {
    case 'sunburst': {
      const r = Math.max(400, w * 1.5)
      const rays = Array.from({ length: 18 }, (_, i) => {
        const a1 = (Math.PI * 2 * i) / 18
        const a2 = a1 + Math.PI / 18
        return `M${cx} ${cy}L${f(cx + r * Math.cos(a1))} ${f(cy + r * Math.sin(a1))}L${f(cx + r * Math.cos(a2))} ${f(cy + r * Math.sin(a2))}Z`
      }).join('')
      return base + `<path d="${rays}" fill="${p.pattern}" opacity="0.13"/>`
    }
    case 'spotlight':
      return (
        base +
        `<path d="M${cx - 22} 0H${cx + 22}L${cx + 90} ${cy + 70}H${cx - 90}Z" fill="${p.pattern}" opacity="0.14"/>` +
        `<ellipse cx="${cx}" cy="${cy + 66}" rx="86" ry="14" fill="${p.pattern}" opacity="0.18"/>`
      )
    case 'arches':
      return (
        base +
        Array.from({ length: 6 }, (_, i) => {
          const r = 30 + i * 22
          return `<path d="M${cx - r} ${h}V${cy + 30}A${r} ${r} 0 0 1 ${cx + r} ${cy + 30}V${h}" fill="none" stroke="${p.pattern}" stroke-width="6" opacity="${(0.22 - i * 0.025).toFixed(3)}"/>`
        }).join('')
      )
    case 'stripes': {
      // Slanted stripes 34 apart, each leaning 60 to the right over the poster's height (scaled for other heights).
      const lean = (60 * h) / H
      const n = Math.max(14, Math.ceil((w + lean + 60) / 34) + 1)
      return (
        base +
        `<g opacity="0.12" fill="${p.pattern}">` +
        Array.from({ length: n }, (_, i) => {
          const x = -lean - 60 + i * 34
          return `<path d="M${x} ${h}L${x + lean} 0H${x + lean + 14}L${x + 14} ${h}Z"/>`
        }).join('') +
        `</g>`
      )
    }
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
/** The design choices for a show: the same every time for the same title. */
function design(show: PosterInput, id: string) {
  const h = hash(normKey(show.title) || show.title)
  const pal = palettes(categoryColour(show.category))[h % 5]
  const layout = LAYOUTS[(h >>> 3) % LAYOUTS.length]
  const uid = `${id}${h.toString(36)}`
  const own = showArt(show.title)
  const art = own
    ? own({ fill: pal.fill, accent: pal.accent, bg: pal.bg })
    : motifSvg(motifFor(show.category, show.format), uid + 'm', pal.fill, pal.accent, pal.bg)
  return { pal, layout, uid, art }
}

export function posterSvg(show: PosterInput, size: PosterSize = 'full', id = 'p'): string {
  const { pal, layout, uid, art } = design(show, id)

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

/** Width and height of the banner's backdrop, and where its pattern is centred (under the art, on the right). */
export const BANNER = { w: 360, h: 180, cx: 284, cy: 96 }

export interface PosterBanner {
  /** The backdrop as SVG, meant to be drawn with its right edge pinned (xMaxYMid slice). */
  backdrop: string
  /** The show's drawing as SVG in a 100×100 box. */
  art: string
  /** Colour for the title and other text: it reads on the side of the backdrop the text sits on. */
  ink: string
  /** Colour for a small label above the title: the accent where it reads clearly, otherwise the ink. */
  label: string
  /** The poster's accent, for rules and borders. */
  accent: string
  /** The backdrop colour behind the text, also a solid fallback. */
  bg: string
  /** Whether the text is light on a dark backdrop. */
  dark: boolean
}

/**
 * A wide version of the show's poster, for the top of a page: the same colours, pattern and art, with
 * room for the title on the left. The gradient runs sideways so the text always sits on the backdrop
 * colour it contrasts with best.
 */
export function posterBanner(show: PosterInput, id = 'b'): PosterBanner {
  const { pal, layout, uid, art } = design(show, id)
  const { w, h, cx, cy } = BANNER
  const dark = luminance(pal.ink) > 0.5
  const [first, second] = [pal.bg, pal.bg2].sort((a, b) => luminance(a) - luminance(b))
  // Light text goes on the darker of the two colours, dark text on the lighter.
  const [near, far] = dark ? [first, second] : [second, first]
  const backdrop =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMaxYMid slice">` +
    background(layout, { ...pal, bg: near, bg2: far }, uid, cy, w, h, cx, true) +
    `</svg>`
  return {
    backdrop,
    art: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" overflow="visible">${art}</svg>`,
    ink: pal.ink,
    label: contrast(pal.accent, near) >= 4.5 ? pal.accent : pal.ink,
    accent: pal.accent,
    bg: near,
    dark,
  }
}
