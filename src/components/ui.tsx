import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function PageHeader({ title, kicker, children }: { title: ReactNode; kicker?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {kicker && <p className="text-xs font-semibold tracking-[0.18em] text-pink-600 uppercase dark:text-pink-300">{kicker}</p>}
        <h1 className="font-display text-3xl leading-tight font-bold sm:text-4xl">{title}</h1>
      </div>
      {children}
    </header>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`min-w-0 rounded-3xl bg-surface p-4 shadow-[0_8px_30px_-12px_rgba(184,35,90,0.18)] ring-1 ring-line/70 sm:p-5 dark:shadow-none ${className}`}
    >
      {children}
    </section>
  )
}

export function CardTitle({ children, icon: Icon, right }: { children: ReactNode; icon?: LucideIcon; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold">
        {Icon && <Icon className="h-5 w-5 text-pink-500" aria-hidden />}
        {children}
      </h2>
      {right}
    </div>
  )
}

export function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  gold,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon?: LucideIcon
  gold?: boolean
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl p-4 ring-1 ${gold ? 'bg-gradient-to-br from-gold-300/40 to-surface ring-gold-400/50' : 'bg-surface ring-line/70'}`}
    >
      {Icon && <Icon className={`absolute top-3 right-3 h-5 w-5 ${gold ? 'text-gold-600' : 'text-pink-400'}`} aria-hidden />}
      <p className="text-xs font-semibold tracking-wider text-muted uppercase">{label}</p>
      <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${gold ? 'text-gold-700 dark:text-gold-300' : ''}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  )
}

export function Field({
  label,
  htmlFor,
  children,
  hint,
  required,
}: {
  label: string
  htmlFor?: string
  children: ReactNode
  hint?: ReactNode
  required?: boolean
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold">
        {label}
        {required && <span className="text-pink-500"> *</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = 'md',
  wrap = false,
}: {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  label: string
  size?: 'md' | 'lg'
  /** Large only: three to a row on phones, so no option is hidden off the edge; one row from tablet width up. */
  wrap?: boolean
}) {
  const lg = size === 'lg'
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`${lg ? (wrap ? 'grid w-full grid-cols-3 gap-1 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none' : 'grid w-full auto-cols-fr grid-flow-col') : 'inline-flex'} rounded-2xl bg-surface-2 p-1 ring-1 ring-line`}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-xl font-semibold transition-colors ${lg ? 'min-h-12 px-2 text-[15px]' : 'px-3.5 py-2 text-sm'} ${value === o.value ? 'bg-pink-500 text-white shadow' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Chip({
  active,
  onClick,
  children,
  color,
  big,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  color?: string
  big?: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-all active:scale-95 ${big ? 'min-h-11 px-4 text-[15px]' : 'px-3.5 py-2 text-sm'} ${
        active ? 'bg-pink-500 text-white shadow-[0_4px_12px_-4px_rgba(232,69,122,0.7)]' : 'bg-surface-2 text-ink ring-1 ring-line hover:ring-pink-300'
      }`}
    >
      {color && <span className="h-2 w-2 rounded-full ring-2 ring-white/70" style={{ background: color }} />}
      {children}
    </button>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="curtain-in mx-auto max-w-sm py-14 text-center">
      <Curtain />
      <h2 className="mt-6 font-display text-2xl font-bold">{title}</h2>
      {children && <p className="mt-2 text-muted">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

function Curtain() {
  return (
    <svg viewBox="0 0 200 130" className="mx-auto h-36 w-auto" aria-hidden>
      <defs>
        <linearGradient id="cur" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E8457A" />
          <stop offset="1" stopColor="#B8235A" />
        </linearGradient>
        <radialGradient id="spot" cx="0.5" cy="1" r="0.6">
          <stop offset="0" stopColor="#F3D98F" stopOpacity="0.9" />
          <stop offset="1" stopColor="#F3D98F" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="10" y="8" width="180" height="114" rx="10" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="2" />
      <ellipse cx="100" cy="116" rx="60" ry="30" fill="url(#spot)" />
      <path d="M14 14h60c-2 30-10 70-26 104H14z" fill="url(#cur)" />
      <path d="M186 14h-60c2 30 10 70 26 104h34z" fill="url(#cur)" />
      <path d="M24 14v100M36 14v96M50 14v80M176 14v100M164 14v96M150 14v80" stroke="#8F1A46" strokeOpacity=".35" strokeWidth="2" />
      <rect x="10" y="8" width="180" height="16" rx="6" fill="#B8235A" />
      <path d="M10 22q15 10 30 0t30 0 30 0 30 0 30 0 30 0" fill="#D4A73C" />
      <path d="M92 94l3.4 6.9 7.6 1.1-5.5 5.4 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6-5.5-5.4 7.6-1.1z" fill="#D4A73C" />
    </svg>
  )
}

/** An on/off switch with a label and optional hint. */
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
