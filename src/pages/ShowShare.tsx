import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImageDown, Sparkles, Heart } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Visit } from '../lib/types'
import { ratingLabel } from '../lib/rating'
import { whenLabel } from '../lib/when'
import { categoryColour } from '../lib/categories'
import { CategoryIcon } from '../components/CategoryPill'
import { subScoreLabel, subScoresFor } from '../lib/kinds'
import { formatRating } from '../lib/rating'
import { shareElementAsImage } from '../lib/shareImage'
import { possessive } from '../components/RecapView'
import { LogoMark, Tagline, Wordmark } from '../components/Logo'
import { Skyline } from '../components/Stage'
import { Card } from '../components/ui'
import { Toggle } from '../components/ui'
import { useToast } from '../components/Toast'

/** A shareable "Emma's verdict" card for one show, saved as a 1080×1350 image. */
export function ShowShare() {
  const { id } = useParams()
  const { visits, settings } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const v = visits.find((x) => x.id === id)
  const ref = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [withNote, setWithNote] = useState(true)
  const [withPeople, setWithPeople] = useState(false)

  if (!v)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">That show isn’t in your diary.</p>
        <Link to="/" className="btn-primary mt-6">
          Back to diary
        </Link>
      </div>
    )

  const name = settings.displayName || 'Emma'
  const save = async () => {
    if (!ref.current) return
    setBusy(true)
    const ok = await shareElementAsImage(
      ref.current,
      `${v.title.replace(/[^\w]+/g, '-').toLowerCase()}-verdict.png`,
      `${possessive(name)} verdict: ${v.title}`,
    )
    if (!ok) toast({ message: 'Couldn’t make the image, sorry' })
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-xl">
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-pink-600 dark:text-pink-300">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="mx-auto overflow-hidden rounded-3xl shadow-xl" style={{ width: 324, height: 405 }}>
        <div style={{ transform: 'scale(0.6)', transformOrigin: 'top left' }}>
          <VerdictCard v={v} name={name} withNote={withNote} withPeople={withPeople} />
        </div>
      </div>
      <Card className="mt-6 space-y-2">
        {v.notes && <Toggle checked={withNote} onChange={setWithNote} label="Include your note" />}
        {v.people.length > 0 && <Toggle checked={withPeople} onChange={setWithPeople} label="Include who you went with" />}
        <button className="btn-primary h-14 w-full text-lg" onClick={save} disabled={busy}>
          <ImageDown className="h-5 w-5" /> {busy ? 'Painting…' : 'Share image'}
        </button>
      </Card>
      <div aria-hidden className="pointer-events-none fixed top-0 -left-[10000px]">
        <div ref={ref}>
          <VerdictCard v={v} name={name} withNote={withNote} withPeople={withPeople} />
        </div>
      </div>
    </div>
  )
}

function VerdictCard({ v, name, withNote, withPeople }: { v: Visit; name: string; withNote: boolean; withPeople: boolean }) {
  const label = ratingLabel(v)
  const subs = subScoresFor(v.category).filter((s) => v.subScores?.[s.key] != null)
  return (
    <div
      style={{ width: 540, height: 675 }}
      className="relative flex flex-col overflow-hidden bg-gradient-to-br from-plum-800 via-[#5a1a3f] to-pink-600 p-9 font-sans text-white"
    >
      <div className="valance absolute inset-x-0 top-0" />
      <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[radial-gradient(closest-side,rgba(243,217,143,0.35),transparent)]" />
      <div className="relative mt-3 flex items-center gap-3">
        <LogoMark className="h-10 w-10" />
        <Wordmark light className="text-[26px]" />
      </div>
      <p className="relative mt-8 font-display text-2xl text-pink-200 italic">{possessive(name)} verdict</p>
      <p className="relative mt-1 font-display text-[44px] leading-[1.05] font-bold">{v.title}</p>
      <p className="relative mt-2 flex items-center gap-2 text-[15px] text-pink-100">
        <CategoryIcon category={v.category} className="h-4 w-4" style={{ color: categoryColour(v.category) }} />
        {[v.format ?? v.category, v.venue, whenLabel(v, { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · ')}
      </p>
      <div className="relative mt-7 flex items-end gap-4">
        <div
          className={`flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-full ${v.tenPlus ? 'foil' : 'bg-white/10 ring-2 ring-white/30'}`}
        >
          {v.tenPlus && <Sparkles className="h-6 w-6" />}
          <span className="font-display text-6xl leading-none font-bold">{label}</span>
          {!v.tenPlus && label !== '–' && <span className="text-sm text-pink-100">out of 10</span>}
        </div>
        {subs.length > 0 && (
          <ul className="flex-1 space-y-1.5 pb-2 text-[15px]">
            {subs.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span className="w-24 text-pink-100">{subScoreLabel(s.key, v.category)}</span>
                <span className="h-2 flex-1 rounded-full bg-white/15">
                  <span className="block h-full rounded-full bg-gold-300" style={{ width: `${(v.subScores![s.key]! / 10) * 100}%` }} />
                </span>
                <b className="w-8 text-right">{formatRating(v.subScores![s.key]!)}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
      {v.favourite && (
        <p className="relative mt-5 inline-flex items-center gap-1.5 text-[15px] text-pink-100">
          <Heart className="h-4 w-4 fill-pink-300 text-pink-300" /> One for the memory box
        </p>
      )}
      {withNote && v.notes && <p className="relative mt-4 line-clamp-3 font-display text-xl text-pink-50 italic">“{v.notes}”</p>}
      {withPeople && v.people.length > 0 && <p className="relative mt-3 text-[15px] text-pink-100">With {v.people.join(', ')}</p>}
      <p className="relative mt-auto font-script text-sm text-pink-50">
        <Tagline light />
      </p>
      <Skyline className="absolute inset-x-0 bottom-0 h-20 text-pink-300/15" />
    </div>
  )
}
