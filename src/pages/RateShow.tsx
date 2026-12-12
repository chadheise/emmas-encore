import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { X, Heart, ChevronDown } from 'lucide-react'
import { useStore } from '../lib/store'
import { RatingPicker } from '../components/RatingPicker'
import { SubScorePicker } from '../components/SubScorePicker'
import { useToast } from '../components/Toast'
import { PosterHeader } from '../components/PosterHeader'
import { whenLabel } from '../lib/when'
import type { SubScores } from '../lib/types'

/**
 * "Tonight" mode: one big, one-handed screen to rate a show the moment the curtain comes down.
 * Works for a booked show (it moves into the diary) or any unrated diary entry.
 */
export function RateShow() {
  const { id } = useParams()
  const { visits, plans, settings, updateVisit, deleteVisit, restoreVisit } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const v = visits.find((x) => x.id === id) ?? plans.find((x) => x.id === id)
  const [rating, setRating] = useState<number | null>(v?.rating ?? null)
  const [tenPlus, setTenPlus] = useState(!!v?.tenPlus)
  const [favourite, setFavourite] = useState(!!v?.favourite)
  const [notes, setNotes] = useState(v?.notes ?? '')
  const [subScores, setSubScores] = useState<SubScores>(v?.subScores ?? {})
  const [more, setMore] = useState(false)

  if (!v)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">That show isn’t here any more.</p>
        <Link to="/" className="btn-primary mt-6">
          Back to diary
        </Link>
      </div>
    )

  const save = () => {
    updateVisit(v.id, {
      status: undefined,
      rating: tenPlus ? 10 : rating,
      tenPlus,
      favourite,
      notes: notes.trim(),
      subScores: Object.keys(subScores).length ? subScores : undefined,
    })
    toast({ message: tenPlus ? `${v.title}: a 10+! ✨` : `${v.title} is in your diary` })
    navigate('/', { replace: true })
  }

  const missed = () => {
    deleteVisit(v.id)
    toast({ message: `Removed ${v.title}`, action: { label: 'Undo', onClick: () => restoreVisit(v.id) }, duration: 7000 })
    navigate('/', { replace: true })
  }

  const close = (look: string) => (
    <button
      type="button"
      onClick={() => navigate(-1)}
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${look}`}
      aria-label="Close"
    >
      <X className="h-5 w-5" />
    </button>
  )

  return (
    <div className="sheet-in mx-auto flex min-h-[calc(100dvh-10rem)] max-w-xl flex-col">
      {settings.posters !== false ? (
        <PosterHeader
          show={v}
          kicker="Curtain down"
          title={`How was ${v.title}?`}
          footer={[v.venue, whenLabel(v, { weekday: 'long', day: 'numeric', month: 'long' })].filter(Boolean).join('\u00a0·\u00a0')}
          action={close('bg-black/25 text-white ring-1 ring-white/30 backdrop-blur-sm')}
        />
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-pink-600 uppercase dark:text-pink-300">Curtain down</p>
            <h1 className="font-display text-4xl leading-tight font-bold">How was {v.title}?</h1>
            <p className="mt-1 text-muted">
              {[v.venue, whenLabel(v, { weekday: 'long', day: 'numeric', month: 'long' })].filter(Boolean).join(' · ')}
            </p>
          </div>
          {close('bg-surface-2 ring-1 ring-line')}
        </div>
      )}

      {/* Everything you tap sits in the bottom half of the screen, within reach of a thumb. */}
      <div className="mt-auto space-y-4 pt-8">
        <RatingPicker rating={rating} tenPlus={tenPlus} onChange={(r, tp) => (setRating(r), setTenPlus(tp))} />

        <button
          type="button"
          onClick={() => setFavourite((x) => !x)}
          aria-pressed={favourite}
          className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left ring-1 ${favourite ? 'bg-pink-50 ring-pink-300 dark:bg-pink-900/30 dark:ring-pink-700' : 'bg-surface-2 ring-line'}`}
        >
          <Heart className={`h-6 w-6 ${favourite ? 'fill-pink-500 text-pink-500' : 'text-muted'}`} />
          <span className="font-semibold">Favourite</span>
        </button>

        <label className="block">
          <span className="sr-only">Notes</span>
          <textarea
            rows={2}
            className="input resize-y"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="One line to remember it by…"
          />
        </label>

        <div>
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            aria-expanded={more}
            className="flex min-h-12 w-full items-center justify-between font-semibold"
          >
            Score the details <ChevronDown className={`h-5 w-5 transition-transform ${more ? 'rotate-180' : ''}`} />
          </button>
          {more && <SubScorePicker category={v.category} value={subScores} onChange={setSubScores} start={tenPlus ? 10 : (rating ?? 7)} />}
        </div>

        <div className="pb-safe sticky bottom-0 space-y-2 bg-gradient-to-t from-bg via-bg to-transparent pt-4 pb-4">
          <button type="button" onClick={save} className="btn-primary h-16 w-full text-xl">
            {v.status === 'booked' ? 'Add to diary' : 'Save'}
          </button>
          {v.status === 'booked' && (
            <button type="button" onClick={missed} className="h-12 w-full text-sm font-semibold text-muted">
              I didn’t go
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
