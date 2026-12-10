import { act, renderHook } from '@testing-library/react'
import { useCallback, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PUSH_DELAY_MS, SYNC_EVERY_MS, useSheetSync } from './sheetSync'
import type { Settings, Visit } from './types'
import { visit } from '../test/fixtures'

const URL_ = 'https://script.google.com/macros/s/test/exec'

/** The hook with real diary and settings state around it, as the store gives it. */
function useHarness(start: Partial<Settings>, visits: Visit[] = []) {
  const [all, setAll] = useState(visits)
  const [settings, setSettings] = useState({ sheetUrl: URL_, ...start } as Settings)
  const update = useCallback((p: Partial<Settings>) => setSettings((s) => ({ ...s, ...p })), [])
  return { sync: useSheetSync(all, setAll, settings, update), all, setAll, settings, update }
}

/** A pretend sheet: answers like Code.gs, keeping what it's sent. */
function sheet(password = 'right') {
  let stored: Visit[] = []
  return vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as { password: string; visits: Visit[] }
    if (body.password !== password) return Response.json({ ok: false, code: 'bad-password', error: 'Wrong password' })
    stored = [...new Map([...stored, ...body.visits].map((v) => [v.id, v])).values()]
    return Response.json({ ok: true, visits: stored, sheetUrl: 'https://docs.google.com/spreadsheets/d/x' })
  })
}

/** Lets timers and the promises they start run. */
const tick = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))

describe('useSheetSync', () => {
  let fetchMock: ReturnType<typeof sheet>
  beforeEach(() => {
    vi.useFakeTimers()
    fetchMock = sheet()
    vi.stubGlobal('fetch', fetchMock)
    localStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('is off without a link, and locked with a link but no password', () => {
    expect(renderHook(() => useHarness({ sheetUrl: '' })).result.current.sync.status).toBe('off')
    const locked = renderHook(() => useHarness({}))
    expect(locked.result.current.sync.status).toBe('locked')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('syncs when it starts, and remembers the sheet’s link', async () => {
    const { result } = renderHook(() => useHarness({ sheetPassword: 'right' }, [visit({ id: 'a' })]))
    await tick()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.current.sync.status).toBe('idle')
    expect(result.current.sync.lastSync).not.toBeNull()
    expect(result.current.settings.sheetLink).toBe('https://docs.google.com/spreadsheets/d/x')
  })

  it('pushes an edit once, a moment after it’s made', async () => {
    const { result } = renderHook(() => useHarness({ sheetPassword: 'right' }))
    await tick()
    fetchMock.mockClear()
    act(() => result.current.setAll((cur) => [...cur, visit({ id: 'new' })]))
    act(() => result.current.setAll((cur) => [...cur, visit({ id: 'newer' })]))
    await tick(PUSH_DELAY_MS - 100)
    expect(fetchMock).not.toHaveBeenCalled()
    await tick(200)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const sent = JSON.parse(String(fetchMock.mock.calls[0][1].body)).visits as Visit[]
    expect(sent.map((v) => v.id)).toEqual(['new', 'newer'])
    // The merged diary that came back isn't pushed again.
    await tick(PUSH_DELAY_MS * 2)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('syncs every few minutes, and when the app comes back into view', async () => {
    renderHook(() => useHarness({ sheetPassword: 'right' }))
    await tick()
    fetchMock.mockClear()
    await tick(SYNC_EVERY_MS)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await tick()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('locks on a wrong password and stops trying', async () => {
    vi.stubGlobal('fetch', (fetchMock = sheet('new password')))
    const { result } = renderHook(() => useHarness({ sheetPassword: 'old password' }))
    await tick()
    expect(result.current.sync.status).toBe('locked')
    expect(result.current.sync.error).toBe('Wrong password')
    await tick(SYNC_EVERY_MS * 3)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // The new password unlocks it and is remembered.
    await act(() => result.current.sync.connect('new password'))
    expect(result.current.sync.status).not.toBe('locked')
    expect(result.current.settings.sheetPassword).toBe('new password')
  })

  it('waits while offline, then syncs when the connection is back', async () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const { result } = renderHook(() => useHarness({ sheetPassword: 'right' }))
    await tick()
    expect(result.current.sync.status).toBe('offline')
    expect(fetchMock).not.toHaveBeenCalled()

    onLine.mockReturnValue(true)
    await act(async () => {
      window.dispatchEvent(new Event('online'))
    })
    await tick()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.current.sync.status).toBe('idle')
    onLine.mockRestore()
  })

  it('reports a network failure without locking', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const { result } = renderHook(() => useHarness({ sheetPassword: 'right' }))
    await tick()
    expect(result.current.sync.status).toBe('error')
    expect(result.current.sync.error).toMatch(/Couldn’t reach the Google Sheet/)
  })

  it('shares her name, categories and goals through the sheet’s Settings tab', async () => {
    // A pretend sheet with a Settings tab: the app's changes win, the sheet's values fill in the rest.
    let tab: Record<string, unknown> = { displayName: 'Emma B', categories: ['Theatre', 'Opera'], goals: { '2026': 70 } }
    const bodies: { settings: { values: Record<string, unknown>; changed: string[] | null } }[] = []
    const withTab = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      bodies.push(body)
      const { values, changed } = body.settings
      tab = Object.fromEntries(Object.keys(values).map((k) => [k, changed?.includes(k) ? values[k] : (tab[k] ?? values[k])]))
      return Response.json({ ok: true, visits: body.visits, settings: tab })
    })
    vi.stubGlobal('fetch', withTab)
    const { result } = renderHook(() => useHarness({ sheetPassword: 'right', displayName: 'Emma', categories: ['Theatre'], goals: {} }))
    await tick()
    // First sync from this device: the sheet's values win.
    expect(bodies[0].settings.changed).toBeNull()
    expect(result.current.settings).toMatchObject({ displayName: 'Emma B', categories: ['Theatre', 'Opera'], goals: { '2026': 70 } })

    // A goal set in the app is pushed by itself, and only the goal counts as changed.
    act(() => result.current.update({ goals: { '2026': 80 } }))
    await tick(PUSH_DELAY_MS + 100)
    expect(withTab).toHaveBeenCalledTimes(2)
    expect(bodies[1].settings.changed).toEqual(['goals'])
    expect(tab.goals).toEqual({ '2026': 80 })
    expect(result.current.settings.displayName).toBe('Emma B')
    // Nothing left to push.
    await tick(PUSH_DELAY_MS * 2)
    expect(withTab).toHaveBeenCalledTimes(2)
  })
})
