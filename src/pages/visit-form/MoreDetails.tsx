import { Clock } from 'lucide-react'
import { useSuggestions } from '../../lib/store'
import { ChipInput } from '../../components/ChipInput'
import { SubScorePicker } from '../../components/SubScorePicker'
import { Chip, Field, Toggle } from '../../components/ui'
import { fieldsFor, ORIGINS, TICKET_SOURCES } from '../../lib/kinds'
import { money } from '../../lib/format'
import { toMoney, type FormErrors, type FormState } from './form'
import { ChipGroup, Err, MoneyInput } from './controls'

type Set = <K extends keyof FormState>(k: K, v: FormState[K]) => void

/** Everything under "More details": tickets, company, the fields for this kind of show, tags, scores and notes. */
export function MoreDetails({ f, set, errors }: { f: FormState; set: Set; errors: FormErrors }) {
  const sugg = useSuggestions()
  const seen = f.status === 'seen'
  const wish = f.status === 'wishlist'
  const kind = fieldsFor(f.category)
  const paid = toMoney(f.pricePaid)
  const retail = toMoney(f.priceRetail)
  const saved = paid != null && retail != null && !Number.isNaN(paid) && !Number.isNaN(retail) ? retail - paid : null

  return (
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
            <input
              id="f-seat"
              className="input"
              value={f.seat}
              onChange={(e) => set('seat', e.target.value)}
              placeholder="e.g. Stalls K14"
              autoCapitalize="characters"
            />
          </Field>
          <Field label="Went with" htmlFor="f-people">
            <ChipInput
              id="f-people"
              values={f.people}
              onChange={(v) => set('people', v)}
              suggestions={sugg.people}
              placeholder="Add a name, or leave empty if solo"
            />
          </Field>
        </>
      )}

      {kind.text.map(({ key, label, placeholder }) => (
        <Field key={key} label={label} htmlFor={`f-${key}`}>
          <input
            id={`f-${key}`}
            className="input"
            value={f[key]}
            onChange={(e) => set(key, e.target.value)}
            placeholder={placeholder}
            inputMode={key === 'setlist' ? 'url' : undefined}
          />
        </Field>
      ))}
      {kind.toggles.map(({ key, label, hint }) => (
        <Toggle key={key} checked={f[key]} onChange={(v) => set(key, v)} label={label} hint={hint} />
      ))}

      <ChipGroup label="Origin">
        {ORIGINS.map((o) => (
          <Chip
            big
            key={o}
            active={f.origin.includes(o)}
            onClick={() => set('origin', f.origin.includes(o) ? f.origin.filter((x) => x !== o) : [...f.origin, o])}
          >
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
          <input
            id="f-runtime"
            inputMode="numeric"
            className="h-12 w-full bg-transparent outline-none placeholder:text-muted/70"
            value={f.runtime}
            onChange={(e) => set('runtime', e.target.value.replace(/\D/g, ''))}
            placeholder="e.g. 150"
          />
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
  )
}
