/** Browser storage keys. All start with "encore:". */
export const KEYS = {
  visits: 'encore:visits',
  settings: 'encore:settings',
  lastSync: 'encore:lastSync',
  recapPrefs: 'encore:recapPrefs',
  mapStyle: 'encore:mapStyle',
  tonightShown: 'encore:tonightShown', // sessionStorage
} as const

/** The keys used to start with "satd:", from the app's old name. Keys left from the removed Supabase sync are dropped. */
const LEGACY_PREFIX = 'satd:'
const DROPPED = ['satd:auth', 'satd:auth-code-verifier']

/** Moves data saved under the old key names to the new ones. Runs once per device; safe to call again. */
export function renameLegacyKeys(store: Storage = localStorage) {
  try {
    for (const k of DROPPED) store.removeItem(k)
    for (const name of ['visits', 'settings', 'lastSync', 'recapPrefs'] as const) {
      const old = LEGACY_PREFIX + name
      const value = store.getItem(old)
      if (value === null) continue
      if (store.getItem(KEYS[name]) === null) store.setItem(KEYS[name], value)
      store.removeItem(old)
    }
  } catch {
    // Storage blocked or full: leave everything where it is.
  }
}

renameLegacyKeys()
