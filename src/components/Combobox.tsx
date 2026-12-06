import { useId, useMemo, useRef, useState, type InputHTMLAttributes } from 'react'
import { normKey } from '../lib/format'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'onSelect'> {
  value: string
  onChange: (v: string) => void
  onPick?: (v: string) => void
  suggestions: string[]
  /** Hint shown when typing something new. */
  newLabel?: string
}

export function matchSuggestions(query: string, suggestions: string[], limit = 7): string[] {
  const q = normKey(query)
  if (!q) return suggestions.slice(0, limit)
  const starts: string[] = []
  const contains: string[] = []
  for (const s of suggestions) {
    const k = normKey(s)
    if (k === q) continue
    if (k.startsWith(q) || k.split(' ').some((w) => w.startsWith(q))) starts.push(s)
    else if (k.includes(q)) contains.push(s)
  }
  return [...starts, ...contains].slice(0, limit)
}

/** Text input with an accessible suggestion list (keyboard + touch). */
export function Combobox({ value, onChange, onPick, suggestions, className = '', newLabel, ...rest }: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const blurTimer = useRef<number>(undefined)
  const items = useMemo(() => matchSuggestions(value, suggestions), [value, suggestions])
  const show = open && items.length > 0

  const pick = (s: string) => {
    onChange(s)
    onPick?.(s)
    setOpen(false)
    setActive(-1)
  }

  return (
    <div className="relative">
      <input
        {...rest}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        className={`input ${className}`}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onClick={() => setOpen(true)}
        onBlur={(e) => {
          blurTimer.current = window.setTimeout(() => setOpen(false), 120)
          rest.onBlur?.(e)
        }}
        onKeyDown={(e) => {
          if (!show) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => (a + 1) % items.length)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => (a <= 0 ? items.length - 1 : a - 1))
          } else if (e.key === 'Enter' && active >= 0) {
            e.preventDefault()
            pick(items[active])
          } else if (e.key === 'Escape') setOpen(false)
        }}
      />
      {show && (
        <ul
          id={listId}
          role="listbox"
          className="sheet-in absolute inset-x-0 top-full z-30 mt-1.5 max-h-72 overflow-auto rounded-2xl bg-surface-2 p-1.5 shadow-xl ring-1 ring-line"
          onMouseDown={(e) => e.preventDefault()}
        >
          {items.map((s, i) => (
            <li
              key={s}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onClick={() => pick(s)}
              className={`cursor-pointer rounded-xl px-3 py-2.5 text-[15px] ${i === active ? 'bg-pink-100 text-pink-800 dark:bg-pink-900/60 dark:text-pink-100' : 'hover:bg-pink-50 dark:hover:bg-plum-700'}`}
            >
              {s}
            </li>
          ))}
          {newLabel && value.trim() && !suggestions.some((s) => normKey(s) === normKey(value)) && (
            <li className="px-3 py-1.5 text-xs text-muted">{newLabel}</li>
          )}
        </ul>
      )}
    </div>
  )
}
