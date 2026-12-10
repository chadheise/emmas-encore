import { describe, expect, it } from 'vitest'
import { changedShared, mergeVisits, syncVisits } from './sync'
import { visit } from '../test/fixtures'

describe('mergeVisits', () => {
  it('keeps the newest version of each record, including deletes', () => {
    const a = visit({ id: 'x', rating: 5, updatedAt: '2026-01-01T00:00:00Z' })
    const b = { ...a, rating: 9, updatedAt: '2026-01-02T00:00:00Z' }
    const c = visit({ id: 'y', updatedAt: '2026-01-01T00:00:00Z' })
    const cDeleted = { ...c, deleted: true, updatedAt: '2026-01-03T00:00:00Z' }
    const merged = mergeVisits([a, cDeleted], [b, c])
    expect(merged.find((v) => v.id === 'x')!.rating).toBe(9)
    expect(merged.find((v) => v.id === 'y')!.deleted).toBe(true)
    expect(merged).toHaveLength(2)
  })
})

describe('syncVisits', () => {
  const cfg = { url: 'https://script.google.com/macros/s/x/exec', password: 'curtain call' }
  const reply = (body: unknown) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch

  it('posts the password and shows as plain text, and returns the sheet’s merged shows', async () => {
    let sent: RequestInit | undefined
    const a = visit({ id: 'a' })
    const f = (async (_url: string, init: RequestInit) => {
      sent = init
      return new Response(JSON.stringify({ ok: true, visits: [{ ...a, rating: 9 }], sheetUrl: 'https://docs.google.com/x' }))
    }) as unknown as typeof fetch
    const out = await syncVisits(cfg, [a], f)
    expect(out.visits[0].rating).toBe(9)
    expect(out.sheetUrl).toBe('https://docs.google.com/x')
    expect((sent!.headers as Record<string, string>)['Content-Type']).toMatch(/^text\/plain/)
    expect(JSON.parse(sent!.body as string)).toEqual({ password: 'curtain call', visits: [a] })
  })

  it('reports a wrong password with its own code', async () => {
    await expect(syncVisits(cfg, [], reply({ ok: false, code: 'bad-password', error: 'nope' }))).rejects.toMatchObject({ code: 'bad-password' })
  })

  it('explains a link that isn’t the web app (e.g. a Google sign-in page)', async () => {
    const html = (async () => new Response('<html>Sign in</html>')) as unknown as typeof fetch
    await expect(syncVisits(cfg, [], html)).rejects.toMatchObject({ code: 'bad-response' })
  })
})

describe('changedShared', () => {
  const base = { displayName: 'Emma', categories: ['Theatre'], goals: { '2026': 60, '2025': 40 } }
  it('lists the shared settings changed since the last sync, ignoring key order', () => {
    expect(changedShared(base, undefined)).toBeNull()
    expect(changedShared({ ...base, goals: { '2025': 40, '2026': 60 } }, base)).toEqual([])
    expect(changedShared({ ...base, goals: { '2026': 70, '2025': 40 } }, base)).toEqual(['goals'])
    expect(changedShared({ ...base, displayName: 'Em', categories: ['Theatre', 'Opera'] }, base)).toEqual(['displayName', 'categories'])
  })
})
