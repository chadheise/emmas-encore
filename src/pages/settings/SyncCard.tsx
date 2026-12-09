import { useState } from 'react'
import { Cloud, RefreshCw, LogOut, Sheet } from 'lucide-react'
import { useSync } from '../../lib/store'
import { Card, CardTitle } from '../../components/ui'

export function SyncCard() {
  const sync = useSync()
  const [url, setUrl] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const connected = sync.status !== 'off' && sync.status !== 'locked'
  const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <Card>
      <div id="sync" className="scroll-mt-24" />
      <CardTitle icon={Cloud}>Google Sheet sync</CardTitle>
      {connected ? (
        <div className="space-y-3">
          <p className="text-sm">
            Your diary is kept in a Google Sheet, so it’s backed up and the same on every device. You can edit shows here or in the sheet.{' '}
            <span className="text-muted">
              {sync.status === 'syncing'
                ? 'Syncing…'
                : sync.status === 'offline'
                  ? 'Offline: changes will sync when you’re back online.'
                  : sync.lastSync
                    ? `Last synced ${when(sync.lastSync)}.`
                    : ''}
            </span>
          </p>
          {sync.error && sync.status === 'error' && (
            <p className="rounded-xl bg-pink-50 p-3 text-sm text-pink-800 dark:bg-pink-900/40 dark:text-pink-100">Sync problem: {sync.error}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => sync.syncNow()}>
              <RefreshCw className={`h-4 w-4 ${sync.status === 'syncing' ? 'animate-spin' : ''}`} /> Sync now
            </button>
            {sync.sheetLink && (
              <a className="btn-ghost" href={sync.sheetLink} target="_blank" rel="noreferrer">
                <Sheet className="h-4 w-4" /> Open the Google Sheet
              </a>
            )}
            <button className="btn-ghost" onClick={() => sync.disconnect()}>
              <LogOut className="h-4 w-4" /> {sync.builtIn ? 'Lock this device' : 'Disconnect'}
            </button>
          </div>
          <p className="text-xs text-muted">
            {sync.builtIn
              ? 'Locking forgets the password here; your diary stays in the sheet.'
              : 'Disconnecting forgets the link and password here; your diary stays on this device and in the sheet.'}
          </p>
        </div>
      ) : (
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            setError(null)
            try {
              await sync.connect(password, url.trim() || undefined)
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Couldn’t connect')
            } finally {
              setBusy(false)
            }
          }}
        >
          <p className="text-sm text-muted">
            {sync.hasUrl
              ? 'Enter the password to sync this device with the Google Sheet.'
              : 'Your diary is saved on this device. Connect a Google Sheet to back it up, use it on your phone and laptop, and edit it as a spreadsheet. The README explains the 10-minute setup.'}
          </p>
          {!sync.hasUrl && (
            <input
              className="input"
              placeholder="Sync link (https://script.google.com/…/exec)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          )}
          <input
            type="password"
            className="input"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p role="alert" className="rounded-xl bg-pink-50 p-3 text-sm text-pink-800 dark:bg-pink-900/40 dark:text-pink-100">
              {error}
            </p>
          )}
          <button className="btn-primary" disabled={busy || !password.trim() || (!sync.hasUrl && !url.trim())}>
            {busy ? 'Connecting…' : 'Connect'}
          </button>
        </form>
      )}
    </Card>
  )
}
