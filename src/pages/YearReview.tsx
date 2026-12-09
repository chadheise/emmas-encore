import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Link2, ImageDown, Share2, Eye, Plus, Sparkles } from 'lucide-react'
import { yearsOverview } from '../lib/insights'
import { formatAverage, ratingLabel } from '../lib/rating'
import { money, plural } from '../lib/format'
import { PageHeader } from '../components/ui'
import { useStore } from '../lib/store'
import { years as yearsOf } from '../lib/stats'
import { buildRecap, decodeRecap, encodeRecap, type Recap } from '../lib/recap'
import { RecapView, ShareCard, possessive } from '../components/RecapView'
import { Card, EmptyState } from '../components/ui'
import { useToast } from '../components/Toast'
import { APP_NAME, LogoMark, Wordmark } from '../components/Logo'
import { shareElementAsImage } from '../lib/shareImage'
import { KEYS } from '../lib/storage'

const PREFS_KEY = KEYS.recapPrefs

/** Emma's own year in review, built from her diary, with share controls. */
export function YearReview() {
  const { year: yearParam } = useParams()
  const navigate = useNavigate()
  const { visits, settings } = useStore()
  const toast = useToast()
  const years = useMemo(() => yearsOf(visits), [visits])
  const year = Number(yearParam) || years[0] || new Date().getFullYear()
  const [prefs, setPrefs] = useState<{ includeMoney: boolean; includePeople: boolean }>(() => {
    try {
      return { includeMoney: true, includePeople: true, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }
    } catch {
      return { includeMoney: true, includePeople: true }
    }
  })
  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  }, [prefs])

  const recap = useMemo(
    () => buildRecap(visits, year, { name: settings.displayName || 'Emma', goal: settings.goals?.[year], ...prefs }),
    [visits, year, settings.displayName, settings.goals, prefs],
  )
  const cardRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState<'link' | 'image' | null>(null)

  if (!recap)
    return (
      <EmptyState
        title={`Nothing logged in ${year} yet`}
        action={
          <Link to="/add" className="btn-primary">
            <Plus className="h-5 w-5" /> Log a show
          </Link>
        }
      >
        Your year in review appears as soon as you’ve seen something.
      </EmptyState>
    )

  const shareLink = async () => {
    setBusy('link')
    try {
      const url = `${location.origin}${location.pathname}#/recap/${await encodeRecap(recap)}`
      const title = `${possessive(recap.name)} ${recap.year} in the stalls`
      if (navigator.share) {
        try {
          await navigator.share({ title, text: `${title}: ${recap.count} shows 🎭`, url })
          return
        } catch (e) {
          if ((e as Error).name === 'AbortError') return
        }
      }
      await navigator.clipboard.writeText(url)
      toast({ message: 'Link copied. Paste it anywhere to share 💌' })
    } catch {
      toast({ message: 'Couldn’t create the link, sorry' })
    } finally {
      setBusy(null)
    }
  }

  const saveImage = async () => {
    if (!cardRef.current) return
    setBusy('image')
    const ok = await shareElementAsImage(cardRef.current, `emmas-encore-${recap.year}.png`, `${possessive(recap.name)} ${recap.year} in the stalls`)
    if (!ok) toast({ message: 'Couldn’t make the image, sorry' })
    setBusy(null)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link to="/review" className="inline-flex items-center gap-1.5 text-sm font-semibold text-pink-600 dark:text-pink-300">
          <ArrowLeft className="h-4 w-4" /> All years
        </Link>
        {years.length > 1 && (
          <select
            aria-label="Year"
            className="input w-auto! py-2!"
            value={year}
            onChange={(e) => navigate(`/review/${e.target.value}`, { replace: true })}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        )}
      </div>

      <RecapView key={year} recap={recap} />

      <Card className="mt-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <Share2 className="h-5 w-5 text-pink-500" /> Share it
        </h2>
        <p className="mt-1 text-sm text-muted">
          The link carries just this summary (no notes, seats or full diary). Anyone with it can open the page above.
        </p>
        <div className="mt-3 space-y-2">
          <Toggle checked={prefs.includePeople} onChange={(v) => setPrefs((p) => ({ ...p, includePeople: v }))} label="Include show buddies’ names" />
          <Toggle checked={prefs.includeMoney} onChange={(v) => setPrefs((p) => ({ ...p, includeMoney: v }))} label="Include spending & savings" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={shareLink} disabled={!!busy}>
            <Link2 className="h-4 w-4" /> {busy === 'link' ? 'Making link…' : 'Share link'}
          </button>
          <button className="btn-ghost" onClick={saveImage} disabled={!!busy}>
            <ImageDown className="h-4 w-4" /> {busy === 'image' ? 'Painting…' : 'Save image'}
          </button>
        </div>
        <details className="mt-4">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-muted">
            <Eye className="h-4 w-4" /> Preview the image
          </summary>
          <div className="mt-3 overflow-hidden rounded-2xl" style={{ width: 270, height: 337.5 }}>
            <div style={{ transform: 'scale(0.5)', transformOrigin: 'top left' }}>
              <ShareCard recap={recap} />
            </div>
          </div>
        </details>
      </Card>

      {/* Off-screen full-size card used to render the image. */}
      <div aria-hidden className="pointer-events-none fixed top-0 -left-[10000px]">
        <div ref={cardRef}>
          <ShareCard recap={recap} />
        </div>
      </div>
    </div>
  )
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 ring-1 ring-line">
      <span className="text-sm font-semibold">{label}</span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-[var(--grid)] transition-colors peer-checked:bg-pink-500 peer-focus-visible:ring-2 peer-focus-visible:ring-pink-500 after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  )
}

/** Read-only view of a recap someone shared, decoded entirely from the link. */
export function SharedRecap() {
  const { data = '' } = useParams()
  const [recap, setRecap] = useState<Recap | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    decodeRecap(data).then(setRecap, () => setError(true))
  }, [data])
  useEffect(() => {
    if (recap) document.title = `${possessive(recap.name)} ${recap.year} in the stalls · ${APP_NAME}`
    return () => {
      document.title = APP_NAME
    }
  }, [recap])

  return (
    <div className="min-h-dvh">
      <header className="pt-safe mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <LogoMark className="h-8 w-8" />
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16">
        {error ? (
          <EmptyState title="This link has lost its ticket">It looks incomplete; ask for the link again.</EmptyState>
        ) : recap ? (
          <>
            <RecapView recap={recap} />
          </>
        ) : (
          <p className="py-20 text-center text-muted">Raising the curtain…</p>
        )}
      </main>
    </div>
  )
}

/** Every year at a glance, each opening its own year in review. */
export function YearsIndex() {
  const { visits } = useStore()
  const years = useMemo(() => yearsOverview(visits), [visits])
  const thisYear = new Date().getFullYear()
  if (!years.length)
    return (
      <EmptyState
        title="No years yet"
        action={
          <Link to="/add" className="btn-primary">
            <Plus className="h-5 w-5" /> Log a show
          </Link>
        }
      >
        Each year gets its own review as soon as you’ve seen something.
      </EmptyState>
    )
  const max = Math.max(...years.map((y) => y.count))
  return (
    <div className="curtain-in mx-auto max-w-3xl">
      <PageHeader kicker="Year in review" title="Every year on stage" />
      <ul className="space-y-3">
        {years.map((y) => (
          <li key={y.year}>
            <Link
              to={`/review/${y.year}`}
              className="group block overflow-hidden rounded-3xl bg-gradient-to-br from-plum-800 via-[#5a1a3f] to-pink-600 p-5 text-white shadow-[0_14px_34px_-16px_rgba(184,35,90,0.9)] transition-transform active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-5xl leading-none font-bold">{y.year}</p>
                  <p className="mt-1 text-sm text-pink-100">
                    {y.year === thisYear
                      ? 'So far this year'
                      : y.change != null
                        ? `${y.change >= 0 ? '+' : ''}${plural(y.change, 'show')} on ${y.year - 1}`
                        : 'Where it began'}
                  </p>
                </div>
                <span className="foil flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                  <Sparkles className="h-5 w-5" aria-hidden />
                </span>
              </div>
              <div className="mt-4 h-2 rounded-full bg-white/15">
                <div className="h-full rounded-full bg-gold-300" style={{ width: `${(y.count / max) * 100}%` }} />
              </div>
              <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                {[
                  [String(y.count), 'shows'],
                  [formatAverage(y.avg), 'avg'],
                  [String(y.tenPlus), '10+'],
                  [y.spent ? money(y.spent, true) : String(y.venues), y.spent ? 'spent' : 'venues'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-2xl bg-white/10 py-2">
                    <dd className="font-display text-xl font-bold">{v}</dd>
                    <dt className="text-[11px] text-pink-100">{l}</dt>
                  </div>
                ))}
              </dl>
              {y.top && (
                <p className="mt-3 truncate text-sm text-pink-100">
                  Top of the bill: <b className="text-white">{y.top.title}</b> ({ratingLabel(y.top)})
                </p>
              )}
              <p className="mt-2 text-sm font-semibold text-pink-50 group-hover:underline">Open the review →</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
