import { useSyncExternalStore } from 'react'
import { Download, Smartphone } from 'lucide-react'
import { Card, CardTitle } from '../../components/ui'
import { canInstall, install, isInstalled, subscribeInstall } from '../../lib/install'

export function InstallCard() {
  const ready = useSyncExternalStore(subscribeInstall, canInstall, () => false)
  if (isInstalled()) return null
  return (
    <Card>
      <CardTitle icon={Smartphone}>Put it on your home screen</CardTitle>
      {ready && (
        <button className="btn-primary mb-3 h-12 w-full" onClick={() => install()}>
          <Download className="h-5 w-5" /> Install the app
        </button>
      )}
      <ul className="space-y-2 text-sm text-muted">
        <li>
          <b className="text-ink">Android (Chrome):</b> {ready ? 'tap the button above, or' : 'tap'} ⋮, then “Add to home screen” or “Install app”.
        </li>
        <li>
          <b className="text-ink">iPhone (Safari):</b> tap Share, then “Add to Home Screen”.
        </li>
      </ul>
      <p className="mt-2 text-sm text-muted">
        It opens full-screen like an app and works with no signal, handy for theatre basements. Changes made offline sync when you’re back online.
      </p>
    </Card>
  )
}
