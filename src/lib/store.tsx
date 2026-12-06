import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Settings, Visit, VisitInput } from './types'
import { DEFAULT_CATEGORIES } from './categories'
import { normKey, uid } from './format'
import { canonicalise, canonicaliseAll } from './canonical'
import { sortByDateDesc } from './stats'
import { visitKey } from './importer'
import { loadSeed, refreshSeed, SEED_VERSION } from './seed'
import { isSeen } from './kinds'
import { buildCatalogue } from './catalogue'

const VISITS_KEY = 'satd:visits'
const SETTINGS_KEY = 'satd:settings'

/** Last-write-wins merge by updatedAt, used to keep two open tabs in step. */
export function mergeVisits(a: Visit[], b: Visit[]): Visit[] {
  const m = new Map<string, Visit>()
  for (const v of [...a, ...b]) {
    const cur = m.get(v.id)
    if (!cur || v.updatedAt > cur.updatedAt) m.set(v.id, v)
  }
  return [...m.values()]
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

const SETTINGS_VERSION = 4
const DEFAULT_SETTINGS: Settings = { version: SETTINGS_VERSION, theme: 'system', categories: DEFAULT_CATEGORIES, displayName: 'Emma' }

function migrate(visits: Visit[], settings: Settings): [Visit[], Settings] {
  const from = settings.version ?? 1
  if (from >= SETTINGS_VERSION) return [visits, settings]
  let vs = visits
  let st = settings
  const stamp = new Date().toISOString()
  // v2: musicals are now logged under Theatre.
  if (from < 2) {
    vs = vs.map((v) => (v.category === 'Musical' ? { ...v, category: 'Theatre', updatedAt: stamp } : v))
    st = { ...st, categories: st.categories.filter((c) => c !== 'Musical') }
  }
  // v3: every show has a year; exact date, venue and rating are optional.
  if (from < 3) vs = vs.map((v) => (typeof v.year === 'number' ? v : { ...v, year: Number((v.date ?? '').slice(0, 4)) || new Date().getFullYear() }))
  // v4: cloud sync removed; one spelling per show and venue.
  if (from < 4) {
    vs = canonicaliseAll(vs, stamp)
    const { supabaseUrl: _u, supabaseAnonKey: _k, syncEmail: _e, syncPaused: _p, ...rest } = st as Settings & Record<string, unknown>
    st = rest as Settings
    for (const k of ['satd:lastSync', 'satd:auth', 'satd:auth-code-verifier']) localStorage.removeItem(k)
  }
  return [vs, { ...st, version: SETTINGS_VERSION }]
}

// Read + migrate once per provider mount (StrictMode may call initialisers twice; the result is the same).
let boot: [Visit[], Settings] | null = null
function bootState(): [Visit[], Settings] {
  if (!boot) {
    const stored = load<Partial<Settings>>(SETTINGS_KEY, {})
    // Brand-new installs start on the current version; existing ones without a version are v1.
    const base: Settings = { ...DEFAULT_SETTINGS, version: localStorage.getItem(SETTINGS_KEY) ? 1 : SETTINGS_VERSION, ...stored }
    boot = migrate(load<Visit[]>(VISITS_KEY, []), base)
    queueMicrotask(() => (boot = null))
  }
  return boot
}
const initialVisits = () => bootState()[0]
const initialSettings = () => bootState()[1]

export type RenameKind = 'venue' | 'person' | 'category' | 'title' | 'format' | 'tag'

interface Store {
  /** Shows she has seen (non-deleted), newest first. Booked and wishlist entries are in `plans`. */
  visits: Visit[]
  /** Booked tickets and wishlist entries, soonest first. */
  plans: Visit[]
  settings: Settings
  addVisit: (v: VisitInput) => Visit
  updateVisit: (id: string, patch: Partial<VisitInput>) => void
  deleteVisit: (id: string) => void
  restoreVisit: (id: string) => void
  importVisits: (vs: VisitInput[]) => number
  rename: (kind: RenameKind, from: string, to: string) => number
  updateSettings: (patch: Partial<Settings>) => void
}

const Ctx = createContext<Store | null>(null)

const now = () => new Date().toISOString()

export function StoreProvider({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<Visit[]>(() => initialVisits())
  const [settings, setSettings] = useState<Settings>(() => initialSettings())

  useEffect(() => {
    localStorage.setItem(VISITS_KEY, JSON.stringify(all))
  }, [all])
  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  // First visit on a device: load Emma's history. Runs once; after that the diary is hers to edit or clear.
  useEffect(() => {
    // `seeded` was `true` before the history was versioned; that counts as version 1.
    const loaded = settings.seeded === true ? 1 : (settings.seeded || 0)
    if (loaded >= SEED_VERSION || import.meta.env.MODE === 'test') return
    let alive = true
    loadSeed()
      .then((seed) => {
        if (!alive) return
        setAll((cur) => {
          if (loaded) return canonicaliseAll(refreshSeed(cur, seed), new Date().toISOString())
          const ids = new Set(cur.map((v) => v.id))
          const keys = new Set(cur.filter((v) => !v.deleted).map(visitKey))
          return [...cur, ...seed.filter((s) => !ids.has(s.id) && !keys.has(visitKey(s)))]
        })
        setSettings((s) => ({ ...s, seeded: SEED_VERSION }))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [settings.seeded])

  // Keep tabs in sync with each other.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === VISITS_KEY && e.newValue) setAll((cur) => mergeVisits(cur, JSON.parse(e.newValue!)))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Theme
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1E1220' : '#E8457A')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [settings.theme])

  const addVisit = useCallback((input: VisitInput) => {
    const v: Visit = { ...canonicalise(input), id: uid(), createdAt: now(), updatedAt: now() }
    setAll((cur) => [...cur, v])
    return v
  }, [])

  const updateVisit = useCallback((id: string, patch: Partial<VisitInput>) => {
    setAll((cur) => cur.map((v) => (v.id === id ? { ...v, ...canonicalise(patch), updatedAt: now() } : v)))
  }, [])

  const deleteVisit = useCallback((id: string) => {
    setAll((cur) => cur.map((v) => (v.id === id ? { ...v, deleted: true, updatedAt: now() } : v)))
  }, [])

  const restoreVisit = useCallback((id: string) => {
    setAll((cur) => cur.map((v) => (v.id === id ? { ...v, deleted: false, updatedAt: now() } : v)))
  }, [])

  const allRef = useRef(all)
  allRef.current = all

  const importVisits = useCallback((inputs: VisitInput[]) => {
    const stamp = now()
    // Skip exact duplicates (same date, show and venue) so re-importing a file is harmless.
    const key = visitKey
    const seen = new Set(allRef.current.filter((v) => !v.deleted).map(key))
    const fresh = inputs.map(canonicalise).filter((i) => {
      if (seen.has(key(i))) return false
      seen.add(key(i))
      return true
    })
    const created = fresh.map((i) => ({ ...i, id: uid(), createdAt: stamp, updatedAt: stamp }))
    setAll((cur) => [...cur, ...created])
    return created.length
  }, [])

  const rename = useCallback((kind: RenameKind, from: string, to: string) => {
    const k = normKey(from)
    const target = to.trim()
    if (!target) return 0
    const stamp = now()
    const renamed = (v: Visit): Visit | null => {
      if (v.deleted) return null
      if (kind === 'venue' && normKey(v.venue) === k) return { ...v, venue: target }
      if (kind === 'title' && normKey(v.title) === k) return { ...v, title: target }
      if (kind === 'category' && v.category === from) return { ...v, category: target }
      if (kind === 'format' && v.format === from) return { ...v, format: target }
      if (kind === 'tag' && v.tags?.includes(from)) return { ...v, tags: [...new Set(v.tags.map((t) => (t === from ? target : t)))] }
      if (kind === 'person' && v.people.some((p) => normKey(p) === k))
        return { ...v, people: [...new Set(v.people.map((p) => (normKey(p) === k ? target : p)))] }
      return null
    }
    const n = allRef.current.filter((v) => renamed(v)).length
    setAll((cur) => cur.map((v) => {
      const r = renamed(v)
      return r ? { ...r, updatedAt: stamp } : v
    }))
    if (kind === 'category')
      setSettings((s) => ({ ...s, categories: [...new Set(s.categories.map((c) => (c === from ? target : c)))] }))
    return n
  }, [])

  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), [])

  const visits = useMemo(() => sortByDateDesc(all.filter((v) => !v.deleted && isSeen(v))), [all])
  const plans = useMemo(() => sortByDateDesc(all.filter((v) => !v.deleted && !isSeen(v))).reverse(), [all])

  const value = useMemo<Store>(
    () => ({ visits, plans, settings, addVisit, updateVisit, deleteVisit, restoreVisit, importVisits, rename, updateSettings }),
    [visits, plans, settings, addVisit, updateVisit, deleteVisit, restoreVisit, importVisits, rename, updateSettings],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}

/** Distinct values for autocomplete, most-used first. */
export function useSuggestions() {
  const { visits, plans, settings } = useStore()
  return useMemo(() => {
    const count = (vals: string[]) => {
      const m = new Map<string, { name: string; n: number }>()
      for (const raw of vals) {
        const name = raw.trim()
        if (!name) continue
        const k = normKey(name)
        const e = m.get(k)
        if (e) e.n++
        else m.set(k, { name, n: 1 })
      }
      return [...m.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).map((e) => e.name)
    }
    const categories = [...new Set([...settings.categories, ...visits.map((v) => v.category)])]
    return {
      titles: count([...visits, ...plans].map((v) => v.title)),
      venues: count([...visits, ...plans].map((v) => v.venue)),
      people: count(visits.flatMap((v) => v.people)),
      tags: count(visits.flatMap((v) => v.tags ?? [])),
      categories,
      catalogue: buildCatalogue([...plans, ...visits]),
    }
  }, [visits, plans, settings.categories])
}
