import { useDeferredValue, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { X, ChevronDown, Heart, Trash2, ArrowUpRight, Share2 } from 'lucide-react'
import { useStore, useSuggestions } from '../lib/store'
import type { VisitStatus } from '../lib/types'
import { Combobox } from '../components/Combobox'
import { RatingPicker } from '../components/RatingPicker'
import { Chip, Field, Segmented } from '../components/ui'
import { useToast } from '../components/Toast'
import { PosterHeader } from '../components/PosterHeader'
import { LONDON_VENUES } from '../lib/venues'
import { categoryColour } from '../lib/categories'
import { formatsFor } from '../lib/kinds'
import { lookupShow, missingDetails } from '../lib/catalogue'
import { normKey, showDayISO } from '../lib/format'
import builtIn from '../../data/show-catalogue.json'
import { emptyForm, formFromVisit, hasMoreDetails, statusParam, toInput, validate, type FormErrors, type FormState } from './visit-form/form'
import { AddOwn, Err, Filled } from './visit-form/controls'
import { WhenFields } from './visit-form/WhenFields'
import { MoreDetails } from './visit-form/MoreDetails'

const BUILT_IN_TITLES = (builtIn.shows as { title: string }[]).map((s) => s.title)

export function VisitForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { visits, plans, settings, addVisit, updateVisit, deleteVisit, restoreVisit } = useStore()
  const sugg = useSuggestions()
  const navigate = useNavigate()
  const toast = useToast()
  const existing = id ? (visits.find((v) => v.id === id) ?? plans.find((v) => v.id === id)) : undefined

  const [f, setF] = useState<FormState>(() => {
    const status = statusParam(params.get('status')) ?? existing?.status ?? 'seen'
    return existing ? formFromVisit(existing, status) : emptyForm(status, { title: params.get('title') ?? '', category: visits[0]?.category })
  })
  const [more, setMore] = useState(() => !!existing && hasMoreDetails(existing))
  const [errors, setErrors] = useState<FormErrors>({})
  const [newCat, setNewCat] = useState<string | null>(null)
  const [newFormat, setNewFormat] = useState<string | null>(null)
  const [filled, setFilled] = useState<string[]>([])

  // The poster follows the title as it's typed; deferring it keeps typing smooth on a phone.
  const posterTitle = useDeferredValue(f.title.trim())

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }))

  const venueSuggestions = useMemo(() => {
    const seen = new Set(sugg.venues.map(normKey))
    return [...sugg.venues, ...LONDON_VENUES.filter((v) => !seen.has(normKey(v)))]
  }, [sugg.venues])
  const titleSuggestions = useMemo(() => {
    const seen = new Set(sugg.titles.map(normKey))
    return [...sugg.titles, ...BUILT_IN_TITLES.filter((t) => !seen.has(normKey(t)))]
  }, [sugg.titles])

  const categories = useMemo(() => [...new Set([...sugg.categories, f.category].filter(Boolean))], [sugg.categories, f.category])
  const formats = useMemo(() => [...new Set([...formatsFor(f.category), f.format].filter(Boolean))], [f.category, f.format])
  const seen = f.status === 'seen'
  const booked = f.status === 'booked'
  const wish = f.status === 'wishlist'

  if (id && !existing)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">That show isn’t in your diary any more.</p>
        <Link to="/" className="btn-primary mt-6">
          Back to diary
        </Link>
      </div>
    )

  /** Fill blanks from her diary or the built-in list when a known title is picked or typed. */
  const autofill = (title: string) => {
    const info = lookupShow(sugg.catalogue, title)
    if (!info) return
    setF((s) => {
      const got: string[] = []
      const next = { ...s }
      if (info.category && info.category !== s.category) {
        next.category = info.category
        got.push('category')
      }
      const p = missingDetails(
        { venue: s.venue, format: s.format, runtime: s.runtime ? Number(s.runtime) : null, origin: s.origin, performer: s.performer, tour: s.tour },
        info,
      )
      if (p.venue) {
        next.venue = p.venue
        got.push('venue')
      }
      if (p.format) {
        next.format = p.format
        got.push('format')
      }
      if (p.runtime) {
        next.runtime = String(p.runtime)
        got.push('running time')
      }
      if (p.origin) next.origin = p.origin
      if (p.performer) next.performer = p.performer
      if (p.tour) next.tour = p.tour
      setFilled(got)
      return next
    })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs = validate(f)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) {
      if (errs.pricePaid || errs.priceRetail || errs.runtime) setMore(true)
      document.getElementById(`f-${first}`)?.focus()
      return
    }
    const input = toInput(f)
    if (existing) {
      updateVisit(existing.id, input)
      toast({ message: existing.status !== input.status && seen ? `${input.title} moved to your diary` : 'Changes saved' })
      navigate(-1)
    } else {
      addVisit(input)
      toast({
        message: booked
          ? `${input.title} is coming up 🎟️`
          : wish
            ? `${input.title} added to your wishlist`
            : f.tenPlus
              ? `${input.title}: a 10+! ✨`
              : `${input.title} added to your diary`,
      })
      navigate(seen ? '/' : `/plans${wish ? '?tab=wishlist' : ''}`)
    }
  }

  const remove = () => {
    if (!existing) return
    deleteVisit(existing.id)
    toast({ message: `Deleted ${existing.title}`, action: { label: 'Undo', onClick: () => restoreVisit(existing.id) }, duration: 7000 })
    navigate(-1)
  }

  const close = (look: string) => (
    <button
      type="button"
      onClick={() => navigate(-1)}
      className={`flex h-12 w-12 items-center justify-center rounded-full ${look}`}
      aria-label="Close"
    >
      <X className="h-5 w-5" />
    </button>
  )

  const action = booked ? 'Book a show' : wish ? 'Add to wishlist' : 'Log a show'
  const title = f.title.trim()
  const heading = title || (existing ? existing.title : action)
  const poster = { title: posterTitle || heading, category: f.category, format: f.format }
  const year = wish ? '' : f.when === 'year' ? f.year : f.date.slice(0, 4)

  return (
    <form onSubmit={submit} noValidate className="sheet-in mx-auto max-w-2xl">
      {settings.posters !== false ? (
        <PosterHeader
          show={poster}
          kicker={[existing ? 'Edit' : title ? action : 'New entry', f.category.trim()].filter(Boolean).join(' · ')}
          title={heading}
          footer={[f.venue.trim(), year].filter(Boolean).join('\u00a0·\u00a0')}
          action={close('bg-black/25 text-white ring-1 ring-white/30 backdrop-blur-sm')}
        />
      ) : (
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-pink-600 uppercase dark:text-pink-300">{existing ? 'Edit' : 'New entry'}</p>
            <h1 className="font-display text-3xl font-bold">{heading}</h1>
          </div>
          {close('bg-surface-2 ring-1 ring-line')}
        </div>
      )}

      <div className="mb-4">
        <Segmented<VisitStatus>
          size="lg"
          label="Status"
          value={f.status}
          onChange={(st) =>
            setF((s) => ({
              ...s,
              status: st,
              when: st === 'seen' ? (s.date ? s.when : 'tonight') : 'date',
              date: st === 'seen' && !s.date ? showDayISO() : s.date,
            }))
          }
          options={[
            { value: 'seen', label: 'Seen it' },
            { value: 'booked', label: 'Booked' },
            { value: 'wishlist', label: 'Wishlist' },
          ]}
        />
      </div>

      <div className="space-y-6 rounded-3xl bg-surface p-4 ring-1 ring-line/70 sm:p-6">
        <Field
          label="Show"
          htmlFor="f-title"
          required
          hint={errors.title ? <Err>{errors.title}</Err> : filled.length > 0 && <Filled what={filled} />}
        >
          <Combobox
            id="f-title"
            value={f.title}
            onChange={(v) => set('title', v)}
            onPick={autofill}
            onBlur={(e) => e.target.value && autofill(e.target.value)}
            suggestions={titleSuggestions}
            placeholder="e.g. Hamlet, Taylor Tomlinson, Mitski"
            autoFocus={!existing && !f.title}
            enterKeyHint="next"
            autoCapitalize="words"
          />
        </Field>

        <Field label="Venue" htmlFor="f-venue">
          <Combobox
            id="f-venue"
            value={f.venue}
            onChange={(v) => set('venue', v)}
            suggestions={venueSuggestions}
            placeholder="Start typing… e.g. Old Vic"
            newLabel="New venue: it’ll be remembered"
            autoCapitalize="words"
          />
        </Field>

        {seen && (
          <div id="f-rating" tabIndex={-1}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <p className="text-sm font-semibold">
                Rating <span className="font-normal text-muted">(can add later)</span>
              </p>
              {(f.rating != null || f.tenPlus) && (
                <button
                  type="button"
                  className="text-xs font-semibold text-pink-600 dark:text-pink-300"
                  onClick={() => setF((s) => ({ ...s, rating: null, tenPlus: false }))}
                >
                  Clear rating
                </button>
              )}
            </div>
            <RatingPicker rating={f.rating} tenPlus={f.tenPlus} onChange={(r, tp) => setF((s) => ({ ...s, rating: r, tenPlus: tp }))} />
          </div>
        )}

        <div id="f-category" tabIndex={-1}>
          <p className="mb-1.5 text-sm font-semibold">
            Category<span className="text-pink-500"> *</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Chip
                big
                key={c}
                active={f.category === c}
                onClick={() => setF((s) => ({ ...s, category: c, format: formatsFor(c).includes(s.format) ? s.format : '' }))}
                color={categoryColour(c)}
              >
                {c}
              </Chip>
            ))}
            <AddOwn value={newCat} setValue={setNewCat} placeholder="e.g. Cabaret" onAdd={(c) => set('category', c)} />
          </div>
          {errors.category && <Err>{errors.category}</Err>}
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold">
            Format <span className="font-normal text-muted">(optional)</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {formats.map((x) => (
              <Chip big key={x} active={f.format === x} onClick={() => set('format', f.format === x ? '' : x)}>
                {x}
              </Chip>
            ))}
            <AddOwn value={newFormat} setValue={setNewFormat} placeholder="e.g. Drag" onAdd={(x) => set('format', x)} />
          </div>
        </div>

        <WhenFields f={f} set={set} update={setF} errors={errors} isNew={!existing} />

        {seen && (
          <button
            type="button"
            onClick={() => setF((s) => ({ ...s, favourite: !s.favourite }))}
            aria-pressed={f.favourite}
            className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition-colors ${f.favourite ? 'bg-pink-50 ring-pink-300 dark:bg-pink-900/30 dark:ring-pink-700' : 'bg-surface-2 ring-line'}`}
          >
            <Heart className={`h-6 w-6 transition-transform ${f.favourite ? 'scale-110 fill-pink-500 text-pink-500' : 'text-muted'}`} />
            <span>
              <span className="block font-semibold">Favourite</span>
              <span className="text-sm text-muted">One for the memory box</span>
            </span>
          </button>
        )}

        <div className="border-t border-line pt-2">
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            aria-expanded={more}
            className="flex min-h-12 w-full items-center justify-between py-2 text-left font-semibold"
          >
            <span>
              More details <span className="font-normal text-muted">· price, ticket, company, {seen ? 'scores, ' : ''}notes</span>
            </span>
            <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${more ? 'rotate-180' : ''}`} />
          </button>
          {more && <MoreDetails f={f} set={set} errors={errors} />}
        </div>
      </div>

      {existing && (
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Link to={`/show/${encodeURIComponent(normKey(existing.title))}`} className="btn-ghost">
              All visits <ArrowUpRight className="h-4 w-4" />
            </Link>
            {seen && (
              <Link to={`/share/${existing.id}`} className="btn-ghost">
                <Share2 className="h-4 w-4" /> Share verdict
              </Link>
            )}
          </div>
          <button type="button" onClick={remove} className="btn-danger">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      )}

      <div className="pb-safe sticky bottom-0 z-10 -mx-4 mt-6 bg-gradient-to-t from-bg via-bg to-transparent px-4 pt-6 pb-4 sm:mx-0 sm:px-0">
        <button type="submit" className="btn-primary h-14 w-full text-lg">
          {existing ? 'Save changes' : booked ? 'Add to coming up' : wish ? 'Add to wishlist' : 'Add to diary'}
        </button>
      </div>
    </form>
  )
}
