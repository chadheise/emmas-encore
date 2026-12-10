import { SHARED_KEYS, type SharedSettings, type Visit } from './types'

/** Sync with a Google Sheet through its Apps Script web app (apps-script/Code.gs). */
export interface SheetConfig {
  url: string
  password: string
}

/** The sync link: baked in at build time (VITE_SHEET_URL), or pasted into Settings on this device. */
export function sheetUrl(settings: { sheetUrl?: string }): string {
  return settings.sheetUrl?.trim() || import.meta.env.VITE_SHEET_URL?.trim() || ''
}

export function sheetConfig(settings: { sheetUrl?: string; sheetPassword?: string }): SheetConfig | null {
  const url = sheetUrl(settings)
  const password = settings.sheetPassword ?? ''
  return url && password ? { url, password } : null
}

export type SyncErrorCode = 'bad-password' | 'no-password' | 'network' | 'bad-response' | 'error'

export class SyncError extends Error {
  code: SyncErrorCode
  constructor(code: SyncErrorCode, message: string) {
    super(message)
    this.code = code
  }
}

/** Last-write-wins merge by updatedAt. Tombstones (deleted) are kept so deletes propagate. */
export function mergeVisits(a: Visit[], b: Visit[]): Visit[] {
  const m = new Map<string, Visit>()
  for (const v of [...a, ...b]) {
    const cur = m.get(v.id)
    if (!cur || v.updatedAt > cur.updatedAt) m.set(v.id, v)
  }
  return [...m.values()]
}

/** JSON with object keys sorted, so the same settings always compare equal. */
function stableJson(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(stableJson).join(',')}]`
  if (x && typeof x === 'object')
    return `{${Object.keys(x)
      .sort()
      .filter((k) => (x as Record<string, unknown>)[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${stableJson((x as Record<string, unknown>)[k])}`)
      .join(',')}}`
  return JSON.stringify(x)
}

/** The settings that live in the sheet's Settings tab. */
export function sharedOf(s: SharedSettings): SharedSettings {
  return { displayName: s.displayName ?? '', categories: s.categories, goals: s.goals ?? {} }
}

/** Which shared settings changed on this device since it last synced them; null if it never has. */
export function changedShared(current: SharedSettings, synced: SharedSettings | undefined): (typeof SHARED_KEYS)[number][] | null {
  if (!synced) return null
  const now = sharedOf(current)
  const was = sharedOf(synced)
  return SHARED_KEYS.filter((k) => stableJson(now[k]) !== stableJson(was[k]))
}

export interface SyncResult {
  visits: Visit[]
  /** The Settings tab merged with this device's settings (missing from older versions of the sheet's script). */
  settings?: SharedSettings
  /** Link to the Google Sheet itself, for an "Open in Google Sheets" button. */
  sheetUrl?: string
}

/**
 * Send every show to the sheet; it merges them with its own (including edits made in the sheet) and returns the result.
 * The body is sent as text/plain so the browser makes a "simple" request, which Apps Script accepts without CORS preflight.
 */
export async function syncVisits(
  cfg: SheetConfig,
  local: Visit[],
  fetchImpl: typeof fetch = fetch,
  settings?: { values: SharedSettings; changed: string[] | null },
): Promise<SyncResult> {
  let res: Response
  try {
    res = await fetchImpl(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ password: cfg.password, visits: local, settings }),
      redirect: 'follow',
    })
  } catch {
    throw new SyncError('network', 'Couldn’t reach the Google Sheet. Check your connection and try again.')
  }
  let data: { ok?: boolean; code?: SyncErrorCode; error?: string; visits?: Visit[]; settings?: SharedSettings; sheetUrl?: string }
  try {
    data = await res.json()
  } catch {
    throw new SyncError(
      'bad-response',
      'The sync link didn’t answer like Emma’s Encore expects. Check it’s the web app URL (ending in /exec) and that the deployment’s access is set to “Anyone”.',
    )
  }
  if (!data.ok) throw new SyncError(data.code ?? 'error', data.error ?? 'The sheet couldn’t sync.')
  if (!Array.isArray(data.visits)) throw new SyncError('bad-response', 'The sheet sent back something unexpected.')
  // Rows written by older versions may lack a year; derive it from the date.
  const visits = data.visits.map((v) => ({ ...v, year: v.year ?? (Number(v.date?.slice(0, 4)) || new Date().getFullYear()) }))
  const shared = data.settings && typeof data.settings === 'object' ? pickShared(data.settings) : undefined
  return { visits, settings: shared, sheetUrl: data.sheetUrl }
}

/** Only well-formed shared settings from the sheet. */
function pickShared(s: SharedSettings): SharedSettings {
  const out: SharedSettings = {}
  if (typeof s.displayName === 'string') out.displayName = s.displayName
  if (Array.isArray(s.categories) && s.categories.length) out.categories = s.categories.filter((c) => typeof c === 'string' && c.trim())
  if (s.goals && typeof s.goals === 'object')
    out.goals = Object.fromEntries(Object.entries(s.goals).filter(([y, n]) => /^\d{4}$/.test(y) && typeof n === 'number' && n > 0))
  return out
}
