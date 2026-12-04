/**
 * Brand artwork as SVG markup: comedy/tragedy masks, the London skyline and the app icon.
 * Plain strings so the same art feeds React (LogoMark, StageBanner) and scripts/make-icons.mts.
 */

/** Mask outline in a 100×110 box: broad brow, pointed chin. */
const FACE = 'M8 14C30 2 70 2 92 14C97 52 80 92 50 107C20 92 3 52 8 14Z'
/** Comedy: laughing crescent eyes and a wide grin. */
const COMEDY = [
  'M20 44Q31 27 43 44Q31 36 20 44Z',
  'M57 44Q69 27 80 44Q69 36 57 44Z',
  'M22 61Q50 98 78 61Q50 77 22 61Z',
]
/** Tragedy: drooping eyes, raised brows and a frown. */
const TRAGEDY = [
  'M19 36L43 45Q34 56 23 48Z',
  'M81 36L57 45Q66 56 77 48Z',
  'M27 88Q50 61 73 88Q50 76 27 88Z',
]

function face(id: string, features: string[], fill: string, transform: string): string {
  return (
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="110">` +
    `<path d="${FACE}" fill="#fff"/>${features.map((d) => `<path d="${d}" fill="#000"/>`).join('')}</mask>` +
    `<g transform="${transform}"><path d="${FACE}" fill="${fill}" mask="url(#${id})"/></g>`
  )
}

export interface MaskColours {
  comedy: string
  tragedy: string
  /** Background colour, drawn as a halo so the front mask separates from the one behind. */
  halo: string
}

/** Both masks, overlapping, in a 165×150 box. */
export function masksSvg(id: string, c: MaskColours): string {
  const front = 'translate(60 2) rotate(12 50 55)'
  return (
    face(`${id}mt`, TRAGEDY, c.tragedy, 'translate(2 36) rotate(-16 50 55)') +
    `<g transform="${front}"><path d="${FACE}" fill="${c.halo}" stroke="${c.halo}" stroke-width="9" stroke-linejoin="round"/></g>` +
    face(`${id}mc`, COMEDY, c.comedy, front)
  )
}

/** Five-point star centred on (cx, cy). */
export function starPath(cx: number, cy: number, r: number): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    return `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`
  })
  return `M${pts.join('L')}Z`
}

/** The app icon, 64×64. `id` keeps gradient ids unique when several render on one page. */
export function iconSvg(id = 'ee', { rounded = true } = {}): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<defs>` +
    `<radialGradient id="${id}bg" cx="0.5" cy="0.05" r="1.05"><stop offset="0" stop-color="#8E2457"/><stop offset="0.55" stop-color="#3E1231"/><stop offset="1" stop-color="#22091B"/></radialGradient>` +
    `<linearGradient id="${id}c" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#F9A8C3"/><stop offset="1" stop-color="#E8457A"/></linearGradient>` +
    `<linearGradient id="${id}t" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#E25C8E"/><stop offset="1" stop-color="#A81F55"/></linearGradient>` +
    `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E2A6"/><stop offset="1" stop-color="#C9952E"/></linearGradient>` +
    `</defs>` +
    `<rect width="64" height="64" rx="${rounded ? 15 : 0}" fill="url(#${id}bg)"/>` +
    // spotlight cone from the top
    `<path d="M26 0H38L54 64H10Z" fill="#FFC6DA" opacity="0.10"/>` +
    `<g transform="translate(7.5 9.5) scale(0.30)">${masksSvg(id, { comedy: `url(#${id}c)`, tragedy: `url(#${id}t)`, halo: '#3A1130' })}</g>` +
    `<path d="${starPath(52, 50, 5.2)}" fill="url(#${id}g)"/>` +
    `</svg>`
  )
}

/**
 * London skyline silhouette in a 400×80 box (baseline at the bottom), filled with currentColor:
 * Parliament and Big Ben, the London Eye, the Shard, Tower Bridge, St Paul's and the Gherkin.
 */
export const SKYLINE = (() => {
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI / 6) * i
    return `M118 40L${(118 + 27 * Math.cos(a)).toFixed(1)} ${(40 + 27 * Math.sin(a)).toFixed(1)}`
  }).join('')
  const pods = Array.from({ length: 16 }, (_, i) => {
    const a = (Math.PI / 8) * i
    return `<circle cx="${(118 + 29 * Math.cos(a)).toFixed(1)}" cy="${(40 + 29 * Math.sin(a)).toFixed(1)}" r="1.6"/>`
  }).join('')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 80" preserveAspectRatio="xMidYMax meet" fill="currentColor">` +
    // Houses of Parliament
    `<path d="M0 80V60H6V54L8 50L10 54V60H16V56H22V60H30V52L32 48L34 52V60H40V56H46V60H52V48H56V60H60V80Z"/>` +
    // Big Ben
    `<path d="M62 80V30H64V24H72V30H74V80Z"/><path d="M63 24L68 6L73 24Z"/>` +
    // low buildings
    `<path d="M74 80V66H86V62H90V80Z"/>` +
    // London Eye
    `<g fill="none" stroke="currentColor"><circle cx="118" cy="40" r="27" stroke-width="2.2"/><circle cx="118" cy="40" r="20" stroke-width="0.8"/><path d="${spokes}" stroke-width="0.8"/><path d="M118 40L106 80M118 40L130 80" stroke-width="2.6"/></g>` +
    `<circle cx="118" cy="40" r="3"/>${pods}` +
    `<path d="M96 80V72H140V80Z"/>` +
    // offices
    `<path d="M146 80V58H156V52H162V80Z"/><path d="M164 80V64H172V80Z"/>` +
    // the Shard
    `<path d="M174 80L188 10L190 6L191 10L204 80Z"/>` +
    `<path d="M206 80V62H214V80Z"/>` +
    // Tower Bridge
    `<path d="M218 80V68H226V80Z"/>` +
    `<path d="M228 80V36L230 30V26L232 22L234 26V30L236 26L238 22L240 26V30L242 36V80Z"/>` +
    `<path d="M278 80V36L280 30V26L282 22L284 26V30L286 26L288 22L290 26V30L292 36V80Z"/>` +
    `<path d="M242 40H278V44H242Z"/><path d="M218 66H302V70H218Z"/>` +
    `<path d="M222 66Q226 48 228 40" fill="none" stroke="currentColor" stroke-width="1.6"/>` +
    `<path d="M242 50Q260 64 278 50" fill="none" stroke="currentColor" stroke-width="1.6"/>` +
    `<path d="M292 40Q296 50 302 66" fill="none" stroke="currentColor" stroke-width="1.6"/>` +
    `<path d="M302 80V64H310V80Z"/>` +
    // St Paul's
    `<path d="M314 80V60H322V54H348V60H356V80Z"/>` +
    `<path d="M324 54V48H346V54Z"/><path d="M325 48A10 12 0 0 1 345 48Z"/>` +
    `<path d="M333 36H337V30H333Z"/><path d="M334.4 30V24H335.6V30Z"/><path d="M332.5 26.5H337.5V27.5H332.5Z"/>` +
    `<path d="M310 52L312 44L314 52V80H310Z"/><path d="M356 52L358 44L360 52V80H356Z"/>` +
    // the Gherkin
    `<path d="M370 80C364 60 366 40 376 30C386 40 388 60 382 80Z"/>` +
    `<path d="M384 80V60H392V54H398V80Z"/>` +
    // ground
    `<path d="M0 78H400V80H0Z"/>` +
    `</svg>`
  )
})()
