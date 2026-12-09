/**
 * Installing the app on Android. Chrome fires `beforeinstallprompt` once, early, when the app can be
 * installed; we keep it so the Install button in Settings can show Chrome's own prompt later. Safari
 * on iPhone has no such event, so there it's Share → Add to Home Screen.
 */
interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let prompt: InstallPrompt | null = null
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    prompt = e as InstallPrompt
    changed()
  })
  window.addEventListener('appinstalled', () => {
    prompt = null
    changed()
  })
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** True when Chrome has said the app can be installed. */
export const canInstall = () => prompt !== null

/** Already opened from the home screen. */
export const isInstalled = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true))

/** Shows Chrome's install prompt. Resolves true if she installed it. */
export async function install(): Promise<boolean> {
  if (!prompt) return false
  const p = prompt
  prompt = null
  changed()
  await p.prompt()
  return (await p.userChoice).outcome === 'accepted'
}
