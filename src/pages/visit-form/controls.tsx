/** Small controls used only by the show form. */
import type { ReactNode } from 'react'
import { PoundSterling, Plus, Wand2 } from 'lucide-react'

export function Filled({ what }: { what: string[] }) {
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-pink-600 dark:text-pink-300">
      <Wand2 className="h-3.5 w-3.5" aria-hidden /> Filled in {what.join(', ')}. Change anything that’s off.
    </span>
  )
}

export function ChipGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export function AddOwn({
  value,
  setValue,
  placeholder,
  onAdd,
}: {
  value: string | null
  setValue: (v: string | null) => void
  placeholder: string
  onAdd: (v: string) => void
}) {
  if (value == null)
    return (
      <button
        type="button"
        onClick={() => setValue('')}
        className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-pink-600 dark:text-pink-300"
      >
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

export function Err({ children }: { children: string }) {
  return (
    <span role="alert" className="mt-1 block text-sm font-semibold text-pink-700 dark:text-pink-300">
      {children}
    </span>
  )
}

export function MoneyInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="input flex items-center gap-1 py-0!">
      <PoundSterling className="h-4 w-4 shrink-0 text-muted" aria-hidden />
      <input
        id={id}
        inputMode="decimal"
        className="h-12 w-full bg-transparent outline-none placeholder:text-muted/70"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
      />
    </div>
  )
}
