import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { formatAverage } from '../../lib/rating'
import { money } from '../../lib/format'
import type { GroupRow } from '../../lib/insights'

export function Fact({ icon: Icon, label, children, inGrid }: { icon: LucideIcon; label: string; children: ReactNode; inGrid?: boolean }) {
  return (
    <div className={`${inGrid ? 'min-w-0' : 'min-w-44 shrink-0'} rounded-2xl bg-surface-2 p-3 ring-1 ring-line/70`}>
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted uppercase">
        <Icon className="h-3.5 w-3.5 text-pink-500" aria-hidden /> {label}
      </p>
      <p className="mt-1 font-semibold">{children}</p>
    </div>
  )
}

export function MoneyFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface-2 p-3 ring-1 ring-line/70">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-display text-xl font-bold tabular-nums">{value}</dd>
    </div>
  )
}

export function RatingAvg({ avg, big }: { avg: number | null; big?: boolean }) {
  const gold = avg != null && avg > 10
  return (
    <span
      className={`font-display font-bold tabular-nums ${big ? 'text-xl' : 'text-sm'} ${gold ? 'text-gold-600 dark:text-gold-300' : 'text-pink-700 dark:text-pink-300'}`}
    >
      {formatAverage(avg)}
    </span>
  )
}

export function RankList({ items }: { items: { key: string; name: string; href: string; meta: string; right: ReactNode }[] }) {
  return (
    <ol className="space-y-1">
      {items.map((x, i) => (
        <li key={x.key}>
          <Link to={x.href} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-pink-50 dark:hover:bg-plum-700">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display font-bold ${i === 0 ? 'foil' : 'bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-100'}`}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{x.name}</span>
              <span className="block truncate text-xs text-muted">{x.meta}</span>
            </span>
            {x.right}
          </Link>
        </li>
      ))}
    </ol>
  )
}

/** Side-by-side comparison of groups: count, average rating, average price. */
export function GroupTable({ rows, label, empty, dot }: { rows: GroupRow[]; label: string; empty?: string; dot?: (name: string) => string }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty ?? 'Nothing to compare yet.'}</p>
  return (
    <table className="w-full text-sm">
      <thead className="text-muted">
        <tr>
          <th className="py-2 text-left font-semibold">{label}</th>
          <th className="py-2 text-right font-semibold">Shows</th>
          <th className="py-2 text-right font-semibold">Avg</th>
          <th className="py-2 text-right font-semibold">Avg price</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name} className="border-t border-line">
            <td className="py-2.5 pr-2 font-semibold">
              <span className="inline-flex items-center gap-2">
                {dot && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dot(r.name) }} />}
                {r.name}
              </span>
            </td>
            <td className="py-2.5 text-right tabular-nums">{r.count}</td>
            <td className="py-2.5 text-right">
              <RatingAvg avg={r.avg} />
            </td>
            <td className="py-2.5 text-right tabular-nums text-muted">{r.avgPrice != null ? money(r.avgPrice) : '–'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** One-line headline comparing the top two groups, e.g. "Musicals beat plays by 0.8". */
export function versus(rows: GroupRow[], noun = (s: string) => s.toLowerCase() + 's'): string | null {
  const [a, b] = rows.filter((r) => r.avg != null && r.count >= 2).sort((x, y) => y.count - x.count)
  if (!a || !b) return null
  const [hi, lo] = a.avg! >= b.avg! ? [a, b] : [b, a]
  const diff = hi.avg! - lo.avg!
  if (diff < 0.15) return `${cap(noun(a.name))} and ${noun(b.name)} score about the same (${formatAverage(a.avg)} vs ${formatAverage(b.avg)}).`
  return `${cap(noun(hi.name))} win: ${formatAverage(hi.avg)} on average against ${formatAverage(lo.avg)} for ${noun(lo.name)}${hi.avgPrice != null && lo.avgPrice != null ? `, at ${money(hi.avgPrice)} vs ${money(lo.avgPrice)} a ticket` : ''}.`
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>
}
