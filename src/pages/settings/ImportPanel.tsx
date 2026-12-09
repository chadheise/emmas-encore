import { useMemo, useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { useStore } from '../../lib/store'
import { useToast } from '../../components/Toast'
import { type ImportResult } from '../../lib/csv'
import { parseImport, visitKey } from '../../lib/importer'
import { ratingLabel } from '../../lib/rating'
import { categoryColour } from '../../lib/categories'
import { formatDate, plural } from '../../lib/format'

export function ImportPanel({ onDone }: { onDone: () => void }) {
  const { visits, importVisits } = useStore()
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pasted, setPasted] = useState('')
  const [result, setResult] = useState<(ImportResult & { source: string }) | null>(null)

  const existing = useMemo(() => new Set(visits.map(visitKey)), [visits])
  const fresh = useMemo(() => (result ? result.visits.filter((v) => !existing.has(visitKey(v))) : []), [result, existing])
  const dupes = result ? result.visits.length - fresh.length : 0
  const cats = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of fresh) m.set(v.category, (m.get(v.category) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [fresh])
  const years = fresh.length ? [Math.min(...fresh.map((v) => v.year)), Math.max(...fresh.map((v) => v.year))] : null
  const undated = fresh.filter((v) => !v.date).length
  const unrated = fresh.filter((v) => v.rating == null && !v.tenPlus).length

  return (
    <div className="sheet-in mt-4 space-y-4 rounded-2xl bg-pink-50/60 p-4 ring-1 ring-pink-200 dark:bg-pink-900/20 dark:ring-pink-900">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold">Import past shows</h3>
        <button className="rounded-full p-2 hover:bg-pink-100 dark:hover:bg-pink-900/50" aria-label="Close import" onClick={onDone}>
          <X className="h-5 w-5" />
        </button>
      </div>

      {!result ? (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
            <li>In Excel, Numbers or Google Sheets, make sure the first row has headings.</li>
            <li>Select everything (including the headings), copy, and paste below. Or save as CSV and choose the file.</li>
          </ol>
          <textarea
            className="input min-h-32 font-mono text-xs!"
            placeholder={'Date\tShow\tTheatre\tRating\tPaid\tWith\n14/03/2026\tHamlet\tThe Old Vic\t9.5\t£45\tSophie'}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            aria-label="Paste spreadsheet cells"
          />
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={!pasted.trim()} onClick={() => setResult({ ...parseImport(pasted), source: 'pasted cells' })}>
              Preview
            </button>
            <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Choose a file
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,.txt,.json,text/csv,text/tab-separated-values,application/json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) setResult({ ...parseImport(await f.text(), f.name.toLowerCase()), source: f.name })
              }}
            />
          </div>
          <details className="text-sm text-muted">
            <summary className="cursor-pointer font-semibold">Which columns are understood?</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                <b>Needed:</b> show (or title), and a year or a date. Everything else is optional.
              </li>
              <li>
                <b>Ratings (optional):</b> 1–10 with halves (7.5, 7½, 7,5 or 8/10), and 10+ (or 11).
              </li>
              <li>
                <b>When:</b> a <i>year</i> column (2024), or dates like 14/03/2026, 14.3.26, 2026-03-14, 14 Mar 2026.
              </li>
              <li>
                <b>Also optional:</b> venue (or theatre), category (musical, play, stand-up, gig, ballet… are matched up), time (matinee/evening),
                paid, retail / face value, seat, with (names split by ; or ,), notes, favourite (yes).
              </li>
            </ul>
          </details>
        </>
      ) : (
        <>
          {result.visits.length === 0 ? (
            <p className="font-semibold">No shows could be read from {result.source}.</p>
          ) : (
            <div>
              <p className="font-semibold">
                {fresh.length ? `Ready to add ${plural(fresh.length, 'show')}` : 'Everything here is already in your diary'}
                {years && <span className="font-normal text-muted"> · {years[0] === years[1] ? years[0] : `${years[0]} to ${years[1]}`}</span>}
              </p>
              {(undated > 0 || unrated > 0) && (
                <p className="text-sm text-muted">
                  {[undated && `${plural(undated, 'show')} with just a year`, unrated && `${plural(unrated, 'show')} not rated yet`]
                    .filter(Boolean)
                    .join(' · ')}
                  . You can fill these in later.
                </p>
              )}
              {dupes > 0 && <p className="text-sm text-muted">{plural(dupes, 'show')} already in your diary will be skipped.</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {cats.map(([c, n]) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold ring-1 ring-line"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: categoryColour(c) }} /> {c} {n}
                  </span>
                ))}
              </div>
              <div className="mt-3 overflow-x-auto rounded-xl ring-1 ring-line">
                <table className="w-full bg-surface-2 text-sm">
                  <thead className="text-left text-xs text-muted">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Show</th>
                      <th className="px-3 py-2 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fresh.slice(0, 6).map((v, i) => (
                      <tr key={i} className="border-t border-line">
                        <td className="px-3 py-2 whitespace-nowrap">
                          {v.date ? formatDate(v.date, { day: 'numeric', month: 'short', year: '2-digit' }) : v.year}
                        </td>
                        <td className="px-3 py-2">
                          {v.title}
                          {v.venue && <span className="block text-xs text-muted">{v.venue}</span>}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">{ratingLabel(v)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {fresh.length > 6 && <p className="mt-1 text-xs text-muted">…and {fresh.length - 6} more</p>}
            </div>
          )}
          {result.errors.length > 0 && (
            <div className="rounded-xl bg-surface-2 p-3 text-sm ring-1 ring-line">
              <p className="font-semibold">{plural(result.errors.length, 'row')} couldn’t be read:</p>
              <ul className="mt-1 list-disc pl-5 text-muted">
                {result.errors.slice(0, 8).map((r) => (
                  <li key={r}>{r}</li>
                ))}
                {result.errors.length > 8 && <li>…and {result.errors.length - 8} more</li>}
              </ul>
              <p className="mt-1 text-xs text-muted">Fix them in the spreadsheet and import again; rows already added are skipped.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className="btn-primary"
              disabled={!fresh.length}
              onClick={() => {
                const n = importVisits(result.visits)
                toast({ message: `Added ${plural(n, 'show')} to your diary 🎭` })
                onDone()
              }}
            >
              Add {plural(fresh.length, 'show')}
            </button>
            <button className="btn-ghost" onClick={() => setResult(null)}>
              Back
            </button>
          </div>
        </>
      )}
    </div>
  )
}
