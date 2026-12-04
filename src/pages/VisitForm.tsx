import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { X, ChevronDown, Heart, Trash2, Sun, Moon, PoundSterling, Plus, ArrowUpRight } from 'lucide-react'
import { useStore, useSuggestions } from '../lib/store'
import type { TimeOfDay, VisitInput } from '../lib/types'
import { Combobox } from '../components/Combobox'
import { ChipInput } from '../components/ChipInput'
import { RatingPicker } from '../components/RatingPicker'
import { Chip, Field, Segmented } from '../components/ui'
import { useToast } from '../components/Toast'
import { LONDON_VENUES } from '../lib/venues'
import { categoryColour } from '../lib/categories'
import { money, normKey, todayISO } from '../lib/format'

interface FormState {
  title: string
  venue: string
  category: string
  /** 'exact' = a specific date; 'year' = only the year is known. */
  when: 'exact' | 'year'
  date: string
  year: string
  time: TimeOfDay | null
  rating: number | null
  tenPlus: boolean
  pricePaid: string
  priceRetail: string
  seat: string
  people: string[]
  notes: string
  favourite: boolean
}

const toMoney = (s: string): number | null => {
  const t = s.replace(/[£,\s]/g, '')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

export function VisitForm() {
  const { id } = useParams()
  const { visits, addVisit, updateVisit, deleteVisit, restoreVisit } = useStore()
  const sugg = useSuggestions()
  const navigate = useNavigate()
  const toast = useToast()
  const existing = id ? visits.find((v) => v.id === id) : undefined

  const [f, setF] = useState<FormState>(() =>
    existing
      ? {
          ...existing,
          when: existing.date ? 'exact' : 'year',
          date: existing.date ?? '',
          year: String(existing.year),
          rating: existing.rating,
          pricePaid: existing.pricePaid?.toString() ?? '',
          priceRetail: existing.priceRetail?.toString() ?? '',
        }
      : {
          title: '',
          venue: '',
          category: visits[0]?.category ?? 'Theatre',
          when: 'exact',
          date: todayISO(),
          year: String(new Date().getFullYear()),
          time: new Date().getHours() < 17 ? null : 'evening',
          rating: null,
          tenPlus: false,
          pricePaid: '',
          priceRetail: '',
          seat: '',
          people: [],
          notes: '',
          favourite: false,
        },
  )
  const [more, setMore] = useState(
    () => !!existing && !!(existing.pricePaid != null || existing.priceRetail != null || existing.seat || existing.people.length || existing.notes),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [newCat, setNewCat] = useState<string | null>(null)

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }))

  const venueSuggestions = useMemo(() => {
    const seen = new Set(sugg.venues.map(normKey))
    return [...sugg.venues, ...LONDON_VENUES.filter((v) => !seen.has(normKey(v)))]
  }, [sugg.venues])

  const categories = useMemo(
    () => [...new Set([...sugg.categories, f.category].filter(Boolean))],
    [sugg.categories, f.category],
  )

  if (id && !existing)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">That show isn’t in your diary any more.</p>
        <Link to="/" className="btn-primary mt-6">Back to diary</Link>
      </div>
    )

  const paid = toMoney(f.pricePaid)
  const retail = toMoney(f.priceRetail)
  const saved = paid != null && retail != null && !Number.isNaN(paid) && !Number.isNaN(retail) ? retail - paid : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!f.title.trim()) errs.title = 'What did you see?'
    const year = Number(f.year)
    if (f.when === 'exact' && !f.date) errs.date = 'Pick a date, or switch to “Just the year”'
    if (f.when === 'year' && !(Number.isInteger(year) && year >= 1900 && year <= 2200)) errs.year = 'Enter a year like 2024'
    if (!f.category.trim()) errs.category = 'Pick a category'
    if (paid != null && (Number.isNaN(paid) || paid < 0)) errs.pricePaid = 'Enter an amount like 45 or 45.50'
    if (retail != null && (Number.isNaN(retail) || retail < 0)) errs.priceRetail = 'Enter an amount like 45 or 45.50'
    setErrors(errs)
    if (Object.keys(errs).length) {
      if (errs.pricePaid || errs.priceRetail) setMore(true)
      document.getElementById(`f-${Object.keys(errs)[0]}`)?.focus()
      return
    }
    const input: VisitInput = {
      title: f.title.trim(),
      venue: f.venue.trim(),
      category: f.category.trim(),
      year: f.when === 'exact' ? Number(f.date.slice(0, 4)) : year,
      date: f.when === 'exact' ? f.date : null,
      time: f.time,
      rating: f.tenPlus ? 10 : f.rating,
      tenPlus: f.tenPlus,
      pricePaid: paid,
      priceRetail: retail,
      seat: f.seat.trim(),
      people: f.people,
      notes: f.notes.trim(),
      favourite: f.favourite,
    }
    if (existing) {
      updateVisit(existing.id, input)
      toast({ message: 'Changes saved' })
      navigate(-1)
    } else {
      addVisit(input)
      toast({ message: f.tenPlus ? `${input.title}: a 10+! ✨` : `${input.title} added to your diary` })
      navigate('/')
    }
  }

  const remove = () => {
    if (!existing) return
    deleteVisit(existing.id)
    toast({ message: `Deleted ${existing.title}`, action: { label: 'Undo', onClick: () => restoreVisit(existing.id) }, duration: 7000 })
    navigate('/')
  }

  return (
    <form onSubmit={submit} noValidate className="sheet-in mx-auto max-w-2xl">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-pink-600 uppercase dark:text-pink-300">{existing ? 'Edit' : 'New entry'}</p>
          <h1 className="font-display text-3xl font-bold">{existing ? existing.title : 'Log a show'}</h1>
        </div>
        <button type="button" onClick={() => navigate(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 ring-1 ring-line" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-6 rounded-3xl bg-surface p-4 ring-1 ring-line/70 sm:p-6">
        <Field label="Show" htmlFor="f-title" required hint={errors.title && <Err>{errors.title}</Err>}>
          <Combobox
            id="f-title"
            value={f.title}
            onChange={(v) => set('title', v)}
            onPick={(t) => {
              const k = normKey(t)
              setF((s) => ({
                ...s,
                category: sugg.titleCategory.get(k) ?? s.category,
                venue: s.venue || sugg.titleVenue.get(k) || '',
              }))
            }}
            suggestions={sugg.titles}
            placeholder="e.g. Hamlet, Taylor Tomlinson, Mitski"
            autoFocus={!existing}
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

        <div id="f-rating" tabIndex={-1}>
          <div className="mb-1.5 flex items-baseline justify-between">
            <p className="text-sm font-semibold">
              Rating <span className="font-normal text-muted">(can add later)</span>
            </p>
            {(f.rating != null || f.tenPlus) && (
              <button type="button" className="text-xs font-semibold text-pink-600 dark:text-pink-300" onClick={() => setF((s) => ({ ...s, rating: null, tenPlus: false }))}>
                Clear rating
              </button>
            )}
          </div>
          <RatingPicker rating={f.rating} tenPlus={f.tenPlus} onChange={(r, tp) => setF((s) => ({ ...s, rating: r, tenPlus: tp }))} />
          {errors.rating && <Err>{errors.rating}</Err>}
        </div>

        <div id="f-category" tabIndex={-1}>
          <p className="mb-1.5 text-sm font-semibold">
            Category<span className="text-pink-500"> *</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Chip key={c} active={f.category === c} onClick={() => set('category', c)} color={categoryColour(c)}>
                {c}
              </Chip>
            ))}
            {newCat == null ? (
              <button type="button" onClick={() => setNewCat('')} className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold text-pink-600 dark:text-pink-300">
                <Plus className="h-4 w-4" /> New
              </button>
            ) : (
              <input
                autoFocus
                className="input max-w-44 py-2!"
                placeholder="e.g. Cabaret"
                value={newCat}
                onChange={(e) => setNewCat(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (newCat.trim()) set('category', newCat.trim())
                    setNewCat(null)
                  }
                }}
                onBlur={() => {
                  if (newCat.trim()) set('category', newCat.trim())
                  setNewCat(null)
                }}
              />
            )}
          </div>
          {errors.category && <Err>{errors.category}</Err>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor={f.when === 'exact' ? 'f-date' : 'f-year'} className="text-sm font-semibold">
                When<span className="text-pink-500"> *</span>
              </label>
              <Segmented<'exact' | 'year'>
                label="How precise"
                value={f.when}
                onChange={(w) =>
                  setF((s) => ({
                    ...s,
                    when: w,
                    // Carry the year across when switching.
                    year: w === 'year' && s.date ? s.date.slice(0, 4) : s.year,
                    date: w === 'exact' && !s.date ? (s.year === String(new Date().getFullYear()) ? todayISO() : `${s.year}-01-01`) : s.date,
                  }))
                }
                options={[
                  { value: 'exact', label: 'Date' },
                  { value: 'year', label: 'Just the year' },
                ]}
              />
            </div>
            {f.when === 'exact' ? (
              <input id="f-date" type="date" className="input" value={f.date} onChange={(e) => set('date', e.target.value)} />
            ) : (
              <input id="f-year" inputMode="numeric" maxLength={4} className="input" value={f.year} onChange={(e) => set('year', e.target.value.replace(/\D/g, ''))} placeholder="2024" />
            )}
            {(errors.date || errors.year) && <Err>{errors.date ?? errors.year}</Err>}
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Performance</p>
            <Segmented<'' | TimeOfDay>
              label="Performance time"
              value={f.time ?? ''}
              onChange={(v) => set('time', v || null)}
              options={[
                { value: 'matinee', label: <span className="inline-flex items-center gap-1.5"><Sun className="h-4 w-4" />Matinee</span> },
                { value: 'evening', label: <span className="inline-flex items-center gap-1.5"><Moon className="h-4 w-4" />Evening</span> },
                { value: '', label: '–' },
              ]}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setF((s) => ({ ...s, favourite: !s.favourite }))}
          aria-pressed={f.favourite}
          className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition-colors ${f.favourite ? 'bg-pink-50 ring-pink-300 dark:bg-pink-900/30 dark:ring-pink-700' : 'bg-surface-2 ring-line'}`}
        >
          <Heart className={`h-6 w-6 transition-transform ${f.favourite ? 'scale-110 fill-pink-500 text-pink-500' : 'text-muted'}`} />
          <span>
            <span className="block font-semibold">Favourite</span>
            <span className="text-sm text-muted">One for the memory box</span>
          </span>
        </button>

        <div className="border-t border-line pt-2">
          <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex w-full items-center justify-between py-2 font-semibold">
            <span>
              More details <span className="font-normal text-muted">· price, seat, company, notes</span>
            </span>
            <ChevronDown className={`h-5 w-5 transition-transform ${more ? 'rotate-180' : ''}`} />
          </button>
          {more && (
            <div className="sheet-in mt-3 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Price paid" htmlFor="f-pricePaid" hint={errors.pricePaid && <Err>{errors.pricePaid}</Err>}>
                  <MoneyInput id="f-pricePaid" value={f.pricePaid} onChange={(v) => set('pricePaid', v)} />
                </Field>
                <Field label="Retail / face value" htmlFor="f-priceRetail" hint={errors.priceRetail && <Err>{errors.priceRetail}</Err>}>
                  <MoneyInput id="f-priceRetail" value={f.priceRetail} onChange={(v) => set('priceRetail', v)} />
                </Field>
              </div>
              {saved != null && saved !== 0 && (
                <p className={`-mt-2 text-sm font-semibold ${saved > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted'}`}>
                  {saved > 0 ? `🎉 You saved ${money(saved)}` : `Paid ${money(-saved)} over face value`}
                </p>
              )}
              <Field label="Seat" htmlFor="f-seat">
                <input id="f-seat" className="input" value={f.seat} onChange={(e) => set('seat', e.target.value)} placeholder="e.g. Stalls K14" autoCapitalize="characters" />
              </Field>
              <Field label="Went with" htmlFor="f-people">
                <ChipInput id="f-people" values={f.people} onChange={(v) => set('people', v)} suggestions={sugg.people} placeholder="Add a name, or leave empty if solo" />
              </Field>
              <Field label="Notes" htmlFor="f-notes">
                <textarea
                  id="f-notes"
                  rows={4}
                  className="input resize-y"
                  value={f.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  placeholder="Standout performances, understudies, that set change…"
                />
              </Field>
            </div>
          )}
        </div>
      </div>

      {existing && (
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <Link to={`/show/${encodeURIComponent(normKey(existing.title))}`} className="btn-ghost">
            All visits to this show <ArrowUpRight className="h-4 w-4" />
          </Link>
          <button type="button" onClick={remove} className="btn-danger">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      )}

      <div className="pb-safe sticky bottom-0 z-10 -mx-4 mt-6 bg-gradient-to-t from-bg via-bg to-transparent px-4 pt-6 pb-4 sm:mx-0 sm:px-0">
        <button type="submit" className="btn-primary h-14 w-full text-lg">
          {existing ? 'Save changes' : 'Add to diary'}
        </button>
      </div>
    </form>
  )
}

function Err({ children }: { children: string }) {
  return (
    <span role="alert" className="mt-1 block text-sm font-semibold text-pink-700 dark:text-pink-300">
      {children}
    </span>
  )
}

function MoneyInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="input flex items-center gap-1 py-0!">
      <PoundSterling className="h-4 w-4 shrink-0 text-muted" aria-hidden />
      <input id={id} inputMode="decimal" className="h-12 w-full bg-transparent outline-none placeholder:text-muted/70" value={value} onChange={(e) => onChange(e.target.value)} placeholder="0.00" />
    </div>
  )
}
