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
  return { sync: useSheetSync(all, setAll, settings, update), all, setAll, settings }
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
})
