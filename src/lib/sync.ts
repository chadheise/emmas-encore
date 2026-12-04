import type { SupabaseClient } from '@supabase/supabase-js'
import type { Visit } from './types'

export interface CloudConfig {
  url: string
  anonKey: string
}

export function cloudConfig(settings: { supabaseUrl?: string; supabaseAnonKey?: string }): CloudConfig | null {
  const url = settings.supabaseUrl?.trim() || import.meta.env.VITE_SUPABASE_URL
  const anonKey = settings.supabaseAnonKey?.trim() || import.meta.env.VITE_SUPABASE_ANON_KEY
  return url && anonKey ? { url, anonKey } : null
}

const clients = new Map<string, SupabaseClient>()
/** Supabase is loaded lazily so the app stays light when sync isn't used. */
export async function getClient(cfg: CloudConfig): Promise<SupabaseClient> {
  const k = cfg.url + '|' + cfg.anonKey
  let c = clients.get(k)
  if (!c) {
    const { createClient } = await import('@supabase/supabase-js')
    c = createClient(cfg.url, cfg.anonKey, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'satd:auth' },
    })
    clients.set(k, c)
  }
  return c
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

interface Row {
  id: string
  data: Visit
  updated_at: string
  deleted: boolean
}

/** Pull everything, merge, push whatever the server is missing or has older. Returns the merged set. */
export async function syncVisits(client: SupabaseClient, local: Visit[]): Promise<Visit[]> {
  const remote: Row[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client.from('visits').select('id,data,updated_at,deleted').range(from, from + PAGE - 1)
    if (error) throw error
    remote.push(...(data as Row[]))
    if (!data || data.length < PAGE) break
  }
  // Rows written by older versions may lack a year; derive it from the date.
  const remoteVisits = remote.map((r) => ({ ...r.data, year: r.data.year ?? Number(r.data.date?.slice(0, 4)), id: r.id, deleted: r.deleted }))
  const merged = mergeVisits(local, remoteVisits)
  const remoteStamp = new Map(remoteVisits.map((v) => [v.id, v.updatedAt]))
  const toPush = merged.filter((v) => {
    const r = remoteStamp.get(v.id)
    return !r || r < v.updatedAt
  })
  for (let i = 0; i < toPush.length; i += 500) {
    const chunk = toPush.slice(i, i + 500).map((v) => ({ id: v.id, data: v, updated_at: v.updatedAt, deleted: !!v.deleted }))
    const { error } = await client.from('visits').upsert(chunk)
    if (error) throw error
  }
  return merged
}
