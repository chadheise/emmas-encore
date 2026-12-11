/**
 * Show-specific poster art: a small flat drawing for shows with a well-known symbol (Phantom's mask,
 * Wicked's hat, Hamlet's skull…), in the same style as the generic motifs in poster.ts. Each one is
 * drawn in a 100×100 box with the poster's three colours, so it takes the show's usual palette.
 * Shows not listed here keep the generic motif for their category. These are evocations of each
 * show, never copies of its logo or artwork.
 */
import { starPath } from './art'
import { normKey } from './format'

export interface Paint {
  /** The main shape colour. */
  fill: string
  /** The highlight colour (gold, pink or white, depending on the palette). */
  accent: string
  /** The poster's background colour, for holes and details cut into shapes. */
  bg: string
}

type Art = (c: Paint) => string

// Small drawing helpers, all in the 100×100 box.
const p = (d: string, c: string, extra = '') => `<path d="${d}" fill="${c}"${extra}/>`
const ln = (d: string, c: string, w: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`
const circ = (cx: number, cy: number, r: number, c: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`
const rect = (x: number, y: number, w: number, h: number, c: string, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} fill="${c}"/>`
const ell = (cx: number, cy: number, rx: number, ry: number, c: string, rot = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`
const g = (transform: string, body: string) => `<g transform="${transform}">${body}</g>`
/** The four-pointed twinkle used on the generic posters. */
const sparkle = (x: number, y: number, r: number, c: string) => {
  const a = +(r * 0.28).toFixed(2)
  const b = +(r * 0.72).toFixed(2)
  return p(`M${x} ${y - r}l${a} ${b} ${b} ${a}-${b} ${a}-${a} ${b}-${a}-${b}-${b}-${a} ${b}-${a}z`, c)
}
const heart = (cx: number, cy: number, s: number, c: string) =>
  g(
    `translate(${cx} ${cy}) scale(${s})`,
    p('M0 .38C-.36 .12-.5-.04-.5-.2C-.5-.4-.34-.5-.2-.5C-.1-.5 0-.42 0-.34C0-.42.1-.5.2-.5C.34-.5.5-.4.5-.2C.5-.04.36.12 0 .38Z', c),
  )
const star = (cx: number, cy: number, r: number, c: string) => p(starPath(cx, cy, r), c)
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const f1 = (n: number) => +n.toFixed(1)

/** Points along a quadratic curve, for strings of lights and the like. */
function along(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, n: number): [number, number][] {
  return range(n).map((i) => {
    const t = (i + 0.5) / n
    const u = 1 - t
    return [f1(u * u * x0 + 2 * u * t * x1 + t * t * x2), f1(u * u * y0 + 2 * u * t * y1 + t * t * y2)]
  })
}

/** Petals or ruffles arranged in a ring. */
function ring(cx: number, cy: number, n: number, dist: number, rx: number, ry: number, c: string): string {
  return range(n)
    .map((i) => {
      const a = (360 / n) * i
      const rad = (a * Math.PI) / 180
      return ell(f1(cx + dist * Math.sin(rad)), f1(cy - dist * Math.cos(rad)), rx, ry, c, f1(a))
    })
    .join('')
}

const skull: Art = ({ fill, bg }) =>
  p('M24 48C24 26 36 14 50 14C64 14 76 26 76 48C76 58 72 64 66 67V80H34V67C28 64 24 58 24 48Z', fill) +
  ell(38, 48, 8, 9, bg) +
  ell(62, 48, 8, 9, bg) +
  p('M50 58L45 68H55Z', bg) +
  ln('M42 72V80M50 72V80M58 72V80', bg, 2.4)

const guitar: Art = ({ fill, accent, bg }) =>
  rect(46, 6, 8, 44, accent, 2) +
  rect(43, 2, 14, 10, accent, 3) +
  circ(50, 50, 16, fill) +
  circ(50, 74, 21, fill) +
  circ(50, 58, 7, bg) +
  rect(42, 78, 16, 5, bg, 2) +
  ln('M48 12V78M52 12V78', bg, 0.8, ' opacity="0.7"')

const crown = (c: Paint) =>
  p('M10 74L16 28L34 50L50 16L66 50L84 28L90 74Z', c.fill) +
  rect(10, 76, 80, 12, c.accent, 3) +
  circ(16, 26, 5, c.accent) +
  circ(50, 14, 6, c.accent) +
  circ(84, 26, 5, c.accent)

const ART: Record<string, Art> = {
  // ——— Long-running London shows (data/show-catalogue.json) ———
  'les miserables': ({ fill, accent, bg }) =>
    ln('M24 92V8', fill, 5) +
    p('M26 12C40 4 52 18 66 12S88 10 92 14V50C80 56 70 44 56 50S36 54 26 50Z', accent) +
    ln('M52 14V50', bg, 4, ' opacity="0.5"') +
    p('M4 94L14 78L30 84L42 70L58 80L74 72L96 94Z', fill),
  'phantom of the opera': ({ fill, accent, bg }) =>
    p('M50 10C70 8 86 24 86 46C86 64 76 78 58 84C54 70 52 58 50 48Z', fill) +
    ell(68, 40, 8, 5, bg, -8) +
    ln('M28 92Q34 82 32 70', fill, 3) +
    ell(24, 84, 7, 3.5, fill, -30) +
    circ(32, 64, 11, accent) +
    ln('M28 62Q32 58 36 62Q34 68 30 66', bg, 2),
  wicked: ({ fill, accent }) =>
    p('M66 6Q44 18 34 62H74Q66 38 66 6Z', fill) +
    rect(36, 50, 37, 11, accent) +
    ell(54, 66, 44, 9, fill) +
    sparkle(18, 30, 9, accent) +
    sparkle(86, 34, 6, accent),
  'lion king': ({ fill, accent }) => circ(50, 44, 30, accent) + p('M4 92V72L38 62L56 50L96 54L82 62L70 74L96 84V92Z', fill),
  'book of mormon': ({ fill, accent, bg }) =>
    ln('M30 22L26 10M50 18V4M70 22L74 10', accent, 4) +
    p('M50 34C38 26 20 26 8 30V84C20 80 38 80 50 88C62 80 80 80 92 84V30C80 26 62 26 50 34Z', fill) +
    ln('M50 34V88', bg, 2) +
    ln('M16 44C26 42 34 42 42 46M16 56C26 54 34 54 42 58M58 46C66 42 74 42 84 44M58 58C66 54 74 54 84 56', bg, 2),
  'mamma mia': ({ fill, accent, bg }) =>
    circ(82, 18, 9, accent) +
    p('M30 44A20 20 0 0 1 70 44Z', accent) +
    ln('M50 24V16', accent, 3) +
    rect(26, 44, 48, 34, fill) +
    p('M44 78V64A6 6 0 0 1 56 64V78Z', bg) +
    rect(32, 52, 8, 8, bg, 1) +
    rect(60, 52, 8, 8, bg, 1) +
    ln('M6 88q8-6 16 0t16 0 16 0 16 0 16 0 16 0', accent, 4),
  hamilton: ({ fill, accent }) =>
    p('M86 6C56 10 34 34 26 74C36 62 48 54 60 46C54 46 50 46 46 46C56 40 64 34 70 28C66 28 62 28 58 28C70 20 80 14 86 6Z', fill) +
    ln('M26 74L18 90', accent, 3) +
    star(70, 72, 16, accent),
  six: ({ fill, accent }) =>
    p('M8 80L10 26L18 50L26 16L34 50L42 26L50 50L58 26L66 50L74 16L82 50L90 26L92 80Z', fill) +
    rect(8, 78, 84, 11, accent, 3) +
    [10, 26, 42, 58, 74, 90].map((x, i) => circ(x, i === 1 || i === 4 ? 16 : 26, 4, accent)).join(''),
  'mj the musical': ({ fill, accent }) =>
    g(
      'rotate(-12 50 50)',
      p('M28 58C26 30 36 24 50 32C64 24 74 30 72 58Z', fill) + rect(28, 48, 44, 9, accent) + p('M6 62C22 52 78 52 94 62C80 70 20 70 6 62Z', fill),
    ) +
    sparkle(20, 84, 8, accent) +
    sparkle(80, 86, 6, accent) +
    sparkle(84, 16, 5, accent),
  'moulin rouge the musical': ({ fill, accent, bg }) =>
    p('M30 50L50 32L70 50Z', fill) +
    rect(34, 48, 32, 44, fill) +
    p('M44 92V80A6 6 0 0 1 56 80V92Z', bg) +
    rect(46, 58, 8, 10, bg, 1) +
    [0, 90, 180, 270].map((a) => g(`rotate(${a + 20} 50 40)`, rect(45, 6, 10, 32, accent, 1) + ln('M50 8V36', fill, 1.4))).join('') +
    circ(50, 40, 5, fill),
  'back to the future': ({ fill, accent, bg }) =>
    circ(40, 58, 32, fill) +
    circ(40, 58, 25, bg) +
    range(12)
      .map((i) => {
        const a = (i * Math.PI) / 6
        return circ(f1(40 + 21 * Math.sin(a)), f1(58 - 21 * Math.cos(a)), 1.8, fill)
      })
      .join('') +
    ln('M40 58V42M40 58L50 64', fill, 3.5) +
    p('M74 2L58 40H70L60 74L88 30H76L86 2Z', accent),
  'harry potter and the cursed child': ({ fill, accent }) =>
    p('M58 4L42 26H52L40 46L64 20H54L64 4Z', accent) +
    `<circle cx="30" cy="66" r="16" fill="none" stroke="${fill}" stroke-width="5"/>` +
    `<circle cx="70" cy="66" r="16" fill="none" stroke="${fill}" stroke-width="5"/>` +
    ln('M46 64Q50 58 54 64M14 62L6 56M86 62L94 56', fill, 4),
  mousetrap: ({ fill, accent, bg }) =>
    ln('M20 72V38H66V72', accent, 4) +
    rect(8, 72, 84, 14, fill, 3) +
    ln('M18 79H82', bg, 1.6, ' opacity="0.6"') +
    p('M60 72L92 54V72Z', accent) +
    circ(80, 64, 2.5, bg) +
    circ(72, 68, 2, bg),
  'operation mincemeat': ({ fill, accent, bg }) =>
    ln('M38 40V30H62V40', fill, 5) +
    rect(12, 40, 76, 48, fill, 6) +
    rect(12, 56, 76, 7, accent) +
    rect(44, 52, 12, 14, accent, 2) +
    circ(50, 59, 2.5, bg) +
    p('M70 18C76 12 88 12 92 18C88 24 76 24 70 18ZM70 18L64 12V24Z', accent),
  hadestown: ({ fill, accent, bg }) =>
    circ(76, 18, 6, fill) +
    circ(86, 10, 4, fill) +
    p('M6 92V58L26 68V58L46 68V58L64 68V30H78V92Z', fill) +
    rect(14, 74, 8, 8, bg) +
    rect(34, 74, 8, 8, bg) +
    ln('M28 92Q30 70 26 54', accent, 3) +
    ell(20, 70, 7, 3, accent, -30) +
    ring(26, 46, 6, 6, 5, 7, accent) +
    circ(26, 46, 4, bg),
  'devil wears prada': ({ fill, accent }) =>
    p('M8 80Q8 70 22 68L44 64Q58 60 70 40L86 32Q92 32 92 40L90 50L84 52V92H80L78 56Q66 66 56 76Q44 86 24 86H8Z', fill) +
    ln('M8 86H24Q44 86 56 76Q66 66 78 56', accent, 3) +
    sparkle(24, 30, 9, accent),
  'stranger things the first shadow': ({ fill, accent, bg }) =>
    ln('M2 16Q50 56 98 16M2 52Q50 92 98 52', fill, 2) +
    [...along(2, 16, 50, 56, 98, 16, 6), ...along(2, 52, 50, 92, 98, 52, 6)]
      .map(([x, y], i) => rect(x - 2.5, y, 5, 4, bg) + ell(x, y + 10, 5, 7, i % 2 ? fill : accent))
      .join(''),
  paddington: ({ fill, accent, bg }) =>
    p('M30 40C30 14 70 14 70 40Z', fill) +
    rect(30, 32, 40, 6, accent) +
    p('M12 44C22 34 78 34 88 44C78 50 22 50 12 44Z', fill) +
    rect(36, 60, 28, 32, accent, 5) +
    rect(33, 56, 34, 7, fill, 2) +
    rect(40, 70, 20, 12, bg, 2),
  'starlight express': ({ fill, accent, bg }) =>
    p('M22 18H48V52C60 52 78 54 84 62C88 66 88 72 84 74H18Z', fill) +
    ln('M28 28H42M28 36H42M28 44H42', bg, 2.5) +
    circ(30, 82, 9, accent) +
    circ(72, 82, 9, accent) +
    circ(30, 82, 3, bg) +
    circ(72, 82, 3, bg) +
    star(78, 24, 14, accent),
  titanique: ({ fill, accent, bg }) =>
    [26, 44, 62].map((x) => rect(x, 30, 11, 26, accent) + rect(x, 30, 11, 6, fill)).join('') +
    p('M4 58H96L84 82H16Z', fill) +
    ln('M18 66H82', bg, 2, ' stroke-dasharray="1 5"') +
    ln('M4 90q8-6 16 0t16 0 16 0 16 0 16 0 16 0', accent, 4),
  'choir of man': ({ fill, accent, bg }) =>
    p('M28 24H72L66 92H34Z', accent) +
    p('M24 26C22 14 36 10 42 16C46 8 62 8 66 16C74 12 82 20 76 28H24Z', fill) +
    ln('M28 24L34 92H66L72 24', fill, 3) +
    ln('M40 40L42 82', bg, 3, ' opacity="0.5"'),
  'play that goes wrong': ({ fill, accent, bg }) =>
    circ(50, 8, 3, accent) +
    ln('M50 8L27 21', accent, 2) +
    ln('M88 41L84 30', accent, 2) +
    g('rotate(18 50 56)', rect(18, 30, 64, 50, fill, 2) + rect(26, 38, 48, 34, bg)) +
    ln('M44 46L54 58L46 64L58 78', accent, 2.5),
  showstopper: ({ fill, accent, bg }) =>
    circ(50, 40, 25, accent) +
    p('M38 58H62V70H38Z', accent) +
    rect(38, 68, 24, 18, fill, 3) +
    ln('M38 74H62M38 80H62', bg, 2) +
    ln('M50 66V46L44 38M50 46L56 38', bg, 2.4) +
    ln('M12 40H4M96 40H88M20 12L14 6M80 12L86 6M50 6V2', fill, 4),
  'matilda the musical': ({ fill, accent, bg }) =>
    rect(16, 74, 68, 14, fill, 2) +
    rect(22, 60, 60, 14, accent, 2) +
    rect(12, 46, 66, 14, fill, 2) +
    ln('M20 81H78M28 67H76M18 53H70', bg, 1.4) +
    p('M44 40L30 30V48ZM44 40L58 30V48Z', accent) +
    circ(44, 40, 4, accent),
  'a christmas carol': ({ fill, accent, bg }) =>
    p('M50 8C58 18 60 26 50 32C40 26 42 18 50 8Z', accent) +
    rect(38, 34, 24, 48, fill, 2) +
    ln('M44 40V74', bg, 2, ' opacity="0.5"') +
    ell(50, 84, 30, 7, accent) +
    ln('M80 84C92 84 92 70 80 72', accent, 4) +
    sparkle(18, 22, 7, fill) +
    sparkle(84, 34, 6, fill),
  nutcracker: ({ fill, accent, bg }) =>
    ell(62, 10, 8, 6, accent, 30) +
    rect(34, 10, 32, 26, fill, 3) +
    rect(34, 28, 32, 6, accent) +
    rect(36, 36, 28, 22, accent) +
    circ(44, 44, 2.5, bg) +
    circ(56, 44, 2.5, bg) +
    p('M34 54H66V68L50 74L34 68Z', fill) +
    ln('M42 58V64M50 58V66M58 58V64', bg, 2) +
    rect(30, 74, 40, 20, fill, 4) +
    circ(50, 80, 2.5, accent) +
    circ(50, 88, 2.5, accent),
  'swan lake': ({ fill, accent }) =>
    p('M20 70C20 60 40 56 60 62C70 64 80 60 88 52C88 70 74 82 50 82C32 82 20 78 20 70Z', fill) +
    ln('M30 66C20 46 22 28 34 20C42 16 50 20 48 28', fill, 7) +
    p('M48 26L60 30L48 32Z', accent) +
    ln('M6 90q8-5 16 0t16 0 16 0 16 0 16 0 16 0', accent, 3),

  // ——— Further shows ———
  'dancing at lughnasa': ({ fill, accent, bg }) =>
    p('M14 88V52C14 18 86 18 86 52V88Z', fill) +
    circ(50, 50, 16, bg) +
    ln('M38 44H62M36 50H64M38 56H62', fill, 1.6) +
    circ(32, 76, 5, accent) +
    circ(68, 76, 5, accent) +
    ln('M6 30Q2 44 6 58M94 30Q98 44 94 58', accent, 3),
  'a midsummer nights dream': ({ fill, accent }) =>
    p('M60 8A40 40 0 1 0 92 66A32 32 0 1 1 60 8Z', fill) +
    sparkle(76, 24, 9, accent) +
    sparkle(86, 44, 5, accent) +
    ring(70, 80, 5, 6, 4, 6, accent) +
    circ(70, 80, 3, fill),
  'a streetcar named desire': ({ fill, accent, bg }) =>
    ln('M6 4H94M50 4V16', accent, 2.4) +
    rect(20, 16, 60, 70, fill, 10) +
    rect(36, 20, 28, 8, accent, 2) +
    rect(26, 32, 48, 24, bg, 3) +
    ln('M50 32V56', fill, 2) +
    circ(32, 70, 5, accent) +
    circ(68, 70, 5, accent) +
    rect(14, 86, 72, 6, fill, 2),
  'accidental death of an anarchist': ({ fill, accent, bg }) =>
    p('M10 44C10 26 90 26 90 44L80 54H20Z', fill) +
    rect(20, 50, 60, 10, accent) +
    p('M20 60C30 74 70 74 80 60Z', fill) +
    star(50, 40, 9, accent) +
    ln('M26 55H74', bg, 1.4, ' opacity="0.6"'),
  arcadia: ({ fill, accent, bg }) =>
    rect(18, 66, 10, 14, fill, 3) +
    rect(58, 66, 10, 14, fill, 3) +
    p('M8 72C8 42 24 30 44 30C64 30 80 42 80 72Z', fill) +
    ln('M24 72L30 50H58L64 72M44 30V50M30 50L18 44M58 50L70 44', bg, 2) +
    ell(86, 60, 9, 7, fill) +
    circ(88, 58, 1.6, bg) +
    circ(70, 18, 9, accent) +
    ln('M70 9Q72 4 76 4', fill, 2),
  'as you like it': ({ fill, accent }) =>
    rect(44, 56, 12, 36, fill, 2) + circ(50, 36, 26, fill) + circ(28, 50, 16, fill) + circ(72, 50, 16, fill) + heart(50, 40, 22, accent),
  'backstairs billy': ({ fill, accent }) =>
    p('M30 18L34 8L42 14L50 6L58 14L66 8L70 18Z', accent) +
    p('M18 26H82L50 60Z', fill) +
    ln('M50 58V86M32 88H68', fill, 5) +
    ln('M40 28L58 46', accent, 2) +
    circ(58, 46, 5, accent),
  'ballet shoes': ({ fill, accent, bg }) =>
    ell(36, 54, 13, 32, fill, -16) +
    ell(38, 44, 7, 14, bg, -16) +
    ell(64, 54, 13, 32, fill, 16) +
    ell(62, 44, 7, 14, bg, 16) +
    ln('M38 44C30 26 20 20 10 18M62 44C70 26 80 20 90 18M38 44C44 30 50 24 50 10M62 44C58 30 56 22 58 10', accent, 2.4),
  'beautiful little fool': ({ fill, accent }) =>
    p('M18 32H82C82 50 68 58 50 58C32 58 18 50 18 32Z', fill) +
    ln('M50 58V84M32 88H68', fill, 5) +
    circ(42, 22, 3, accent) +
    circ(54, 14, 2.5, accent) +
    circ(60, 24, 2, accent) +
    sparkle(84, 18, 8, accent) +
    sparkle(14, 70, 6, accent),
  'benjamin button': ({ fill, accent, bg }) =>
    circ(50, 54, 30, fill) +
    circ(50, 54, 24, bg) +
    ln('M50 54V36M50 54L38 62', fill, 3.5) +
    ln('M84 34A40 40 0 0 0 16 34', accent, 4) +
    p('M8 30L24 28L16 42Z', accent),
  'boys from the blackstuff': ({ fill, accent, bg }) =>
    ln('M74 10L46 62', fill, 6) + ln('M64 8H84', accent, 6) + p('M28 56L56 66L46 94L20 84Z', accent) + ln('M36 66L46 70', bg, 2),
  brigadoon: ({ fill, accent, bg }) =>
    ln('M36 40L30 10M42 38L40 6M50 36V4M58 38L60 6M64 40L70 10', accent, 4) +
    p('M32 50C32 36 68 36 68 50C68 62 60 70 50 70C40 70 32 62 32 50Z', fill) +
    ln('M38 44L62 64M62 44L38 64M50 40V68', bg, 1.6) +
    ln('M50 70V94', fill, 4) +
    p('M50 84C40 80 30 84 20 76C30 74 40 74 50 80ZM50 88C60 84 70 86 82 78C72 76 60 78 50 84Z', fill),
  carmen: ({ fill, accent, bg }) =>
    p('M50 84L6.7 59A50 50 0 0 1 93.3 59Z', fill) +
    range(7)
      .map((i) => {
        const a = ((-150 + i * 20) * Math.PI) / 180
        return ln(`M50 84L${f1(50 + 48 * Math.cos(a))} ${f1(84 + 48 * Math.sin(a))}`, bg, 1.6)
      })
      .join('') +
    circ(50, 82, 10, accent) +
    ln('M46 80Q50 76 54 80Q52 86 48 84', bg, 1.8),
  clueless: ({ fill, accent, bg }) =>
    ln('M36 40V30A14 14 0 0 1 64 30V40', accent, 4) +
    p('M20 40H80L84 92H16Z', fill) +
    heart(50, 66, 24, accent) +
    sparkle(84, 20, 7, accent) +
    ln('M20 48H80', bg, 1.4, ' opacity="0.5"'),
  coriolanus: ({ fill, accent }) =>
    p('M50 4L56 16V62H44V16Z', fill) +
    rect(30, 62, 40, 7, accent, 2) +
    rect(46, 69, 8, 16, fill, 2) +
    circ(50, 89, 5, accent) +
    range(5)
      .map(
        (i) => ell(f1(26 - i * 1.5), f1(70 - i * 11), 4, 8, accent, -20 - i * 6) + ell(f1(74 + i * 1.5), f1(70 - i * 11), 4, 8, accent, 20 + i * 6),
      )
      .join(''),
  'crazy for you': ({ fill, accent }) =>
    rect(30, 14, 36, 46, fill, 2) +
    rect(30, 48, 36, 7, accent) +
    ell(48, 62, 32, 6, fill) +
    ln('M82 92V38A9 9 0 0 0 64 38', accent, 4) +
    sparkle(14, 26, 7, accent),
  'double feature': ({ fill, accent, bg }) =>
    rect(36, 78, 60, 14, accent) +
    range(6)
      .map((i) => rect(40 + i * 9.5, 81, 5, 3, bg) + rect(40 + i * 9.5, 87, 5, 3, bg))
      .join('') +
    circ(42, 46, 36, fill) +
    circ(42, 46, 5, bg) +
    range(5)
      .map((i) => {
        const a = (i * 2 * Math.PI) / 5
        return circ(f1(42 + 20 * Math.sin(a)), f1(46 - 20 * Math.cos(a)), 8, bg)
      })
      .join(''),
  'east is south': ({ fill, accent, bg }) =>
    circ(50, 50, 40, fill) +
    circ(50, 50, 32, bg) +
    ln('M50 12V18M50 82V88M12 50H18M82 50H88', fill, 3) +
    g('rotate(90 50 50)', p('M50 22L58 50H42Z', accent) + p('M50 78L58 50H42Z', fill)) +
    circ(50, 50, 4, accent),
  elephant: ({ fill, accent, bg }) =>
    ell(56, 50, 32, 24, fill) +
    rect(36, 60, 11, 30, fill, 3) +
    rect(66, 60, 11, 30, fill, 3) +
    circ(26, 44, 18, fill) +
    ln('M14 50C6 64 8 80 18 84', fill, 8) +
    ell(34, 44, 10, 15, accent, -8) +
    circ(20, 38, 2.5, bg) +
    ln('M88 48Q94 56 90 64', fill, 3),
  'every brilliant thing': ({ fill, accent, bg }) =>
    g(
      'rotate(-6 50 50)',
      rect(18, 8, 64, 84, fill, 4) +
        range(5)
          .map((i) => ln(`M26 ${24 + i * 14}l4 4 7-8`, accent, 3) + ln(`M44 ${24 + i * 14}H72`, bg, 2))
          .join(''),
    ),
  evita: ({ fill, accent }) =>
    star(50, 28, 20, accent) +
    rect(8, 52, 84, 7, fill, 2) +
    range(9)
      .map((i) => rect(12 + i * 9.4, 59, 4, 22, fill, 2))
      .join('') +
    rect(8, 80, 84, 10, fill, 2),
  fangirls: ({ fill, accent }) => heart(50, 56, 70, fill) + heart(22, 22, 20, accent) + heart(82, 18, 14, accent) + sparkle(84, 84, 8, accent),
  'fawlty towers': ({ fill, accent }) =>
    rect(46, 28, 8, 10, accent, 2) +
    p('M18 72A32 32 0 0 1 82 72Z', fill) +
    rect(10, 72, 80, 12, accent, 3) +
    ln('M20 22L28 30M80 22L72 30M50 8V18', accent, 4),
  giant: ({ fill, accent, bg }) =>
    rect(30, 14, 40, 10, accent, 3) +
    rect(26, 24, 48, 66, fill, 10) +
    ln('M50 60C44 60 42 52 48 50C56 48 60 56 56 62C50 70 38 66 38 56C38 44 54 38 62 46', bg, 3) +
    sparkle(38, 76, 5, accent) +
    sparkle(62, 34, 5, accent),
  'girl from the north country': guitar,
  'glengarry glen ross': ({ fill, accent, bg }) =>
    p('M12 40C12 24 88 24 88 40L80 48H66L64 38H36L34 48H20Z', accent) +
    p('M18 84C18 60 30 48 50 48C70 48 82 60 82 84Z', fill) +
    circ(50, 68, 13, bg) +
    range(8)
      .map((i) => {
        const a = ((i * 40 - 140) * Math.PI) / 180
        return circ(f1(50 + 9 * Math.sin(a)), f1(68 - 9 * Math.cos(a)), 2, fill)
      })
      .join(''),
  'good night oscar': ({ fill, accent }) =>
    ln('M22 46L62 16', accent, 3) +
    p('M10 48H64C78 48 90 40 90 30C90 20 80 14 72 18C64 22 58 30 46 30H10Z', fill) +
    rect(10, 48, 54, 10, accent) +
    ln('M16 49V54M24 49V54M34 49V54M42 49V54M50 49V54M58 49V54', fill, 2.6) +
    ln('M16 58V88M56 58V88M84 38V80', fill, 5),
  'groundhog day': ({ fill, accent, bg }) =>
    p('M14 34A14 14 0 0 1 34 16ZM86 34A14 14 0 0 0 66 16Z', accent) +
    ln('M30 82L22 92M70 82L78 92', fill, 5) +
    circ(50, 54, 32, fill) +
    circ(50, 54, 25, bg) +
    ln('M50 54V38M50 54L62 60', fill, 3.5) +
    rect(46, 14, 8, 8, accent, 2),
  'guys dolls': ({ fill, accent, bg }) =>
    g('rotate(-14 32 52)', rect(14, 34, 36, 36, fill, 7) + circ(24, 44, 3.5, bg) + circ(32, 52, 3.5, bg) + circ(40, 60, 3.5, bg)) +
    g(
      'rotate(16 68 58)',
      rect(50, 40, 36, 36, accent, 7) + circ(60, 50, 3.5, fill) + circ(76, 50, 3.5, fill) + circ(60, 66, 3.5, fill) + circ(76, 66, 3.5, fill),
    ),
  hamlet: skull,
  'hay fever': ({ fill, accent }) =>
    ln('M50 50Q54 74 46 94', fill, 4) +
    ell(60, 78, 9, 4, fill, -30) +
    ring(50, 40, 10, 18, 7, 13, fill) +
    circ(50, 40, 10, accent) +
    sparkle(86, 70, 6, accent),
  'hello dolly': ({ fill, accent }) =>
    p('M64 48C66 26 82 12 94 6C90 22 82 36 70 52Z', accent) +
    p('M60 46C54 28 58 14 66 6C70 20 70 34 66 50Z', accent) +
    p('M28 64C28 42 72 42 72 64Z', fill) +
    rect(28, 54, 44, 8, accent) +
    ell(50, 66, 44, 11, fill),
  hercules: ({ fill, accent, bg }) =>
    rect(22, 14, 56, 8, fill, 2) +
    circ(22, 22, 6, fill) +
    circ(78, 22, 6, fill) +
    rect(30, 24, 40, 60, fill) +
    ln('M38 28V80M46 28V80M54 28V80M62 28V80', bg, 2) +
    rect(20, 84, 60, 8, fill, 2) +
    p('M88 30L74 54H84L72 80L96 48H86L94 30Z', accent),
  'here we are': ({ fill, accent, bg }) =>
    circ(50, 52, 30, fill) +
    `<circle cx="50" cy="52" r="20" fill="none" stroke="${bg}" stroke-width="2"/>` +
    ln('M10 18V36Q10 42 14 42Q18 42 18 36V18M14 18V36M14 42V86', accent, 3) +
    p('M86 16C92 24 92 40 86 46V86', accent) +
    ln('M86 16V86', accent, 4),
  'here you come again': ({ fill, accent, bg }) =>
    ell(32, 34, 20, 16, fill, -30) +
    ell(68, 34, 20, 16, fill, 30) +
    ell(34, 64, 14, 11, accent, 30) +
    ell(66, 64, 14, 11, accent, -30) +
    ln('M50 28V78M50 28L42 14M50 28L58 14', bg, 4) +
    ln('M50 28V78', fill, 2),
  'i was a teenage she devil': ({ fill, accent }) =>
    ln('M14 72C14 40 86 40 86 72', fill, 6) +
    p('M28 50C20 38 20 24 28 10C32 26 40 36 42 44Z', accent) +
    p('M72 50C80 38 80 24 72 10C68 26 60 36 58 44Z', accent) +
    heart(50, 80, 18, accent),
  'into the woods': ({ fill, accent }) =>
    p('M24 24L40 58H30L44 84H4L18 58H8Z', fill) +
    p('M50 6L70 46H60L76 84H24L40 46H30Z', accent) +
    p('M78 24L94 58H86L96 84H58L68 58H60Z', fill) +
    rect(46, 84, 8, 10, accent) +
    rect(20, 84, 8, 8, fill) +
    rect(74, 84, 8, 8, fill),
  'jajas african hair braiding': ({ fill, accent }) =>
    rect(40, 6, 20, 36, accent, 9) +
    rect(20, 42, 60, 12, fill, 3) +
    range(7)
      .map((i) => ln(`M${26 + i * 8} 54V92`, fill, 4))
      .join(''),
  'kinky boots': ({ fill, accent }) =>
    p('M34 6H58V60Q62 64 78 70Q90 74 90 84V88H48Q42 88 40 80L38 94H34Z', fill) +
    rect(34, 6, 24, 9, accent) +
    sparkle(18, 30, 8, accent) +
    sparkle(78, 30, 6, accent),
  kyoto: ({ fill, accent, bg }) =>
    circ(50, 50, 32, fill) +
    `<ellipse cx="50" cy="50" rx="14" ry="32" fill="none" stroke="${bg}" stroke-width="2"/>` +
    ln('M18 50H82M22 34H78M22 66H78M50 18V82', bg, 2) +
    `<ellipse cx="50" cy="50" rx="46" ry="12" fill="none" stroke="${accent}" stroke-width="3" transform="rotate(-20 50 50)"/>`,
  'les liaisons dangereuses': ({ fill, accent, bg }) =>
    rect(12, 30, 76, 50, fill, 3) +
    ln('M12 30L50 58L88 30', bg, 2) +
    circ(50, 58, 10, accent) +
    p('M88 6C72 8 60 18 54 34C60 30 66 28 72 24C76 18 82 12 88 6Z', accent),
  'minority report': ({ fill, accent, bg }) =>
    p('M6 50C26 20 74 20 94 50C74 80 26 80 6 50Z', fill) + circ(50, 50, 17, accent) + circ(50, 50, 7, bg) + circ(55, 45, 3, fill),
  'mirrored monet': ({ fill, accent, bg }) =>
    p('M10 70A22 10 0 1 1 54 70A22 10 0 0 1 32 80L32 70Z', fill) +
    p('M48 52A20 9 0 1 1 88 52A20 9 0 0 1 68 61L68 52Z', fill) +
    ring(62, 42, 6, 6, 4, 8, accent) +
    circ(62, 42, 3, bg) +
    ln('M8 90q8-4 16 0t16 0M58 82q8-4 16 0t16 0', accent, 2.4),
  moonwalkers: ({ fill, accent, bg }) =>
    circ(50, 62, 32, fill) +
    circ(38, 54, 5, bg) +
    circ(62, 72, 7, bg) +
    circ(64, 46, 3.5, bg) +
    ln('M50 30V6', accent, 3) +
    rect(50, 6, 22, 13, accent, 1) +
    sparkle(16, 16, 7, accent),
  'much ado about nothing': ({ fill, accent, bg }) =>
    ln('M82 50L90 94', accent, 3) +
    p('M8 40C18 28 38 32 50 40C62 32 82 28 92 40C92 60 72 66 60 56C56 52 44 52 40 56C28 66 8 60 8 40Z', fill) +
    ell(30, 44, 9, 6, bg, 8) +
    ell(70, 44, 9, 6, bg, -8) +
    p('M14 36C8 22 12 12 20 4C20 18 22 26 24 32Z', accent),
  'my neighbour totoro': ({ fill, accent }) =>
    p('M10 46A40 40 0 0 1 90 46Q80 40 70 46Q60 40 50 46Q40 40 30 46Q20 40 10 46Z', fill) +
    ln('M50 10V6', fill, 3) +
    ln('M50 46V80A7 7 0 0 1 36 80', accent, 4) +
    ln('M20 60L16 68M28 74L24 82M78 58L74 66', accent, 2.4) +
    ell(78, 86, 7, 8, accent) +
    p('M70 82A8 6 0 0 1 86 82Z', fill) +
    ln('M78 76V74', fill, 2),
  nachtland: ({ fill, accent, bg }) =>
    ln('M30 94L46 12M70 94L54 12M50 60V94', fill, 4) +
    rect(20, 18, 60, 44, accent, 2) +
    rect(26, 24, 48, 32, bg) +
    p('M26 56L40 40L50 50L60 36L74 56Z', fill),
  nye: ({ fill, accent }) =>
    circ(30, 10, 4, accent) +
    circ(70, 10, 4, accent) +
    ln('M30 12V36C30 56 70 56 70 36V12', fill, 5) +
    ln('M50 54V68C50 82 66 86 74 76', fill, 5) +
    circ(76, 70, 11, accent) +
    circ(76, 70, 5, fill),
  octopolis: ({ fill, accent, bg }) =>
    range(6)
      .map((i) => {
        const x = 22 + i * 11.2
        const s = i % 2 ? 1 : -1
        return ln(`M${f1(x)} 50Q${f1(x + 10 * s)} 66 ${f1(x)} 76T${f1(x + 6 * s)} 94`, fill, 6)
      })
      .join('') +
    ell(50, 36, 28, 26, fill) +
    circ(40, 38, 5, bg) +
    circ(60, 38, 5, bg) +
    circ(40, 38, 2, accent) +
    circ(60, 38, 2, accent),
  oedipus: ({ fill, accent }) =>
    ln('M50 10V94', fill, 5) +
    p('M52 18H86L94 26L86 34H52Z', accent) +
    p('M48 40H14L6 48L14 56H48Z', accent) +
    p('M52 62H80L88 70L80 78H52Z', accent),
  oliver: ({ fill, accent, bg }) =>
    ln('M70 10L54 50', accent, 4) +
    ell(74, 8, 7, 5, accent, -66) +
    p('M12 52H88C88 76 72 88 50 88C28 88 12 76 12 52Z', fill) +
    ell(50, 52, 38, 6, fill) +
    ell(50, 52, 32, 3.5, bg),
  'one flew over the cuckoos nest': ({ fill, accent, bg }) =>
    p('M10 34C24 18 40 22 50 32C60 22 76 18 90 34C76 30 60 34 52 44C48 36 26 30 10 34Z', accent) +
    p('M16 70C16 90 84 90 84 70Z', fill) +
    ln('M20 74L30 86M34 72L44 88M50 72L58 88M66 72L72 86M24 80H76', bg, 1.6) +
    ell(38, 68, 6, 5, accent) +
    ell(52, 66, 6, 5, accent),
  'opening night': ({ fill, accent, bg }) =>
    rect(16, 12, 68, 72, fill, 4) +
    rect(26, 22, 48, 52, bg, 2) +
    range(5)
      .map((i) => circ(f1(23 + i * 13.5), 17, 3.5, accent) + circ(21, f1(30 + i * 11), 3.5, accent) + circ(79, f1(30 + i * 11), 3.5, accent))
      .join('') +
    rect(10, 84, 80, 8, fill, 2),
  patriots: ({ fill, accent }) =>
    ln('M50 4V22M42 12H58', accent, 5) +
    p('M38 40C38 24 62 24 62 40Z', fill) +
    rect(34, 38, 32, 7, accent, 2) +
    p('M36 46L40 78H60L64 46Z', fill) +
    rect(26, 78, 48, 12, fill, 3),
  pinocchio: ({ fill, accent }) =>
    ln('M18 16H82M50 6V36', fill, 6) + ln('M18 16L40 66M82 16L60 66M50 36V60', accent, 1.6) + circ(50, 72, 13, fill) + ln('M60 72H90', accent, 4),
  'pins and needles': ({ fill, accent, bg }) =>
    ln('M30 56L22 18M44 52L42 12M58 52L64 14M70 58L80 22', bg, 2.5) +
    circ(22, 16, 5, accent) +
    circ(42, 10, 5, accent) +
    circ(64, 12, 5, accent) +
    circ(80, 20, 5, accent) +
    ell(50, 68, 36, 24, fill) +
    ln('M50 44V92M28 50Q20 68 28 88M72 50Q80 68 72 88', bg, 1.6) +
    p('M42 46L50 40L58 46L50 50Z', accent),
  'red pitch': ({ fill, accent, bg }) => {
    const pent = range(5).map((i) => {
      const a = (i * 72 * Math.PI) / 180
      return [f1(50 + 11 * Math.sin(a)), f1(50 - 11 * Math.cos(a))]
    })
    return (
      circ(50, 50, 36, fill) +
      pent.map(([x, y]) => ln(`M${x} ${y}L${f1(50 + (x - 50) * 3.2)} ${f1(50 + (y - 50) * 3.2)}`, bg, 2)).join('') +
      p(`M${pent.map(([x, y]) => `${x} ${y}`).join('L')}Z`, accent)
    )
  },
  rhinoceros: ({ fill, accent, bg }) =>
    p('M30 40L24 22L42 34Z', fill) +
    p('M12 72C12 50 32 38 56 40C70 42 80 48 88 58C92 64 88 72 80 74L70 78C60 84 30 86 12 72Z', fill) +
    p('M74 50L88 18L84 54Z', accent) +
    p('M62 44L68 30L70 46Z', accent) +
    circ(56, 54, 3, bg),
  'richard ii': (c) => g('rotate(-18 50 52) translate(6 4) scale(0.88)', crown(c)) + ln('M66 88L70 96M78 86L84 92', c.accent, 3),
  'sherlock holmes': ({ fill, accent, bg }) =>
    ln('M58 58L88 88', accent, 10) + circ(40, 40, 28, fill) + circ(40, 40, 20, bg) + ln('M28 30Q32 24 40 22', fill, 3, ' opacity="0.6"'),
  shucked: ({ fill, accent, bg }) =>
    ell(50, 42, 17, 36, accent) +
    range(6)
      .map((i) => ln(`M${36 + i * 6} 14V72`, bg, 1, ' opacity="0.7"'))
      .join('') +
    range(9)
      .map((i) => ln(`M34 ${16 + i * 7}H66`, bg, 1, ' opacity="0.7"'))
      .join('') +
    p('M50 94C30 82 22 58 28 30C38 52 46 70 50 94Z', fill) +
    p('M50 94C70 82 78 58 72 30C62 52 54 70 50 94Z', fill),
  'sing street': ({ fill, accent, bg }) =>
    rect(8, 24, 84, 56, fill, 6) +
    rect(16, 30, 68, 26, accent, 3) +
    rect(30, 38, 40, 12, bg, 6) +
    circ(36, 44, 4, fill) +
    circ(64, 44, 4, fill) +
    p('M26 80L32 66H68L74 80Z', bg),
  'standing at the skys edge': ({ fill, accent, bg }) =>
    rect(20, 12, 58, 82, fill, 2) +
    range(7)
      .map((r) =>
        range(4)
          .map((c) => rect(26 + c * 13, 18 + r * 10.5, 8, 6, bg, 1))
          .join(''),
      )
      .join('') +
    heart(78, 22, 30, accent),
  stereophonic: ({ fill, accent }) =>
    ln('M18 58C18 18 82 18 82 58', fill, 7) +
    rect(8, 50, 20, 30, accent, 6) +
    rect(72, 50, 20, 30, accent, 6) +
    ln('M38 80Q44 72 50 80T62 80', fill, 3),
  'teeth n smiles': ({ fill, accent, bg }) =>
    p('M8 50C28 58 72 58 92 50C80 76 20 76 8 50Z', fill) +
    p('M16 50C34 54 66 54 84 50C78 62 22 62 16 50Z', bg) +
    ln('M34 52V58M50 53V60M66 52V58', fill, 1.4, ' opacity="0.4"') +
    p('M8 50C20 32 40 28 50 40C60 28 80 32 92 50C70 46 30 46 8 50Z', fill) +
    sparkle(84, 20, 8, accent),
  constituent: ({ fill, accent, bg }) =>
    p('M38 54L26 94L38 86L46 92L50 60ZM62 54L74 94L62 86L54 92L50 60Z', fill) +
    ring(50, 40, 14, 22, 7, 10, accent) +
    circ(50, 40, 18, fill) +
    circ(50, 40, 10, bg),
  'fifth step': ({ fill, accent }) =>
    ln('M36 30Q30 22 36 14T36 2M52 30Q46 22 52 14T52 2', accent, 3) +
    p('M18 36H74L68 86H24Z', fill) +
    ln('M74 46C90 46 90 70 70 70', fill, 5) +
    ell(46, 90, 34, 4, accent),
  'hills of california': ({ fill, accent }) =>
    circ(50, 42, 20, accent) + p('M4 92V76C22 58 40 60 56 74C70 62 84 60 96 66V92Z', fill) + sparkle(84, 20, 6, accent),
  'importance of being earnest': ({ fill, accent, bg }) =>
    ln('M30 46C30 18 70 18 70 46', accent, 5) +
    p('M14 46H86L78 90H22Z', fill) +
    p('M14 46H86L82 62C66 70 34 70 18 62Z', accent) +
    rect(44, 60, 12, 10, bg, 2),
  'little big things': ({ fill, accent, bg }) =>
    ell(50, 50, 36, 21, fill, -32) +
    g('rotate(-32 50 50)', ln('M36 50H64', bg, 2) + ln('M40 46V54M46 46V54M52 46V54M58 46V54', bg, 2)) +
    sparkle(84, 82, 7, accent),
  'little foxes': ({ fill, accent, bg }) =>
    p('M12 16L34 40H66L88 16L82 58L50 90L18 58Z', fill) +
    p('M18 24L30 40H22ZM82 24L70 40H78Z', accent) +
    p('M18 58L50 90L50 64Z', accent, ' opacity="0.9"') +
    p('M82 58L50 90L50 64Z', accent, ' opacity="0.9"') +
    circ(36, 52, 3.5, bg) +
    circ(64, 52, 3.5, bg) +
    p('M44 82H56L50 90Z', fill),
  'motive and the cue': ({ fill, accent }) =>
    rect(16, 12, 68, 26, accent, 3) + ln('M22 12V60M78 12V60', fill, 5) + rect(16, 52, 68, 10, accent, 3) + ln('M22 62L78 94M78 62L22 94', fill, 5),
  'music of tim burton danny elfman beyond': ({ fill, accent }) =>
    circ(50, 46, 32, accent) +
    p(
      'M50 40C46 40 44 44 44 48C36 38 20 36 4 44C14 48 18 56 16 66C22 60 30 60 34 66C36 60 40 58 44 60L50 68L56 60C60 58 64 60 66 66C70 60 78 60 84 66C82 56 86 48 96 44C80 36 64 38 56 48C56 44 54 40 50 40Z',
      fill,
    ) +
    p('M45 43L44 33L49 40ZM55 43L56 33L51 40Z', fill),
  'old man and the pool': ({ fill, accent }) =>
    ln('M30 80V26C30 12 48 12 48 26M60 80V26C60 12 78 12 78 26', fill, 5) +
    ln('M30 40H60M30 56H60M30 72H60', fill, 4) +
    ln('M4 84q8-6 16 0t16 0 16 0 16 0 16 0 16 0M12 94q8-6 16 0t16 0 16 0 16 0', accent, 3.5),
  'real thing': ({ fill, accent, bg }) =>
    g('rotate(28 56 50)', rect(48, 30, 18, 58, fill, 5) + rect(54, 6, 6, 26, accent, 2)) +
    circ(22, 76, 10, accent) +
    ln('M16 70Q22 76 16 84M28 68Q22 76 28 84', bg, 1.5),
  'unlikely pilgrimage of harold fry': ({ fill, accent }) =>
    ln('M10 94Q40 70 34 50T70 6', accent, 2, ' stroke-dasharray="3 5"') +
    [
      [24, 80, 25],
      [48, 74, 35],
      [32, 50, 25],
      [58, 40, 35],
      [52, 14, 40],
    ]
      .map(([x, y, r]) => g(`rotate(${r} ${x} ${y})`, ell(x, y - 4, 5, 7, fill) + circ(x, y + 8, 3.6, fill)))
      .join(''),
  'two strangers carry a cake across new york': ({ fill, accent, bg }) =>
    rect(18, 48, 64, 40, fill, 4) +
    p('M18 48H82V58Q76 64 70 58Q64 64 58 58Q52 64 46 58Q40 64 34 58Q28 64 22 58L18 58Z', accent) +
    rect(10, 88, 80, 6, accent, 3) +
    rect(47, 26, 6, 20, bg, 2) +
    p('M50 12C55 18 56 22 50 25C44 22 45 18 50 12Z', accent) +
    sparkle(18, 24, 7, accent) +
    sparkle(84, 30, 5, accent),
  unicorn: ({ fill, accent }) =>
    p('M50 4L66 92H34Z', accent) +
    ln('M44 26L58 22M40 44L62 36M38 62L64 52M36 80L66 70', fill, 3) +
    sparkle(18, 30, 8, accent) +
    sparkle(82, 56, 6, accent),
  vanya: ({ fill, accent, bg }) =>
    [
      [24, 18, 7],
      [48, 6, 8],
      [72, 22, 6],
    ]
      .map(
        ([x, top, w]) =>
          rect(x - w / 2, top, w, 94 - top, fill, 2) +
          ln(`M${x - w / 2} ${top + 18}h${w * 0.6}M${x} ${top + 36}h${w / 2}M${x - w / 2} ${top + 56}h${w * 0.5}`, bg, 2),
      )
      .join('') +
    ell(36, 30, 6, 3, accent, -30) +
    ell(60, 18, 6, 3, accent, 30) +
    ell(84, 40, 6, 3, accent, -20),
  'war horse': ({ fill, accent, bg }) =>
    p('M30 94L36 62C30 56 22 48 16 40C12 32 16 24 26 24L44 14L48 4L54 14C68 18 78 32 82 48L86 94Z', fill) +
    ln('M54 14C64 22 72 32 76 46M60 18C70 28 78 40 80 56', accent, 3) +
    circ(36, 30, 3, bg),
  'weather girl': ({ fill, accent }) =>
    circ(64, 34, 20, accent) +
    p('M18 70C8 70 8 54 20 54C20 40 40 36 46 48C52 38 72 42 70 56C82 56 84 70 74 70Z', fill) +
    ln('M28 80L24 90M44 80L40 90M60 80L56 90', accent, 3),
  'white rabbit red rabbit': ({ fill, accent, bg }) =>
    ell(38, 26, 9, 24, fill, -10) +
    ell(62, 26, 9, 24, accent, 10) +
    ell(38, 28, 4, 16, bg, -10) +
    ell(62, 28, 4, 16, bg, 10) +
    circ(50, 64, 26, fill) +
    circ(40, 60, 3, bg) +
    circ(60, 60, 3, bg) +
    p('M46 70H54L50 75Z', accent),
  'whodunnit unrehearsed': ({ fill, accent }) =>
    ln('M32 32C32 14 68 12 68 34C68 50 50 50 50 66', fill, 11) + circ(50, 86, 7, fill) + sparkle(84, 22, 8, accent),
  'why am i so single': ({ fill, accent, bg }) => heart(50, 56, 76, fill) + ln('M50 34L44 48L56 58L46 72L50 84', bg, 3) + sparkle(18, 20, 7, accent),
  'born with teeth': ({ fill, accent }) =>
    g('rotate(-35 50 50)', p('M50 4L56 16V64H44V16Z', accent) + rect(36, 64, 28, 6, accent, 2) + rect(46, 70, 8, 18, accent, 2)) +
    g('rotate(35 50 50)', p('M50 4C60 20 60 50 50 80C40 50 40 20 50 4Z', fill) + ln('M50 20V94', fill, 2)),
}

// Other spellings of the same shows (keys are normalised with normKey).
const ALIASES: Record<string, string> = {
  'les mis': 'les miserables',
  phantom: 'phantom of the opera',
  'book of mormon the musical': 'book of mormon',
  matilda: 'matilda the musical',
  mj: 'mj the musical',
  'moulin rouge': 'moulin rouge the musical',
  'harry potter and the cursed child parts one and two': 'harry potter and the cursed child',
  'cursed child': 'harry potter and the cursed child',
  'stranger things': 'stranger things the first shadow',
  'devil wears prada the musical': 'devil wears prada',
  'back to the future the musical': 'back to the future',
  'paddington the musical': 'paddington',
  'nutcracker ballet': 'nutcracker',
  'guys and dolls': 'guys dolls',
  'my neighbor totoro': 'my neighbour totoro',
  'two strangers': 'two strangers carry a cake across new york',
  whodunnit: 'whodunnit unrehearsed',
  'christmas carol': 'a christmas carol',
  'midsummer nights dream': 'a midsummer nights dream',
  'streetcar named desire': 'a streetcar named desire',
  'music of tim burton and danny elfman': 'music of tim burton danny elfman beyond',
}

/** The drawing for a show, if it has its own, else undefined. */
export function showArt(title: string): Art | undefined {
  const key = normKey(title)
  return ART[key] ?? ART[ALIASES[key] ?? '']
}

/** Every show that has its own drawing (normalised titles), for tests and the preview sheet. */
export const SHOWS_WITH_ART = Object.keys(ART)
