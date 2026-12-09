import { useState, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { Table2 } from 'lucide-react'

const AXIS = { fill: 'var(--muted)', fontSize: 12 }

function TipBox({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2 text-sm shadow-lg ring-1 ring-line">
      <p className="font-semibold">{title}</p>
      <div className="text-muted">{children}</div>
    </div>
  )
}

export interface BarDatum {
  label: string
  value: number
  color?: string
  /** Extra tooltip line. */
  detail?: string
}

/** Single-series vertical bar chart. Per-bar colour is only used for special marks (e.g. gold 10+). */
export function SimpleBars({
  data,
  height = 220,
  unit,
  format = (n) => String(n),
  ariaLabel,
}: {
  data: BarDatum[]
  height?: number
  unit: string
  format?: (n: number) => string
  ariaLabel: string
}) {
  return (
    <figure aria-label={ariaLabel}>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 18, right: 4, left: -18, bottom: 0 }} barCategoryGap="18%">
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: 'var(--line)' }} interval={0} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={(n) => format(n)} width={52} />
            <Tooltip
              cursor={{ fill: 'color-mix(in oklab, var(--color-pink-300) 22%, transparent)', radius: 6 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as BarDatum
                return (
                  <TipBox title={d.label}>
                    {format(d.value)} {unit}
                    {d.detail && <div>{d.detail}</div>}
                  </TipBox>
                )
              }}
            />
            <Bar
              dataKey="value"
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
              label={{ position: 'top', fill: 'var(--ink)', fontSize: 11, formatter: (v: unknown) => (Number(v) ? format(Number(v)) : '') }}
            >
              {data.map((d, i) => (
                <Cell key={i} fill={d.color ?? 'var(--color-pink-500)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={['', unit]} rows={data.map((d) => [d.label, format(d.value)])} />
    </figure>
  )
}

export function AvgLine({ data, ariaLabel }: { data: { label: string; value: number | null }[]; ariaLabel: string }) {
  const fmt = (n: number) => (n > 10 ? '10+' : n.toFixed(1))
  return (
    <figure aria-label={ariaLabel}>
      <div style={{ height: 180 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 16, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: 'var(--line)' }} />
            <YAxis
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              domain={[1, 11]}
              ticks={[1, 3, 5, 7, 9, 11]}
              tickFormatter={(n) => (n === 11 ? '10+' : String(n))}
              width={52}
            />
            <Tooltip
              cursor={{ stroke: 'var(--color-pink-300)', strokeWidth: 1.5 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as { label: string; value: number | null }
                return <TipBox title={d.label}>Average {d.value == null ? '–' : fmt(d.value)}</TipBox>
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="var(--color-pink-600)"
              strokeWidth={2}
              connectNulls
              dot={{ r: 4, fill: 'var(--color-pink-500)', stroke: 'var(--chart-surface)', strokeWidth: 2 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={['', 'Average rating']} rows={data.map((d) => [d.label, d.value == null ? '–' : fmt(d.value)])} />
    </figure>
  )
}

/** Accessible fallback: every chart can be read as a table. */
export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-pink-600"
      >
        <Table2 className="h-3.5 w-3.5" /> {open ? 'Hide table' : 'View as table'}
      </button>
      {open && (
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              {head.map((h, i) => (
                <th key={i} className={`py-1 font-semibold ${i ? 'text-right' : ''}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-line">
                {r.map((c, j) => (
                  <td key={j} className={`py-1 ${j ? 'text-right tabular-nums' : ''}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

/** Horizontal bar list: label, proportional bar, value + secondary stat. */
export function BarList({
  rows,
  valueLabel,
}: {
  rows: { key: string; label: ReactNode; value: number; color?: string; right?: ReactNode; href?: string }[]
  valueLabel: (n: number) => string
}) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
          <div className="min-w-0">
            <div className="mb-1 flex items-center justify-between gap-2 text-sm">
              <span className="truncate font-semibold">{r.label}</span>
              <span className="shrink-0 tabular-nums text-muted">{valueLabel(r.value)}</span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--grid)]">
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${(r.value / max) * 100}%`, background: r.color ?? 'var(--color-pink-500)' }}
              />
            </div>
          </div>
          <div className="w-12 text-right">{r.right}</div>
        </li>
      ))}
    </ul>
  )
}

const THIS_YEAR = '#E8457A'
const LAST_YEAR = '#1C93B0'

/** Cumulative shows through the year: this year (so far) against last year. Two series on one axis, both labelled. */
export function PaceChart({
  data,
  year,
  ariaLabel,
}: {
  data: { label: string; day: number; thisYear: number | null; lastYear: number }[]
  year: number
  ariaLabel: string
}) {
  const lastPoint = [...data].reverse().find((d) => d.thisYear != null)
  // One tick per month: the first weekly point in each month.
  const ticks = data.filter((d, i) => i === 0 || data[i - 1].label !== d.label).map((d) => d.day)
  return (
    <figure aria-label={ariaLabel}>
      <div style={{ height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 16, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis
              dataKey="day"
              type="number"
              domain={[1, 366]}
              ticks={ticks}
              tickFormatter={(d) => data.find((x) => x.day === d)?.label.slice(0, 1) ?? ''}
              tick={AXIS}
              tickLine={false}
              axisLine={{ stroke: 'var(--line)' }}
            />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} width={52} />
            <Legend verticalAlign="top" align="right" height={28} iconType="plainline" wrapperStyle={{ fontSize: 12, color: 'var(--ink)' }} />
            <Tooltip
              cursor={{ stroke: 'var(--color-pink-300)', strokeWidth: 1.5 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as (typeof data)[number]
                return (
                  <TipBox title={`Week of ${new Date(year, 0, d.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}>
                    {d.thisYear != null && (
                      <div>
                        {year}: {d.thisYear} shows
                      </div>
                    )}
                    <div>
                      {year - 1}: {d.lastYear} shows
                    </div>
                  </TipBox>
                )
              }}
            />
            <Line
              name={String(year - 1)}
              type="monotone"
              dataKey="lastYear"
              stroke={LAST_YEAR}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
            <Line
              name={String(year)}
              type="monotone"
              dataKey="thisYear"
              stroke={THIS_YEAR}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        head={['Week of', String(year), String(year - 1)]}
        rows={data
          .filter((_, i) => i % 4 === 0 || data[i] === lastPoint)
          .map((d) => [new Date(year, 0, d.day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), d.thisYear ?? '–', d.lastYear])}
      />
    </figure>
  )
}

/** Ticket price (x) against rating (y), one dot per show. */
export function PriceScatter({
  points,
  ariaLabel,
  onPick,
}: {
  points: { id: string; title: string; x: number; y: number }[]
  ariaLabel: string
  onPick?: (id: string) => void
}) {
  const fmt = (n: number) => (n > 10 ? '10+' : String(n))
  return (
    <figure aria-label={ariaLabel}>
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 12, right: 12, left: -18, bottom: 4 }}>
            <CartesianGrid stroke="var(--grid)" />
            <XAxis
              type="number"
              dataKey="x"
              name="Price"
              tick={AXIS}
              tickLine={false}
              axisLine={{ stroke: 'var(--line)' }}
              tickFormatter={(n) => `£${n}`}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="Rating"
              domain={[1, 11]}
              ticks={[1, 3, 5, 7, 9, 11]}
              tickFormatter={(n) => (n === 11 ? '10+' : String(n))}
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <ZAxis range={[90, 90]} />
            <Tooltip
              cursor={{ strokeDasharray: '3 3', stroke: 'var(--color-pink-300)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload as (typeof points)[number]
                return (
                  <TipBox title={d.title}>
                    £{d.x} · rated {fmt(d.y)}
                  </TipBox>
                )
              }}
            />
            <Scatter
              data={points}
              fill="var(--color-pink-500)"
              fillOpacity={0.7}
              stroke="var(--chart-surface)"
              strokeWidth={2}
              onClick={(d) => onPick?.((d as unknown as { id: string }).id)}
              cursor={onPick ? 'pointer' : undefined}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={['Show', 'Paid', 'Rating']} rows={[...points].sort((a, b) => b.y - a.y).map((p) => [p.title, `£${p.x}`, fmt(p.y)])} />
    </figure>
  )
}

/** A ring that fills towards a goal. */
export function ProgressRing({ pct, size = 112, children }: { pct: number; size?: number; children?: ReactNode }) {
  const r = (size - 14) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(pct * 100)}% of goal`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--grid)" strokeWidth={10} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={pct >= 1 ? 'var(--color-gold-500)' : 'var(--color-pink-500)'}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}
