/** The diary and settings as saved in this browser, and the one-off migrations that bring old saves up to date. */
import type { Settings, Visit } from './types'
import { DEFAULT_CATEGORIES } from './categories'
import { canonicaliseAll } from './canonical'
import { KEYS } from './storage'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const SETTINGS_VERSION = 5
const DEFAULT_SETTINGS: Settings = { version: SETTINGS_VERSION, theme: 'system', categories: DEFAULT_CATEGORIES, displayName: 'Emma' }

export function migrate(visits: Visit[], settings: Settings): [Visit[], Settings] {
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
  // v4: Supabase sync removed; one spelling per show and venue.
  if (from < 4) {
    vs = canonicaliseAll(vs, stamp)
    const { supabaseUrl: _u, supabaseAnonKey: _k, syncEmail: _e, syncPaused: _p, ...rest } = st as Settings & Record<string, unknown>
    st = rest as Settings
    localStorage.removeItem(KEYS.lastSync)
  }
  // v5: her history is no longer loaded from a file (the Google Sheet holds it), so the marker for it goes.
  if (from < 5) {
    const { seeded: _s, ...rest } = st as Settings & { seeded?: unknown }
    st = rest
  }
  return [vs, { ...st, version: SETTINGS_VERSION }]
}

// Read + migrate once per provider mount (StrictMode may call initialisers twice; the result is the same).
let boot: [Visit[], Settings] | null = null
function bootState(): [Visit[], Settings] {
  if (!boot) {
    const stored = load<Partial<Settings>>(KEYS.settings, {})
    // Brand-new installs start on the current version; existing ones without a version are v1.
    const base: Settings = { ...DEFAULT_SETTINGS, version: localStorage.getItem(KEYS.settings) ? 1 : SETTINGS_VERSION, ...stored }
    boot = migrate(load<Visit[]>(KEYS.visits, []), base)
    queueMicrotask(() => (boot = null))
  }
  return boot
}
/** The saved diary, migrated. */
export const initialVisits = () => bootState()[0]
/** The saved settings, migrated. */
export const initialSettings = () => bootState()[1]

export function saveVisits(all: Visit[]) {
  localStorage.setItem(KEYS.visits, JSON.stringify(all))
}
export function saveSettings(settings: Settings) {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings))
}
