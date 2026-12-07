import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { X, ChevronDown, Heart, Trash2, Sun, Moon, PoundSterling, Plus, ArrowUpRight, Wand2, Share2, Clock } from 'lucide-react'
import { useStore, useSuggestions } from '../lib/store'
import type { SubScores, TimeOfDay, VisitInput, VisitStatus } from '../lib/types'
import { Combobox } from '../components/Combobox'
import { ChipInput } from '../components/ChipInput'
import { RatingPicker } from '../components/RatingPicker'
import { SubScorePicker } from '../components/SubScorePicker'
import { Chip, Field, Segmented } from '../components/ui'
import { useToast } from '../components/Toast'
import { LONDON_VENUES } from '../lib/venues'
import { categoryColour } from '../lib/categories'
import { fieldsFor, formatsFor, ORIGINS, TICKET_SOURCES } from '../lib/kinds'
import { lookupShow, missingDetails } from '../lib/catalogue'
import { formatDate, money, normKey, showDayISO, todayISO } from '../lib/format'
import builtIn from '../../data/show-catalogue.json'

type When = 'tonight' | 'lastnight' | 'date' | 'year'

interface FormState {
  status: VisitStatus
  title: string
  venue: string
  category: string
  format: string
  when: When
  date: string
  year: string
  closingDate: string
  time: TimeOfDay | null
  rating: number | null
  tenPlus: boolean
  pricePaid: string
  priceRetail: string
  ticketSource: string
  seat: string
  people: string[]
  notes: string
  favourite: boolean
  origin: string[]
  tags: string[]
  runtime: string
  subScores: SubScores
  performer: string
  tour: string
  support: string
  cast: string
  setlist: string
  understudy: boolean
  wip: boolean
  recorded: boolean
}

const toMoney = (s: string): number | null => {
  const t = s.replace(/[£,\s]/g, '')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

const STATUS_PARAM = (s: string | null): VisitStatus | null => (s === 'booked' || s === 'wishlist' || s === 'seen' ? s : null)

const BUILT_IN_TITLES = (builtIn.shows as { title: string }[]).map((s) => s.title)

export function VisitForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { visits, plans, addVisit, updateVisit, deleteVisit, restoreVisit } = useStore()
  const sugg = useSuggestions()
  const navigate = useNavigate()
  const toast = useToast()
  const existing = id ? (visits.find((v) => v.id === id) ?? plans.find((v) => v.id === id)) : undefined

  const [f, setF] = useState<FormState>(() => {
    const status = STATUS_PARAM(params.get('status')) ?? existing?.status ?? 'seen'
    if (existing) {
      const date = existing.date ?? ''
      return {
        ...existing,
        status,
        format: existing.format ?? '',
        when: !date ? (status === 'seen' ? 'year' : 'date') : date === showDayISO() ? 'tonight' : date === showDayISO(-1) ? 'lastnight' : 'date',
        date: date || (status === 'booked' ? todayISO() : ''),
        year: String(existing.year),
        closingDate: existing.closingDate ?? '',
        pricePaid: existing.pricePaid?.toString() ?? '',
        priceRetail: existing.priceRetail?.toString() ?? '',
        ticketSource: existing.ticketSource ?? '',
        origin: existing.origin ?? [],
        tags: existing.tags ?? [],
        runtime: existing.runtime?.toString() ?? '',
        subScores: existing.subScores ?? {},
        performer: existing.performer ?? '',
        tour: existing.tour ?? '',
        support: existing.support ?? '',
        cast: existing.cast ?? '',
        setlist: existing.setlist ?? '',
        understudy: !!existing.understudy,
        wip: !!existing.wip,
        recorded: !!existing.recorded,
      }
    }
    return {
      status,
      title: params.get('title') ?? '',
      venue: '',
      category: visits[0]?.category ?? 'Theatre',
      format: '',
      when: status === 'seen' ? 'tonight' : 'date',
      date: status === 'booked' ? '' : showDayISO(),
      year: String(new Date().getFullYear()),
      closingDate: '',
      time: new Date().getHours() < 17 && new Date().getHours() >= 5 ? null : 'evening',
      rating: null,
      tenPlus: false,
      pricePaid: '',
      priceRetail: '',
      ticketSource: '',
      seat: '',
      people: [],
      notes: '',
      favourite: false,
      origin: [],
      tags: [],
      runtime: '',
      subScores: {},
      performer: '',
      tour: '',
      support: '',
      cast: '',
      setlist: '',
      understudy: false,
      wip: false,
      recorded: false,
    }
  })
  const [more, setMore] = useState(
    () =>
      !!existing &&
      !!(existing.pricePaid != null || existing.priceRetail != null || existing.seat || existing.people.length || existing.notes || existing.tags?.length || existing.ticketSource),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [newCat, setNewCat] = useState<string | null>(null)
  const [newFormat, setNewFormat] = useState<string | null>(null)
  const [filled, setFilled] = useState<string[]>([])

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
  const kind = fieldsFor(f.category)
  const seen = f.status === 'seen'
  const booked = f.status === 'booked'
  const wish = f.status === 'wishlist'

  if (id && !existing)
    return (
      <div className="py-20 text-center">
        <p className="text-muted">That show isn’t in your diary any more.</p>
        <Link to="/" className="btn-primary mt-6">Back to diary</Link>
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
      if (p.venue) (next.venue = p.venue), got.push('venue')
      if (p.format) (next.format = p.format), got.push('format')
      if (p.runtime) (next.runtime = String(p.runtime)), got.push('running time')
      if (p.origin) next.origin = p.origin
      if (p.performer) next.performer = p.performer
      if (p.tour) next.tour = p.tour
      setFilled(got)
      return next
    })
  }

  const paid = toMoney(f.pricePaid)
  const retail = toMoney(f.priceRetail)
  const saved = paid != null && retail != null && !Number.isNaN(paid) && !Number.isNaN(retail) ? retail - paid : null

  const setWhen = (w: When) =>
    setF((s) => ({
      ...s,
      when: w,
      date: w === 'tonight' ? showDayISO() : w === 'lastnight' ? showDayISO(-1) : w === 'date' ? s.date || todayISO() : s.date,
      year: w === 'year' && s.date ? s.date.slice(0, 4) : s.year,
      time: w === 'tonight' || w === 'lastnight' ? (s.time ?? 'evening') : s.time,
    }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!f.title.trim()) errs.title = 'What did you see?'
    const year = Number(f.year)
    const dated = !wish && f.when !== 'year'
    if (booked && !f.date) errs.date = 'When is it?'
    else if (dated && !f.date) errs.date = 'Pick a date, or switch to “Just the year”'
    if (seen && f.when === 'year' && !(Number.isInteger(year) && year >= 1900 && year <= 2200)) errs.year = 'Enter a year like 2024'
    if (!f.category.trim()) errs.category = 'Pick a category'
    if (paid != null && (Number.isNaN(paid) || paid < 0)) errs.pricePaid = 'Enter an amount like 45 or 45.50'
    if (retail != null && (Number.isNaN(retail) || retail < 0)) errs.priceRetail = 'Enter an amount like 45 or 45.50'
    const runtime = f.runtime ? Number(f.runtime) : null
    if (runtime != null && !(runtime > 0 && runtime < 600)) errs.runtime = 'Minutes, e.g. 150'
    setErrors(errs)
    if (Object.keys(errs).length) {
      if (errs.pricePaid || errs.priceRetail || errs.runtime) setMore(true)
      document.getElementById(`f-${Object.keys(errs)[0]}`)?.focus()
      return
    }
    const date = wish ? null : dated ? f.date : null
    const input: VisitInput = {
      title: f.title.trim(),
      venue: f.venue.trim(),
      category: f.category.trim(),
      year: date ? Number(date.slice(0, 4)) : wish ? new Date().getFullYear() : year,
      date,
      time: wish ? null : f.time,
      rating: seen ? (f.tenPlus ? 10 : f.rating) : null,
      tenPlus: seen && f.tenPlus,
      pricePaid: paid,
      priceRetail: retail,
      seat: f.seat.trim(),
      people: f.people,
      notes: f.notes.trim(),
      favourite: seen && f.favourite,
      status: seen ? undefined : f.status,
      closingDate: wish && f.closingDate ? f.closingDate : undefined,
      format: f.format.trim() || undefined,
      origin: f.origin.length ? f.origin : undefined,
      tags: f.tags.length ? f.tags : undefined,
      ticketSource: f.ticketSource || undefined,
      runtime,
      subScores: seen && Object.keys(f.subScores).length ? f.subScores : undefined,
      ...Object.fromEntries(kind.text.map(({ key }) => [key, f[key].trim() || undefined])),
      ...Object.fromEntries(kind.toggles.map(({ key }) => [key, f[key] || undefined])),
    }
    if (existing) {
      updateVisit(existing.id, input)
      toast({ message: existing.status !== input.status && seen ? `${input.title} moved to your diary` : 'Changes saved' })
      navigate(-1)
    } else {
      addVisit(input)
      toast({
        message: booked ? `${input.title} is coming up 🎟️` : wish ? `${input.title} added to your wishlist` : f.tenPlus ? `${input.title}: a 10+! ✨` : `${input.title} added to your diary`,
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

  const heading = existing ? existing.title : booked ? 'Book a show' : wish ? 'Add to wishlist' : 'Log a show'

  return (
    <form onSubmit={submit} noValidate className="sheet-in mx-auto max-w-2xl">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-pink-600 uppercase dark:text-pink-300">{existing ? 'Edit' : 'New entry'}</p>
          <h1 className="font-display text-3xl font-bold">{heading}</h1>
        </div>
        <button type="button" onClick={() => navigate(-1)} className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 ring-1 ring-line" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mb-4">
        <Segmented<VisitStatus>
          size="lg"
          label="Status"
          value={f.status}
          onChange={(st) => setF((s) => ({ ...s, status: st, when: st === 'seen' ? (s.date ? s.when : 'tonight') : 'date', date: st === 'seen' && !s.date ? showDayISO() : s.date }))}
          options={[
            { value: 'seen', label: 'Seen it' },
            { value: 'booked', label: 'Booked' },
            { value: 'wishlist', label: 'Wishlist' },
          ]}
        />
      </div>

      <div className="space-y-6 rounded-3xl bg-surface p-4 ring-1 ring-line/70 sm:p-6">
        <Field label="Show" htmlFor="f-title" required hint={errors.title ? <Err>{errors.title}</Err> : filled.length > 0 && <Filled what={filled} />}>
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
                <button type="button" className="text-xs font-semibold text-pink-600 dark:text-pink-300" onClick={() => setF((s) => ({ ...s, rating: null, tenPlus: false }))}>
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
              <Chip big key={c} active={f.category === c} onClick={() => setF((s) => ({ ...s, category: c, format: formatsFor(c).includes(s.format) ? s.format : '' }))} color={categoryColour(c)}>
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

        {wish ? (
          <Field label="Closing date" htmlFor="f-closingDate" hint="Optional: you’ll get a nudge two weeks before it closes">
            <input id="f-closingDate" type="date" className="input" value={f.closingDate} min={todayISO()} onChange={(e) => set('closingDate', e.target.value)} />
          </Field>
        ) : (
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label htmlFor={f.when === 'year' ? 'f-year' : f.when === 'date' || booked ? 'f-date' : undefined} className="text-sm font-semibold">
                  When<span className="text-pink-500"> *</span>
                </label>
                {seen && (f.when === 'tonight' || f.when === 'lastnight') && <span className="text-sm text-muted">{formatDate(f.date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>}
              </div>
              {seen && (
                <Segmented<When>
                  size="lg"
                  label="How precise"
                  value={f.when}
                  onChange={setWhen}
                  options={[
                    { value: 'tonight', label: 'Tonight' },
                    { value: 'lastnight', label: 'Last night' },
                    { value: 'date', label: 'Pick date' },
                    { value: 'year', label: 'Just the year' },
                  ]}
                />
              )}
              {(booked || f.when === 'date') && (
                <input id="f-date" type="date" className="input mt-2" value={f.date} min={booked && !existing ? todayISO() : undefined} onChange={(e) => set('date', e.target.value)} />
              )}
              {seen && f.when === 'year' && (
                <input id="f-year" inputMode="numeric" maxLength={4} className="input mt-2" value={f.year} onChange={(e) => set('year', e.target.value.replace(/\D/g, ''))} placeholder="2024" />
              )}
              {(errors.date || errors.year) && <Err>{errors.date ?? errors.year}</Err>}
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Performance</p>
              <Segmented<'' | TimeOfDay>
                size="lg"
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
        )}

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
          <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex min-h-12 w-full items-center justify-between py-2 text-left font-semibold">
            <span>
              More details <span className="font-normal text-muted">· price, ticket, company, {seen ? 'scores, ' : ''}notes</span>
            </span>
            <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${more ? 'rotate-180' : ''}`} />
          </button>
          {more && (
            <div className="sheet-in mt-3 space-y-5">
              {!wish && (
                <>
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
                  <ChipGroup label="How you got the ticket">
                    {TICKET_SOURCES.map((t) => (
                      <Chip big key={t} active={f.ticketSource === t} onClick={() => set('ticketSource', f.ticketSource === t ? '' : t)}>
                        {t}
                      </Chip>
                    ))}
                  </ChipGroup>
                  <Field label="Seat" htmlFor="f-seat">
                    <input id="f-seat" className="input" value={f.seat} onChange={(e) => set('seat', e.target.value)} placeholder="e.g. Stalls K14" autoCapitalize="characters" />
                  </Field>
                  <Field label="Went with" htmlFor="f-people">
                    <ChipInput id="f-people" values={f.people} onChange={(v) => set('people', v)} suggestions={sugg.people} placeholder="Add a name, or leave empty if solo" />
                  </Field>
                </>
              )}

              {kind.text.map(({ key, label, placeholder }) => (
                <Field key={key} label={label} htmlFor={`f-${key}`}>
                  <input id={`f-${key}`} className="input" value={f[key]} onChange={(e) => set(key, e.target.value)} placeholder={placeholder} inputMode={key === 'setlist' ? 'url' : undefined} />
                </Field>
              ))}
              {kind.toggles.map(({ key, label, hint }) => (
                <Toggle key={key} checked={f[key]} onChange={(v) => set(key, v)} label={label} hint={hint} />
              ))}

              <ChipGroup label="Origin">
                {ORIGINS.map((o) => (
                  <Chip big key={o} active={f.origin.includes(o)} onClick={() => set('origin', f.origin.includes(o) ? f.origin.filter((x) => x !== o) : [...f.origin, o])}>
                    {o}
                  </Chip>
                ))}
              </ChipGroup>

              <Field label="Tags" htmlFor="f-tags" hint="Your own labels, e.g. jukebox, Shakespeare, cried">
                <ChipInput id="f-tags" values={f.tags} onChange={(v) => set('tags', v)} suggestions={sugg.tags} placeholder="Add a tag" />
              </Field>

              <Field label="Running time" htmlFor="f-runtime" hint={errors.runtime ? <Err>{errors.runtime}</Err> : 'Minutes, including the interval'}>
                <div className="input flex items-center gap-2 py-0!">
                  <Clock className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                  <input id="f-runtime" inputMode="numeric" className="h-12 w-full bg-transparent outline-none placeholder:text-muted/70" value={f.runtime} onChange={(e) => set('runtime', e.target.value.replace(/\D/g, ''))} placeholder="e.g. 150" />
                  <span className="text-sm text-muted">min</span>
                </div>
              </Field>

              {seen && (
                <div>
                  <p className="mb-1.5 text-sm font-semibold">
                    Score the details <span className="font-normal text-muted">(optional; the overall rating stays the headline)</span>
                  </p>
                  <SubScorePicker category={f.category} value={f.subScores} onChange={(v) => set('subScores', v)} start={f.tenPlus ? 10 : (f.rating ?? 7)} />
                </div>
              )}

              <Field label="Notes" htmlFor="f-notes">
                <textarea
                  id="f-notes"
                  rows={4}
                  className="input resize-y"
                  value={f.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  placeholder={wish ? 'Why you want to see it, who to go with…' : 'Standout performances, understudies, that set change…'}
                />
              </Field>
            </div>
          )}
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

function Filled({ what }: { what: string[] }) {
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-pink-600 dark:text-pink-300">
      <Wand2 className="h-3.5 w-3.5" aria-hidden /> Filled in {what.join(', ')}. Change anything that’s off.
    </span>
  )
}

function ChipGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function AddOwn({ value, setValue, placeholder, onAdd }: { value: string | null; setValue: (v: string | null) => void; placeholder: string; onAdd: (v: string) => void }) {
  if (value == null)
    return (
      <button type="button" onClick={() => setValue('')} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-pink-600 dark:text-pink-300">
        <Plus className="h-4 w-4" /> New
      </button>
    )
  const done = () => {
    if (value.trim()) onAdd(value.trim())
    setValue(null)
  }
  return (
    <input
      autoFocus
      className="input max-w-44 py-2!"
      placeholder={placeholder}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          done()
        }
      }}
      onBlur={done}
    />
  )
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 ring-1 ring-line">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-[var(--grid)] transition-colors peer-checked:bg-pink-500 peer-focus-visible:ring-2 peer-focus-visible:ring-pink-500 after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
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
