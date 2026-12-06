import type { Visit } from './types'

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

export interface SyncResult {
  visits: Visit[]
  /** Link to the Google Sheet itself, for an "Open in Google Sheets" button. */
  sheetUrl?: string
}

/**
 * Send every show to the sheet; it merges them with its own (including edits made in the sheet) and returns the result.
 * The body is sent as text/plain so the browser makes a "simple" request, which Apps Script accepts without CORS preflight.
 */
export async function syncVisits(cfg: SheetConfig, local: Visit[], fetchImpl: typeof fetch = fetch): Promise<SyncResult> {
  let res: Response
  try {
    res = await fetchImpl(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ password: cfg.password, visits: local }),
      redirect: 'follow',
    })
  } catch {
    throw new SyncError('network', 'Couldn’t reach the Google Sheet. Check your connection and try again.')
  }
  let data: { ok?: boolean; code?: SyncErrorCode; error?: string; visits?: Visit[]; sheetUrl?: string }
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
  return { visits, sheetUrl: data.sheetUrl }
}
