import { Moon, Sun } from 'lucide-react'
import type { TimeOfDay } from '../../lib/types'
import { Field, Segmented } from '../../components/ui'
import { formatDate, todayISO } from '../../lib/format'
import { chooseWhen, type FormErrors, type FormState, type When } from './form'
import { Err } from './controls'

type Set = <K extends keyof FormState>(k: K, v: FormState[K]) => void

/** When she went (or is going), and matinée or evening. For the wishlist: just an optional closing date. */
export function WhenFields({
  f,
  set,
  update,
  errors,
  isNew,
}: {
  f: FormState
  set: Set
  update: (fn: (s: FormState) => FormState) => void
  errors: FormErrors
  isNew: boolean
}) {
  const seen = f.status === 'seen'
  const booked = f.status === 'booked'

  if (f.status === 'wishlist')
    return (
      <Field label="Closing date" htmlFor="f-closingDate" hint="Optional: you’ll get a nudge two weeks before it closes">
        <input
          id="f-closingDate"
          type="date"
          className="input"
          value={f.closingDate}
          min={todayISO()}
          onChange={(e) => set('closingDate', e.target.value)}
        />
      </Field>
    )

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label htmlFor={f.when === 'year' ? 'f-year' : f.when === 'date' || booked ? 'f-date' : undefined} className="text-sm font-semibold">
            When<span className="text-pink-500"> *</span>
          </label>
          {seen && (f.when === 'tonight' || f.when === 'lastnight') && (
            <span className="text-sm text-muted">{formatDate(f.date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          )}
        </div>
        {seen && (
          <Segmented<When>
            size="lg"
            label="How precise"
            value={f.when}
            onChange={(w) => update((s) => chooseWhen(s, w))}
            options={[
              { value: 'tonight', label: 'Tonight' },
              { value: 'lastnight', label: 'Last night' },
              { value: 'date', label: 'Pick date' },
              { value: 'year', label: 'Just the year' },
            ]}
          />
        )}
        {(booked || f.when === 'date') && (
          <input
            id="f-date"
            type="date"
            className="input mt-2"
            value={f.date}
            min={booked && isNew ? todayISO() : undefined}
            onChange={(e) => set('date', e.target.value)}
          />
        )}
        {seen && f.when === 'year' && (
          <input
            id="f-year"
            inputMode="numeric"
            maxLength={4}
            className="input mt-2"
            value={f.year}
            onChange={(e) => set('year', e.target.value.replace(/\D/g, ''))}
            placeholder="2024"
          />
        )}
        {(errors.date || errors.year) && <Err>{(errors.date ?? errors.year)!}</Err>}
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold">Performance</p>
        <Segmented<'' | TimeOfDay>
          size="lg"
          label="Performance time"
          value={f.time ?? ''}
          onChange={(v) => set('time', v || null)}
          options={[
            {
              value: 'matinee',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Sun className="h-4 w-4" />
                  Matinee
                </span>
              ),
            },
            {
              value: 'evening',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Moon className="h-4 w-4" />
                  Evening
                </span>
              ),
            },
            { value: '', label: '–' },
          ]}
        />
      </div>
    </div>
  )
}
