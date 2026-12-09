import { useState } from 'react'
import { Lock } from 'lucide-react'
import { LogoMark, Wordmark } from './Logo'
import { useSync } from '../lib/store'

/** Shown instead of the app when the diary's Google Sheet is built in and this device hasn't got the password yet. */
export function LockScreen() {
  const sync = useSync()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const changed = !!sync.error && !error

  return (
    <div className="curtain-in flex min-h-dvh items-center justify-center px-5">
      <form
        className="w-full max-w-sm space-y-5 text-center"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError(null)
          try {
            await sync.connect(password)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Couldn’t unlock')
          } finally {
            setBusy(false)
          }
        }}
      >
        <div className="flex flex-col items-center gap-3">
          <LogoMark className="h-16 w-16" />
          <Wordmark />
        </div>
        <p className="text-sm text-muted">
          {changed
            ? 'The password has changed. Enter the new one to keep syncing.'
            : 'This diary is private. Enter the password to open it on this device.'}
        </p>
        <label className="block text-left">
          <span className="sr-only">Password</span>
          <input
            type="password"
            className="input"
            placeholder="Password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-pink-50 p-3 text-sm text-pink-800 dark:bg-pink-900/40 dark:text-pink-100">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" disabled={busy || !password.trim()}>
          <Lock className="h-4 w-4" /> {busy ? 'Opening…' : 'Unlock'}
        </button>
        <p className="text-xs text-muted">You’ll only need this once on each device.</p>
      </form>
    </div>
  )
}
