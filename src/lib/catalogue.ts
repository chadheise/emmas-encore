import type { Visit, VisitInput } from './types'
import { normKey } from './format'
import builtIn from '../../data/show-catalogue.json'

/** What can be filled in from a title alone. */
export interface ShowInfo {
  title: string
  category?: string
  format?: string
  venue?: string
  runtime?: number | null
  origin?: string[]
  performer?: string
  tour?: string
}

const FIELDS = ['category', 'format', 'venue', 'runtime', 'origin', 'performer', 'tour'] as const

const blank = (x: unknown) => x == null || x === '' || (Array.isArray(x) && x.length === 0)

/**
 * Title → details, from her own diary first (most recent visit wins, earlier visits fill gaps)
 * and the built-in list of London long-runners after that.
 */
export function buildCatalogue(visits: Visit[]): Map<string, ShowInfo> {
  const m = new Map<string, ShowInfo>()
  const add = (src: ShowInfo) => {
    const k = normKey(src.title)
    if (!k) return
    const cur = m.get(k) ?? { title: src.title }
    for (const f of FIELDS) if (blank(cur[f]) && !blank(src[f])) (cur as unknown as Record<string, unknown>)[f] = src[f]
    m.set(k, cur)
  }
  // `visits` is newest first, so the latest visit's details are taken before older ones.
  for (const v of visits) add({ ...v, venue: v.venue || undefined })
  for (const s of builtIn.shows as ShowInfo[]) add(s)
  return m
}

export function lookupShow(cat: Map<string, ShowInfo>, title: string): ShowInfo | undefined {
  return cat.get(normKey(title))
}

/** The fields a visit is missing that the catalogue knows. Never overwrites anything she entered. */
export function missingDetails(v: Partial<VisitInput>, info: ShowInfo | undefined): Partial<VisitInput> {
  if (!info) return {}
  const patch: Record<string, unknown> = {}
  for (const f of FIELDS) {
    if (f === 'category') continue
    if (blank(v[f]) && !blank(info[f])) patch[f] = info[f]
  }
  return patch as Partial<VisitInput>
}

/** Fill gaps across the whole diary. Returns id → patch for the visits that gain something. */
export function fillAllMissing(visits: Visit[]): Map<string, Partial<VisitInput>> {
  const cat = buildCatalogue(visits)
  const out = new Map<string, Partial<VisitInput>>()
  for (const v of visits) {
    const info = lookupShow(cat, v.title)
    // Only borrow from a matching category, so a comedian and a play with the same name don't mix.
    if (!info || (info.category && info.category !== v.category)) continue
    const p = missingDetails(v, info)
    if (Object.keys(p).length) out.set(v.id, p)
  }
  return out
}
