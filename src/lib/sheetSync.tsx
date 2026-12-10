/** Google Sheet sync: when to sync, and its status. Kept in its own context so a status change redraws only what shows it. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import type { Settings, Visit } from './types'
import { changedShared, mergeVisits, sharedOf, sheetConfig, sheetUrl, SyncError, syncVisits, type SheetConfig } from './sync'
import { KEYS } from './storage'

/** off: no sheet set up. locked: the sheet is set up but this device has no (or a wrong) password. */
export type SyncStatus = 'off' | 'locked' | 'idle' | 'syncing' | 'error' | 'offline'

export interface SheetSync {
  status: SyncStatus
  /** A sync link is known (built in or saved on this device). */
  hasUrl: boolean
  /** The sync link is built into the app, so the whole app stays locked until the password is entered. */
  builtIn: boolean
  lastSync: string | null
  error: string | null
  sheetLink: string | null
  /** Check the password (and link) against the sheet, merge, and remember them on this device. Throws if they don't work. */
  connect: (password: string, url?: string) => Promise<void>
  /** Forget the password (and pasted link) on this device. The diary stays on the device. */
  disconnect: () => void
  syncNow: () => Promise<void>
}

/** How often to sync while the app is open and in view, so edits made in the sheet show up. */
export const SYNC_EVERY_MS = 5 * 60_000
/** How long to wait after an edit before pushing it, so a burst of edits goes in one sync. */
export const PUSH_DELAY_MS = 1500

export function useSheetSync(
  all: Visit[],
  setAll: Dispatch<SetStateAction<Visit[]>>,
  settings: Settings,
  updateSettings: (patch: Partial<Settings>) => void,
): SheetSync {
  // Memoised so the callbacks and effects below change only when the link or password does.
  const cfg = useMemo(() => sheetConfig(settings), [settings.sheetUrl, settings.sheetPassword]) // eslint-disable-line react-hooks/exhaustive-deps
  const url = cfg?.url ?? sheetUrl(settings)
  const [error, setError] = useState<string | null>(null)
  const [rejected, setRejected] = useState(false)
  const [busy, setBusy] = useState<'syncing' | 'offline' | 'error' | null>(null)
  const [lastSync, setLastSync] = useState<string | null>(() => localStorage.getItem(KEYS.lastSync))
  const allRef = useRef(all)
  const running = useRef(false)
  const lastPushedRef = useRef<Visit[] | null>(null)
  const settingsRef = useRef(settings)
  // Syncs are async: they read the latest diary and settings through these refs.
  useLayoutEffect(() => {
    allRef.current = all
    settingsRef.current = settings
  })

  const run = useCallback(
    async (c: SheetConfig) => {
      const s = settingsRef.current
      const result = await syncVisits(c, allRef.current, fetch, { values: sharedOf(s), changed: changedShared(s, s.syncedShared) })
      setAll((cur) => {
        const next = mergeVisits(cur, result.visits)
        lastPushedRef.current = next
        return next
      })
      if (result.settings) {
        // Keep anything changed on this device while the sync was on its way; it goes in the next one.
        const latest = settingsRef.current
        const keep = changedShared(latest, sharedOf(s)) ?? []
        const merged: Record<string, unknown> = { ...result.settings }
        for (const k of keep) merged[k] = latest[k]
        updateSettings({ ...merged, syncedShared: result.settings })
      }
      if (result.sheetUrl && result.sheetUrl !== settingsRef.current.sheetLink) updateSettings({ sheetLink: result.sheetUrl })
      const t = new Date().toISOString()
      localStorage.setItem(KEYS.lastSync, t)
      setLastSync(t)
      setError(null)
      setRejected(false)
    },
    [setAll, updateSettings],
  )

  const syncNow = useCallback(async () => {
    if (!cfg || rejected || running.current) return
    if (!navigator.onLine) return setBusy('offline')
    running.current = true
    setBusy('syncing')
    try {
      await run(cfg)
      setBusy(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      if (e instanceof SyncError && e.code === 'bad-password') setRejected(true)
      setBusy('error')
    } finally {
      running.current = false
    }
  }, [cfg, rejected, run])

  const connect = useCallback(
    async (password: string, newUrl?: string) => {
      const c = { url: newUrl?.trim() || url, password: password.trim() }
      if (!c.url) throw new Error('Paste the sync link first.')
      running.current = true
      setBusy('syncing')
      try {
        await run(c)
        updateSettings({ sheetPassword: c.password, ...(newUrl?.trim() ? { sheetUrl: newUrl.trim() } : {}) })
        setBusy(null)
      } catch (e) {
        setBusy(null)
        throw e
      } finally {
        running.current = false
      }
    },
    [url, run, updateSettings],
  )

  const disconnect = useCallback(() => {
    updateSettings({ sheetPassword: '', sheetUrl: '', sheetLink: '' })
    setRejected(false)
    setError(null)
    setBusy(null)
  }, [updateSettings])

  // Sync on start, when back online, when the app comes back into view, and every few minutes while it's open,
  // so edits made in the sheet show up.
  useEffect(() => {
    if (!cfg || rejected) return
    // Starting a sync (which shows "Syncing…") is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    syncNow()
    const onOnline = () => syncNow()
    const onVisible = () => document.visibilityState === 'visible' && syncNow()
    const offline = () => setBusy('offline')
    const timer = setInterval(() => document.visibilityState === 'visible' && syncNow(), SYNC_EVERY_MS)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', offline)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', offline)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [cfg, rejected, syncNow])

  // Debounced push after local edits, to shows or to the settings kept in the sheet (name, categories, goals).
  const sharedChanged = !!changedShared(settings, settings.syncedShared)?.length
  useEffect(() => {
    if (!cfg || rejected || (all === lastPushedRef.current && !sharedChanged)) return
    const t = setTimeout(syncNow, PUSH_DELAY_MS)
    return () => clearTimeout(t)
  }, [all, sharedChanged, settings.displayName, settings.categories, settings.goals, cfg, rejected, syncNow])

  const status: SyncStatus = !url ? 'off' : !cfg || rejected ? 'locked' : (busy ?? 'idle')
  const builtIn = !!import.meta.env.VITE_SHEET_URL?.trim()

  return useMemo(
    () => ({ status, hasUrl: !!url, builtIn, lastSync, error, sheetLink: settings.sheetLink || null, connect, disconnect, syncNow }),
    [status, url, builtIn, lastSync, error, settings.sheetLink, connect, disconnect, syncNow],
  )
}

const SyncCtx = createContext<SheetSync | null>(null)

export function SyncProvider({ value, children }: { value: SheetSync; children: ReactNode }) {
  return <SyncCtx.Provider value={value}>{children}</SyncCtx.Provider>
}

/** The Google Sheet sync status and actions. */
export function useSync(): SheetSync {
  const s = useContext(SyncCtx)
  if (!s) throw new Error('useSync must be used inside StoreProvider')
  return s
}
