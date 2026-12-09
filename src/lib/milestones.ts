import type { Visit } from './types'
import { normKey } from './format'
import { chronological } from './insights'
import { NT_STAGES, sameVenue, WEST_END_THEATRES } from './venues'

export interface Milestone {
  id: string
  title: string
  detail: string
  emoji: string
  /** The show that unlocked it (null while locked). */
  at: Visit | null
  /** Progress towards it, for locked milestones. */
  progress?: [number, number]
}

const COUNTS: [number, string, string][] = [
  [1, 'Curtain up', '🎭'],
  [10, 'Regular', '🎟️'],
  [25, 'Quarter century', '🌟'],
  [50, 'Half century', '🏅'],
  [100, 'Century', '💯'],
  [150, '150 club', '🎪'],
  [200, 'Double century', '👑'],
  [300, 'Three hundred', '🏛️'],
  [500, 'Living legend', '🦄'],
]

/**
 * Every milestone, unlocked or not, worked out from the whole diary. A milestone's `at` is the show that
 * tipped it over, so it can say when it happened. Superfan milestones are added for each show or
 * performer she's seen three or more times.
 */
export function milestones(all: Visit[]): Milestone[] {
  const vs = chronological(all)
  const out: Milestone[] = []
  const nth = (n: number) => vs[n - 1] ?? null

  for (const [n, title, emoji] of COUNTS)
    out.push({
      id: `count-${n}`,
      title,
      emoji,
      detail: n === 1 ? 'Your first show in the diary' : `${n} shows seen`,
      at: nth(n),
      progress: [Math.min(vs.length, n), n],
    })

  const firstOf = (id: string, title: string, emoji: string, detail: string, test: (v: Visit) => boolean) =>
    out.push({ id, title, emoji, detail, at: vs.find(test) ?? null })
  firstOf('first-opera', 'First opera', '👸', 'Your first night at the opera', (v) => v.category === 'Opera')
  firstOf('first-dance', 'First dance', '🩰', 'Your first ballet or dance show', (v) => v.category === 'Dance')
  firstOf('first-comedy', 'First stand-up', '😂', 'Your first comedy night', (v) => v.category === 'Comedy')
  firstOf('first-gig', 'First gig', '🎸', 'Your first gig', (v) => v.category === 'Music')
  firstOf('first-ten-plus', 'Off the scale', '✨', 'Your first 10+', (v) => v.tenPlus)
  firstOf('bargain-ten-plus', 'Bargain of the century', '💎', 'A 10+ for £10 or less', (v) => v.tenPlus && v.pricePaid != null && v.pricePaid <= 10)
  firstOf('free-ticket', 'Freebie', '🎁', 'A free ticket', (v) => v.pricePaid === 0)
  firstOf('screening', 'Big screen', '🎬', 'An NT Live, cinema or streamed show', (v) => !!v.recorded)
  firstOf('understudy', 'Understudy spotted', '🌱', 'Saw an understudy go on', (v) => !!v.understudy)

  // Running counts that unlock on the visit that reaches the target.
  const running = (id: string, title: string, emoji: string, detail: string, target: number, keyOf: (v: Visit) => string | null) => {
    const seen = new Set<string>()
    let at: Visit | null = null
    for (const v of vs) {
      const k = keyOf(v)
      if (k) seen.add(k)
      if (!at && seen.size >= target) at = v
    }
    out.push({ id, title, emoji, detail, at, progress: [Math.min(seen.size, target), target] })
  }
  running('venues-10', 'Explorer', '🧭', '10 different venues', 10, (v) => normKey(v.venue) || null)
  running('venues-25', 'Globetrotter', '🗺️', '25 different venues', 25, (v) => normKey(v.venue) || null)
  running('venues-50', 'Every stage in town', '🌆', '50 different venues', 50, (v) => normKey(v.venue) || null)
  running('categories-5', 'All-rounder', '🎨', 'Five different kinds of show', 5, (v) => v.category)
  const westEnd = (v: Visit) => WEST_END_THEATRES.find((t) => sameVenue(t, v.venue)) ?? null
  running('west-end-10', 'West End wanderer', '🎠', '10 West End theatres', 10, westEnd)
  running('west-end-20', 'West End regular', '🏙️', '20 West End theatres', 20, westEnd)
  running('west-end-all', 'Full house', '🏆', `All ${WEST_END_THEATRES.length} West End theatres`, WEST_END_THEATRES.length, westEnd)
  running(
    'nt-all',
    'National treasure',
    '🎡',
    'All three National Theatre stages',
    NT_STAGES.length,
    (v) => NT_STAGES.find((t) => sameVenue(t, v.venue)) ?? null,
  )

  const countWhere = (id: string, title: string, emoji: string, detail: string, target: number, test: (v: Visit) => boolean) => {
    const hits = vs.filter(test)
    out.push({ id, title, emoji, detail, at: hits[target - 1] ?? null, progress: [Math.min(hits.length, target), target] })
  }
  countWhere('ten-plus-5', 'Standing ovations', '👏', 'Five 10+ nights', 5, (v) => v.tenPlus)
  countWhere('ten-plus-10', 'Hall of Famer', '🥇', 'Ten 10+ nights', 10, (v) => v.tenPlus)
  countWhere('matinee-10', 'Matinée idol', '☀️', '10 matinées', 10, (v) => v.time === 'matinee')

  // Same title seen again.
  const titles = new Map<string, Visit[]>()
  for (const v of vs) titles.set(normKey(v.title), [...(titles.get(normKey(v.title)) ?? []), v])
  out.push({
    id: 'rewatch',
    title: 'Encore!',
    emoji: '🔁',
    detail: 'Went back to see a show again',
    at:
      [...titles.values()]
        .filter((g) => g.length > 1)
        .map((g) => g[1])
        .sort(byOrder(vs))[0] ?? null,
  })

  // Two shows in one day.
  const days = new Map<string, Visit[]>()
  for (const v of vs) if (v.date) days.set(v.date, [...(days.get(v.date) ?? []), v])
  out.push({
    id: 'double-header',
    title: 'Double bill',
    emoji: '🎬',
    detail: 'Two shows in one day',
    at:
      [...days.values()]
        .filter((g) => g.length > 1)
        .map((g) => g[1])
        .sort(byOrder(vs))[0] ?? null,
  })

  // A big year.
  const years = new Map<number, Visit[]>()
  for (const v of vs) years.set(v.year, [...(years.get(v.year) ?? []), v])
  const big =
    [...years.values()]
      .filter((g) => g.length >= 50)
      .map((g) => g[49])
      .sort(byOrder(vs))[0] ?? null
  out.push({
    id: 'year-50',
    title: 'Fifty in a year',
    emoji: '📆',
    detail: '50 shows in a single year',
    at: big,
    progress: [Math.min(50, Math.max(0, ...[...years.values()].map((g) => g.length))), 50],
  })

  // Superfan: a show or performer seen three or more times.
  const fans = new Map<string, { name: string; vs: Visit[] }>()
  for (const v of vs) {
    const name = v.performer || v.title
    const k = normKey(name)
    const f = fans.get(k) ?? { name, vs: [] }
    f.vs.push(v)
    fans.set(k, f)
  }
  for (const [k, f] of fans)
    if (f.vs.length >= 3)
      out.push({ id: `superfan:${k}`, title: `${f.name} superfan`, emoji: '💖', detail: `Seen ${f.vs.length} times`, at: f.vs[2] })

  return out
}

const byOrder = (vs: Visit[]) => (a: Visit, b: Visit) => vs.indexOf(a) - vs.indexOf(b)

export const unlocked = (ms: Milestone[]) => ms.filter((m) => m.at)
