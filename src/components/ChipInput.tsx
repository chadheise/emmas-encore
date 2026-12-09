import { useState } from 'react'
import { X, Plus } from 'lucide-react'
import { matchSuggestions } from './Combobox'
import { normKey } from '../lib/format'

interface Props {
  id?: string
  values: string[]
  onChange: (v: string[]) => void
  suggestions: string[]
  placeholder?: string
}

/** Multi-value input for people: type a name, press Enter/comma, or tap a suggestion. */
export function ChipInput({ id, values, onChange, suggestions, placeholder }: Props) {
  const [text, setText] = useState('')
  const has = (s: string) => values.some((v) => normKey(v) === normKey(s))
  const add = (raw: string) => {
    const s = raw.trim().replace(/,$/, '')
    if (s && !has(s)) onChange([...values, s])
    setText('')
  }
  const remaining = suggestions.filter((s) => !has(s))
  const matches = matchSuggestions(text, remaining, 8)
  const quick = text ? matches : remaining.slice(0, 6)

  return (
    <div>
      <div className="input flex min-h-12 flex-wrap items-center gap-1.5 py-1.5!">
        {values.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1 rounded-full bg-pink-100 py-1 pr-1 pl-3 text-sm font-medium text-pink-800 dark:bg-pink-900/60 dark:text-pink-100"
          >
            {v}
            <button
              type="button"
              aria-label={`Remove ${v}`}
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="rounded-full p-1 hover:bg-pink-200 dark:hover:bg-pink-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          placeholder={values.length ? 'Add another…' : placeholder}
          autoComplete="off"
          className="min-w-[8rem] flex-1 bg-transparent py-1.5 outline-none placeholder:text-muted/70"
          onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add(text)
            } else if (e.key === 'Backspace' && !text && values.length) onChange(values.slice(0, -1))
          }}
          onBlur={() => text.trim() && add(text)}
        />
      </div>
      {quick.length > 0 && (
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
          {quick.map((s) => (
            <button
              key={s}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => add(s)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5 text-sm ring-1 ring-line hover:ring-pink-300"
            >
              <Plus className="h-3.5 w-3.5 text-pink-500" aria-hidden />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
