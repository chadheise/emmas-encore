import { useEffect, useMemo, useRef } from 'react'
import { NavLink, Outlet, useLocation, Link, useNavigate } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { BookOpenText, BarChart3, Settings as Cog, Plus, CalendarClock, Cloud, CloudOff, RefreshCw, AlertCircle, Lock } from 'lucide-react'
import { LogoMark, Wordmark } from './Logo'
import { useStore, useSync } from '../lib/store'
import { useToast } from './Toast'
import { milestones } from '../lib/milestones'
import { dueToRate } from '../lib/plans'
import { LockScreen } from './LockScreen'
import { KEYS } from '../lib/storage'

const NAV = [
  { to: '/', label: 'Diary', icon: BookOpenText, end: true },
  { to: '/plans', label: 'Plans', icon: CalendarClock },
  { to: '/stats', label: 'Stats', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Cog },
]

function SyncBadge() {
  const sync = useSync()
  if (sync.status === 'off') return null
  const map = {
    locked: { icon: Lock, text: 'Needs password', cls: 'text-pink-700 dark:text-pink-300' },
    idle: { icon: Cloud, text: 'Synced', cls: 'text-emerald-600 dark:text-emerald-400' },
    syncing: { icon: RefreshCw, text: 'Syncing…', cls: 'text-pink-600 dark:text-pink-300 [&_svg]:animate-spin' },
    error: { icon: AlertCircle, text: 'Sync issue', cls: 'text-pink-700 dark:text-pink-300' },
    offline: { icon: CloudOff, text: 'Offline', cls: 'text-muted' },
  } as const
  const s = map[sync.status]
  const Icon = s.icon
  return (
    <Link
      to="/settings#sync"
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}
      title={sync.error ?? s.text}
    >
      <Icon className="h-4 w-4" aria-hidden />
      <span>{s.text}</span>
    </Link>
  )
}

/** Celebrates milestones as they're unlocked. The first run on a device just records what's already done. */
function MilestoneWatcher() {
  const { visits, settings, updateSettings } = useStore()
  const toast = useToast()
  const ids = useMemo(() => milestones(visits).filter((m) => m.at), [visits])
  useEffect(() => {
    const known = settings.seenMilestones
    const now = ids.map((m) => m.id)
    if (!known) {
      if (visits.length) updateSettings({ seenMilestones: now })
      return
    }
    const fresh = ids.filter((m) => !known.includes(m.id))
    if (!fresh.length) return
    updateSettings({ seenMilestones: [...new Set([...known, ...now])] })
    const m = fresh[0]
    toast({
      message: `${m.emoji} Milestone unlocked: ${m.title}!${fresh.length > 1 ? ` (+${fresh.length - 1} more)` : ''}`,
      action: { label: 'See all', onClick: () => (location.hash = '#/stats?tab=milestones') },
      duration: 8000,
    })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.8 },
        colors: ['#E8457A', '#D4A73C', '#F3D98F', '#ffffff'],
        disableForReducedMotion: true,
      })
  }, [ids, settings.seenMilestones, visits.length, updateSettings, toast])
  return null
}

const TONIGHT_KEY = KEYS.tonightShown

/** "Tonight" mode: opening the app after curtain down goes straight to rating the show (once per show). */
function TonightRedirect() {
  const { plans } = useStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // Only when the app is opened, not whenever the plans change later (a sync could otherwise jump her to a rating screen).
  const checked = useRef(false)
  useEffect(() => {
    if (checked.current) return
    checked.current = true
    if (pathname !== '/') return
    const due = dueToRate(plans).at(-1)
    if (!due) return
    const shown = sessionStorage.getItem(TONIGHT_KEY)?.split(',') ?? []
    if (shown.includes(due.id)) return
    sessionStorage.setItem(TONIGHT_KEY, [...shown, due.id].join(','))
    navigate(`/rate/${due.id}`)
  }, [pathname, plans, navigate])
  return null
}

export function Layout() {
  const sync = useSync()
  if (sync.builtIn && sync.status === 'locked') return <LockScreen />
  return <Unlocked />
}

function Unlocked() {
  const { pathname } = useLocation()
  const onForm = pathname.startsWith('/add') || pathname.startsWith('/visit/') || pathname.startsWith('/rate/')
  return (
    <div className="min-h-dvh md:flex">
      <MilestoneWatcher />
      <TonightRedirect />
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-2 border-r border-line/70 bg-surface/60 p-5 backdrop-blur md:flex">
        <Link to="/" className="mb-6 flex items-center gap-3">
          <LogoMark className="h-11 w-11" />
          <Wordmark />
        </Link>
        <Link to="/add" className="btn-primary mb-4">
          <Plus className="h-5 w-5" /> Log a show
        </Link>
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-4 py-3 font-semibold transition-colors ${isActive ? 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-100' : 'text-muted hover:bg-pink-50 hover:text-ink dark:hover:bg-plum-700'}`
            }
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
          </NavLink>
        ))}
        <div className="mt-auto">
          <SyncBadge />
          <p className="mt-2 px-2.5 text-xs text-muted">Made with 💗 for Emma</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <header className="pt-safe sticky top-0 z-20 border-b border-line/60 bg-bg/80 backdrop-blur-lg md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link to="/" className="flex items-center gap-2.5">
              <LogoMark className="h-8 w-8" />
              <Wordmark />
            </Link>
            <SyncBadge />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 pt-5 pb-32 sm:px-6 md:pt-10 md:pb-16">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      {!onForm && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/60 bg-surface/90 backdrop-blur-lg md:hidden" aria-label="Main">
          <div className="relative mx-auto grid h-16 max-w-md grid-cols-5 items-center">
            {[NAV[0], NAV[1], null, NAV[2], NAV[3]].map((item, i) =>
              item ? (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? 'text-pink-600 dark:text-pink-300' : 'text-muted'}`
                  }
                >
                  <item.icon className="h-6 w-6" aria-hidden />
                  {item.label}
                </NavLink>
              ) : (
                <div key={i} className="flex justify-center">
                  <Link
                    to="/add"
                    aria-label="Log a show"
                    className="-mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-pink-700 text-white shadow-[0_10px_30px_-6px_rgba(232,69,122,0.9),0_0_0_6px_var(--bg)] transition-transform active:scale-95"
                  >
                    <Plus className="h-8 w-8" strokeWidth={2.5} />
                  </Link>
                </div>
              ),
            )}
          </div>
        </nav>
      )}
    </div>
  )
}
